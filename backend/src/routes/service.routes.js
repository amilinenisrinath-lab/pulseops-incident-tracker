const express = require('express');
const controller = require('../controllers/service.controller');
const validate = require('../middleware/validate.middleware');
const { ServiceSchema, ServiceUpdateSchema } = require('../validators/service.validator');

const router = express.Router();

router.get('/', controller.list);
router.post('/', validate(ServiceSchema), controller.create);
router.patch('/:id', validate(ServiceUpdateSchema), controller.update);
router.delete('/:id', controller.remove);

module.exports = router;