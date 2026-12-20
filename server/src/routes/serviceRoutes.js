import { Router } from 'express';
import {
  listServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
} from '../controllers/serviceController.js';
import { validate } from '../middleware/validate.js';
import {
  idParamSchema,
  createServiceSchema,
  updateServiceSchema,
  listServicesQuerySchema,
} from '../validators/serviceValidator.js';

const router = Router();

router.get('/', validate(listServicesQuerySchema, 'query'), listServices);
router.get('/:id', validate(idParamSchema, 'params'), getServiceById);
router.post('/', validate(createServiceSchema), createService);
router.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateServiceSchema),
  updateService
);
router.delete('/:id', validate(idParamSchema, 'params'), deleteService);

export default router;
