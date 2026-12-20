import { Service } from '../models/Service.js';
import { Incident } from '../models/Incident.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getOverviewMetrics = asyncHandler(async (_req, res) => {
  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
  fourteenDaysAgo.setHours(0, 0, 0, 0);

  const [
    totalServices,
    serviceStatusAgg,
    openIncidentsCount,
    resolvedIncidentsCount,
    criticalOpenCount,
    mttrAgg,
    severityAgg,
    statusAgg,
    trendAgg,
    activeIncidents,
  ] = await Promise.all([
    Service.countDocuments(),
    Service.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Incident.countDocuments({ status: { $ne: 'Resolved' } }),
    Incident.countDocuments({ status: 'Resolved' }),
    Incident.countDocuments({ status: { $ne: 'Resolved' }, severity: 'P1' }),
    Incident.aggregate([
      { $match: { status: 'Resolved', resolutionMinutes: { $ne: null } } },
      { $group: { _id: null, avgMinutes: { $avg: '$resolutionMinutes' } } },
    ]),
    Incident.aggregate([
      { $match: { status: { $ne: 'Resolved' } } },
      { $group: { _id: '$severity', count: { $sum: 1 } } },
    ]),
    Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Incident.aggregate([
      { $match: { startedAt: { $gte: fourteenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$startedAt' } },
          total: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Incident.find({ status: { $ne: 'Resolved' } })
      .populate('service', 'name slug environment status')
      .sort({ severity: 1, createdAt: -1 })
      .limit(6),
  ]);

  const serviceHealth = {
    Operational: 0,
    Degraded: 0,
    'Partial Outage': 0,
    'Major Outage': 0,
    Maintenance: 0,
  };
  for (const row of serviceStatusAgg) {
    if (row._id in serviceHealth) serviceHealth[row._id] = row.count;
  }

  const openBySeverity = { P1: 0, P2: 0, P3: 0, P4: 0 };
  for (const row of severityAgg) {
    if (row._id in openBySeverity) openBySeverity[row._id] = row.count;
  }

  const byStatus = {
    Investigating: 0,
    Identified: 0,
    Monitoring: 0,
    Resolved: 0,
  };
  for (const row of statusAgg) {
    if (row._id in byStatus) byStatus[row._id] = row.count;
  }

  // Build continuous 14-day series so charts never have missing dates
  const trendMap = new Map(trendAgg.map((row) => [row._id, row]));
  const dailyTrend = [];
  for (let i = 0; i < 14; i++) {
    const day = new Date(fourteenDaysAgo);
    day.setDate(fourteenDaysAgo.getDate() + i);
    const key = day.toISOString().slice(0, 10);
    const row = trendMap.get(key);
    dailyTrend.push({
      date: key,
      label: day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      total: row ? row.total : 0,
      resolved: row ? row.resolved : 0,
    });
  }

  const mttrMinutes =
    mttrAgg.length > 0 && mttrAgg[0].avgMinutes !== null
      ? Math.round(mttrAgg[0].avgMinutes * 10) / 10
      : 0;

  const operationalPct =
    totalServices > 0
      ? Math.round(((serviceHealth.Operational / totalServices) * 100) * 10) / 10
      : 100;

  res.json({
    success: true,
    data: {
      summary: {
        totalServices,
        operationalServices: serviceHealth.Operational,
        operationalPct,
        openIncidents: openIncidentsCount,
        resolvedIncidents: resolvedIncidentsCount,
        criticalOpen: criticalOpenCount,
        mttrMinutes,
      },
      serviceHealth,
      openBySeverity,
      byStatus,
      dailyTrend,
      activeIncidents,
    },
  });
});
