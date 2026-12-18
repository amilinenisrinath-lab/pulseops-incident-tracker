const serviceService = require('../services/service.service');

async function list(req, res, next) {
  try {
    const services = await serviceService.listServices();
    res.json({ success: true, data: services });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const service = await serviceService.createService(req.body);
    res.status(201).json({ success: true, data: service });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const service = await serviceService.updateService(req.params.id, req.body);
    res.json({ success: true, data: service });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const result = await serviceService.deleteService(req.params.id);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, update, remove };