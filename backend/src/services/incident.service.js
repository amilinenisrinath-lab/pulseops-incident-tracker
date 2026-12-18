const Incident = require('../models/Incident');

const ALLOWED_TRANSITIONS = {
  Open: ['Investigating', 'Mitigated'],
  Investigating: ['Mitigated', 'Resolved'],
  Mitigated: ['Investigating', 'Resolved'],
  Resolved: [],
};

async function updateIncidentStatus(incidentId, nextStatus, options = {}) {
  const incident = await Incident.findById(incidentId);

  if (!incident) {
    throw new Error(`Incident not found: ${incidentId}`);
  }

  if (!Object.prototype.hasOwnProperty.call(ALLOWED_TRANSITIONS, nextStatus)) {
    throw new Error(`Invalid incident status: ${nextStatus}`);
  }

  const allowedNextStatuses = ALLOWED_TRANSITIONS[incident.status];
  if (!allowedNextStatuses || !allowedNextStatuses.includes(nextStatus)) {
    throw new Error(`Cannot transition incident from ${incident.status} to ${nextStatus}`);
  }

  if (nextStatus === 'Resolved') {
    const rootCause = options.rootCause || incident.rootCause;
    if (typeof rootCause !== 'string' || !rootCause.trim()) {
      throw new Error('A root cause is required to resolve an incident');
    }

    incident.rootCause = rootCause.trim();
    incident.resolvedAt = new Date();
  }

  incident.status = nextStatus;
  incident.timeline.push({
    status: nextStatus,
    message: options.message || '',
    actor: options.actor || '',
  });

  return incident.save();
}

function calculateMTTR(incidents) {
  if (!Array.isArray(incidents)) {
    return 0;
  }

  const durations = incidents
    .filter((incident) => incident && incident.status === 'Resolved')
    .map((incident) => {
      if (!incident.createdAt || !incident.resolvedAt) {
        return null;
      }

      const createdAt = new Date(incident.createdAt).getTime();
      const resolvedAt = new Date(incident.resolvedAt).getTime();

      if (!Number.isFinite(createdAt) || !Number.isFinite(resolvedAt) || resolvedAt < createdAt) {
        return null;
      }

      return resolvedAt - createdAt;
    })
    .filter((duration) => duration !== null);

  if (durations.length === 0) {
    return 0;
  }

  const averageMilliseconds = durations.reduce((total, duration) => total + duration, 0) / durations.length;
  return averageMilliseconds / 60000;
}

async function getMTTR() {
  const resolvedIncidents = await Incident.find({ status: 'Resolved' })
    .select('createdAt resolvedAt status')
    .lean();

  return calculateMTTR(resolvedIncidents);
}

module.exports = {
  updateIncidentStatus,
  calculateMTTR,
  getMTTR,
};
