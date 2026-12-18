const incidentService = require('../services/incident.service');

async function list(req, res, next) {
  try {
    const result = await incidentService.listIncidents(req.query);
    res.json({ success: true, data: result.items, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
}

async function metrics(req, res, next) {
  try {
    const data = await incidentService.getMetrics();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const incident = await incidentService.getIncidentById(req.params.id);
    res.json({ success: true, data: incident });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const incident = await incidentService.createIncident(req.body);
    res.status(201).json({ success: true, data: incident });
  } catch (err) {
    next(err);
  }
}

async function updateStatus(req, res, next) {
  try {
    const { status, rootCause, message, actor } = req.body;
    const incident = await incidentService.updateIncidentStatus(req.params.id, status, {
      rootCause,
      message,
      actor,
    });
    res.json({ success: true, data: incident });
  } catch (err) {
    next(err);
  }
}

async function addTimeline(req, res, next) {
  try {
    const incident = await incidentService.addTimelineEntry(req.params.id, req.body);
    res.status(201).json({ success: true, data: incident });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, metrics, getById, create, updateStatus, addTimeline };