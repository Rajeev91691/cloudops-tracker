import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { syncServiceStatus } from '../utils/statusSync.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SORT_MAP = {
  createdAt: { createdAt: 1 },
  '-createdAt': { createdAt: -1 },
  updatedAt: { updatedAt: 1 },
  '-updatedAt': { updatedAt: -1 },
  severity: { severity: 1, createdAt: -1 },
};

const POPULATE_SERVICE = {
  path: 'service',
  select: 'name slug category environment status ownerTeam region',
};

export const listIncidents = asyncHandler(async (req, res) => {
  const { status, severity, service, search, sort, page, limit } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (service) filter.service = service;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { title: pattern },
      { code: pattern },
      { description: pattern },
      { assignee: pattern },
    ];
  }

  const skip = (page - 1) * limit;
  const sortOption = SORT_MAP[sort] || SORT_MAP['-createdAt'];

  const [items, total] = await Promise.all([
    Incident.find(filter)
      .populate(POPULATE_SERVICE)
      .sort(sortOption)
      .skip(skip)
      .limit(limit),
    Incident.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const getIncidentById = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id).populate(POPULATE_SERVICE);
  if (!incident) throw ApiError.notFound('Incident not found');

  res.json({ success: true, data: incident });
});

export const createIncident = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.body.service);
  if (!service) {
    throw ApiError.badRequest('Selected service does not exist');
  }

  const initialStatus = req.body.status || 'Investigating';
  const startedAt = req.body.startedAt ? new Date(req.body.startedAt) : new Date();

  const incident = await Incident.create({
    title: req.body.title,
    description: req.body.description,
    service: service._id,
    severity: req.body.severity || 'P3',
    status: initialStatus,
    assignee: req.body.assignee || 'Unassigned',
    impactSummary: req.body.impactSummary || '',
    rootCause: req.body.rootCause || '',
    startedAt,
    timeline: [
      {
        message: `Incident opened (${req.body.severity || 'P3'}): ${req.body.title}`,
        status: initialStatus,
        author: req.body.author || 'On-Call Engineer',
        createdAt: startedAt,
      },
    ],
  });

  await syncServiceStatus(service._id);

  const populated = await Incident.findById(incident._id).populate(POPULATE_SERVICE);
  res.status(201).json({ success: true, data: populated });
});

export const updateIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw ApiError.notFound('Incident not found');

  const previousServiceId = String(incident.service);
  const previousStatus = incident.status;

  if (req.body.service && req.body.service !== previousServiceId) {
    const newService = await Service.findById(req.body.service);
    if (!newService) throw ApiError.badRequest('Selected service does not exist');
    incident.service = newService._id;
  }

  const allowedFields = [
    'title',
    'description',
    'severity',
    'status',
    'assignee',
    'impactSummary',
    'rootCause',
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      incident[field] = req.body[field];
    }
  }

  if (req.body.status && req.body.status !== previousStatus) {
    incident.timeline.push({
      message: `Status changed from ${previousStatus} to ${req.body.status}.`,
      status: req.body.status,
      author: req.body.assignee || incident.assignee || 'On-Call Engineer',
    });
  }

  await incident.save();

  await syncServiceStatus(incident.service);
  if (String(incident.service) !== previousServiceId) {
    await syncServiceStatus(previousServiceId);
  }

  const populated = await Incident.findById(incident._id).populate(POPULATE_SERVICE);
  res.json({ success: true, data: populated });
});

export const addTimelineUpdate = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw ApiError.notFound('Incident not found');

  const { message, status, author, rootCause } = req.body;

  incident.timeline.push({
    message,
    status,
    author: author || 'On-Call Engineer',
    createdAt: new Date(),
  });

  incident.status = status;
  if (rootCause !== undefined) {
    incident.rootCause = rootCause;
  }

  await incident.save();
  await syncServiceStatus(incident.service);

  const populated = await Incident.findById(incident._id).populate(POPULATE_SERVICE);
  res.status(201).json({ success: true, data: populated });
});

export const deleteIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw ApiError.notFound('Incident not found');

  const serviceId = incident.service;
  await incident.deleteOne();
  await syncServiceStatus(serviceId);

  res.json({
    success: true,
    data: { id: incident._id, deleted: true },
  });
});
