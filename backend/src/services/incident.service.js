const Incident = require('../models/Incident');
const Service = require('../models/Service');
const AppError = require('../utils/AppError');

const ALLOWED_TRANSITIONS = {
  Open: ['Investigating', 'Mitigated'],
  Investigating: ['Mitigated', 'Resolved'],
  Mitigated: ['Investigating', 'Resolved'],
  Resolved: [],
};

async function generateIncidentKey() {
  const count = await Incident.countDocuments();
  let seq = 101 + count;
  while (await Incident.exists({ incidentKey: `INC-${seq}` })) {
    seq += 1;
  }
  return `INC-${seq}`;
}

async function listIncidents({ status, severity, serviceId, search, page = 1, limit = 20 }) {
  const query = {};
  if (status) query.status = status;
  if (severity) query.severity = severity;
  if (serviceId) query.serviceId = serviceId;
  if (search && typeof search === 'string' && search.trim()) {
    const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escapedSearch, 'i');
    query.$or = [{ title: regex }, { incidentKey: regex }, { description: regex }];
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const skip = (safePage - 1) * safeLimit;

  const [items, total] = await Promise.all([
    Incident.find(query)
      .populate('serviceId', 'name slug tier ownerTeam')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    Incident.countDocuments(query),
  ]);

  return {
    items,
    pagination: { page: safePage, limit: safeLimit, total, totalPages: Math.ceil(total / safeLimit) || 1 },
  };
}

async function getIncidentById(incidentId) {
  const incident = await Incident.findById(incidentId)
    .populate('serviceId', 'name slug tier ownerTeam runbookUrl runbookSteps')
    .lean();

  if (!incident) {
    throw new AppError(`Incident not found: ${incidentId}`, 404, 'NOT_FOUND');
  }
  return incident;
}

async function createIncident(payload) {
  const serviceExists = await Service.exists({ _id: payload.serviceId });
  if (!serviceExists) {
    throw new AppError('Referenced service not found', 404, 'SERVICE_NOT_FOUND');
  }

  const incidentKey = await generateIncidentKey();
  const incident = await Incident.create({
    ...payload,
    incidentKey,
    status: 'Open',
    timeline: [
      {
        status: 'Open',
        message: 'Incident opened',
        actor: payload.assignee || 'On-Call Engineer',
      },
    ],
  });

  return incident.populate('serviceId', 'name slug tier ownerTeam runbookUrl runbookSteps');
}

async function updateIncidentStatus(incidentId, nextStatus, options = {}) {
  const incident = await Incident.findById(incidentId);
  if (!incident) {
    throw new AppError(`Incident not found: ${incidentId}`, 404, 'NOT_FOUND');
  }

  if (typeof nextStatus !== 'string' || !nextStatus.trim()) {
    throw new AppError('Invalid status value', 400, 'INVALID_STATUS');
  }

  if (!Object.prototype.hasOwnProperty.call(ALLOWED_TRANSITIONS, nextStatus)) {
    throw new AppError(`Invalid incident status: ${nextStatus}`, 400, 'INVALID_STATUS');
  }

  const allowedNext = ALLOWED_TRANSITIONS[incident.status];
  if (!allowedNext || !allowedNext.includes(nextStatus)) {
    throw new AppError(
      `Cannot transition incident from ${incident.status} to ${nextStatus}`,
      400,
      'INVALID_TRANSITION'
    );
  }

  if (nextStatus === 'Resolved') {
    const rootCause = options.rootCause || incident.rootCause;
    if (typeof rootCause !== 'string' || !rootCause.trim()) {
      throw new AppError('A root cause is required to resolve an incident', 400, 'VALIDATION_ERROR');
    }
    incident.rootCause = rootCause.trim();
    incident.resolvedAt = new Date();
  }

  const previousStatus = incident.status;
  incident.status = nextStatus;
  incident.timeline.push({
    status: nextStatus,
    message: options.message?.trim() || `Status changed from ${previousStatus} to ${nextStatus}`,
    actor: options.actor || 'On-Call Engineer',
  });

  await incident.save();
  return incident.populate('serviceId', 'name slug tier ownerTeam runbookUrl runbookSteps');
}

async function addTimelineEntry(incidentId, { message, actor }) {
  const incident = await Incident.findById(incidentId);
  if (!incident) {
    throw new AppError(`Incident not found: ${incidentId}`, 404, 'NOT_FOUND');
  }

  incident.timeline.push({
    status: incident.status,
    message,
    actor: actor || 'On-Call Engineer',
  });

  await incident.save();
  return incident.populate('serviceId', 'name slug tier ownerTeam runbookUrl runbookSteps');
}

function calculateMTTR(incidents) {
  if (!Array.isArray(incidents)) return 0;

  const durations = incidents
    .filter((i) => i && i.status === 'Resolved' && i.createdAt && i.resolvedAt)
    .map((i) => new Date(i.resolvedAt).getTime() - new Date(i.createdAt).getTime())
    .filter((ms) => Number.isFinite(ms) && ms >= 0);

  if (durations.length === 0) return 0;
  const avgMs = durations.reduce((sum, ms) => sum + ms, 0) / durations.length;
  return Math.round((avgMs / 60000) * 10) / 10;
}

async function getMTTR() {
  const resolved = await Incident.find({ status: 'Resolved' })
    .select('createdAt resolvedAt status')
    .lean();
  return calculateMTTR(resolved);
}

async function getMetrics() {
  const [openIncidents, resolvedIncidents] = await Promise.all([
    Incident.find({ status: { $ne: 'Resolved' } }).select('severity serviceId').lean(),
    Incident.find({ status: 'Resolved' }).select('createdAt resolvedAt status').lean(),
  ]);

  const impactedServiceIds = new Set(openIncidents.map((i) => String(i.serviceId)));
  const bySeverity = { 'SEV-1': 0, 'SEV-2': 0, 'SEV-3': 0, 'SEV-4': 0 };
  for (const inc of openIncidents) {
    if (bySeverity[inc.severity] !== undefined) bySeverity[inc.severity] += 1;
  }

  return {
    totalOpen: openIncidents.length,
    sev1Open: bySeverity['SEV-1'],
    resolvedCount: resolvedIncidents.length,
    impactedServices: impactedServiceIds.size,
    mttrMinutes: calculateMTTR(resolvedIncidents),
    bySeverity,
  };
}

module.exports = {
  ALLOWED_TRANSITIONS,
  listIncidents,
  getIncidentById,
  createIncident,
  updateIncidentStatus,
  addTimelineEntry,
  calculateMTTR,
  getMTTR,
  getMetrics,
};