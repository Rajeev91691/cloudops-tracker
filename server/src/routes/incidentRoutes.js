import { Router } from 'express';
import {
  listIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  addTimelineUpdate,
  deleteIncident,
} from '../controllers/incidentController.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/serviceValidator.js';
import {
  createIncidentSchema,
  updateIncidentSchema,
  addTimelineEntrySchema,
  listIncidentsQuerySchema,
} from '../validators/incidentValidator.js';

const router = Router();

router.get('/', validate(listIncidentsQuerySchema, 'query'), listIncidents);
router.get('/:id', validate(idParamSchema, 'params'), getIncidentById);
router.post('/', validate(createIncidentSchema), createIncident);
router.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateIncidentSchema),
  updateIncident
);
router.post(
  '/:id/updates',
  validate(idParamSchema, 'params'),
  validate(addTimelineEntrySchema),
  addTimelineUpdate
);
router.delete('/:id', validate(idParamSchema, 'params'), deleteIncident);

export default router;
