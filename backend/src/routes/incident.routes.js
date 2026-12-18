const express = require('express');
const controller = require('../controllers/incident.controller');
const validate = require('../middleware/validate.middleware');
const {
  CreateIncidentSchema,
  UpdateStatusSchema,
  AddTimelineSchema,
} = require('../validators/incident.validator');

const router = express.Router();

router.get('/', controller.list);
router.get('/metrics', controller.metrics);
router.get('/:id', controller.getById);
router.post('/', validate(CreateIncidentSchema), controller.create);
router.patch('/:id/status', validate(UpdateStatusSchema), controller.updateStatus);
router.post('/:id/timeline', validate(AddTimelineSchema), controller.addTimeline);

module.exports = router;