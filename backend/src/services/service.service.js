const Service = require('../models/Service');
const Incident = require('../models/Incident');
const AppError = require('../utils/AppError');

function toSlug(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function listServices() {
  const [services, activeIncidents] = await Promise.all([
    Service.find().sort({ name: 1 }).lean(),
    Incident.find({ status: { $ne: 'Resolved' } }).select('serviceId severity').lean(),
  ]);

  const byService = new Map();
  for (const inc of activeIncidents) {
    const key = String(inc.serviceId);
    if (!byService.has(key)) byService.set(key, []);
    byService.get(key).push(inc);
  }

  return services.map((service) => {
    const open = byService.get(String(service._id)) || [];
    const hasSev1 = open.some((i) => i.severity === 'SEV-1');
    let healthStatus = 'Healthy';
    if (hasSev1) healthStatus = 'Outage';
    else if (open.length > 0) healthStatus = 'Degraded';

    return {
      ...service,
      activeIncidentCount: open.length,
      healthStatus,
    };
  });
}

async function createService(payload) {
  const slug = payload.slug ? toSlug(payload.slug) : toSlug(payload.name);
  const existing = await Service.findOne({ slug });
  if (existing) {
    throw new AppError(`Service "${payload.name}" already exists`, 409, 'DUPLICATE_RESOURCE');
  }
  return Service.create({ ...payload, slug });
}

async function updateService(id, payload) {
  const updates = { ...payload };
  if (updates.slug) updates.slug = toSlug(updates.slug);

  const service = await Service.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });
  if (!service) {
    throw new AppError('Service not found', 404, 'NOT_FOUND');
  }
  return service;
}

async function deleteService(id) {
  const service = await Service.findById(id);
  if (!service) {
    throw new AppError('Service not found', 404, 'NOT_FOUND');
  }

  const openCount = await Incident.countDocuments({
    serviceId: id,
    status: { $ne: 'Resolved' },
  });
  if (openCount > 0) {
    throw new AppError(
      'Cannot delete service while it has active non-resolved incidents',
      409,
      'SERVICE_IN_USE'
    );
  }

  await Service.findByIdAndDelete(id);
  return { deleted: true, id };
}

module.exports = {
  listServices,
  createService,
  updateService,
  deleteService,
};