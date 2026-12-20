import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';

const SEVERITY_TO_STATUS = {
  P1: 'Major Outage',
  P2: 'Partial Outage',
  P3: 'Degraded',
  P4: 'Degraded',
};

const SEVERITY_RANK = {
  P1: 4,
  P2: 3,
  P3: 2,
  P4: 1,
};

/**
 * Recomputes a service's operational status from its currently open incidents.
 * Respects manual "Maintenance" mode when there are no active outages.
 */
export async function syncServiceStatus(serviceId) {
  const service = await Service.findById(serviceId);
  if (!service) return null;

  const openIncidents = await Incident.find({
    service: serviceId,
    status: { $ne: 'Resolved' },
  }).select('severity');

  if (openIncidents.length === 0) {
    if (service.status !== 'Maintenance' && service.status !== 'Operational') {
      service.status = 'Operational';
      await service.save();
    }
    return service;
  }

  let worstSeverity = openIncidents[0].severity;
  for (const inc of openIncidents) {
    if ((SEVERITY_RANK[inc.severity] || 0) > (SEVERITY_RANK[worstSeverity] || 0)) {
      worstSeverity = inc.severity;
    }
  }

  const nextStatus = SEVERITY_TO_STATUS[worstSeverity] || 'Degraded';
  if (service.status !== nextStatus) {
    service.status = nextStatus;
    await service.save();
  }

  return service;
}
