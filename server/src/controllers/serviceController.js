import mongoose from 'mongoose';
import { Service } from '../models/Service.js';
import { Incident } from '../models/Incident.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const listServices = asyncHandler(async (req, res) => {
  const { status, environment, category, search } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (environment) filter.environment = environment;
  if (category) filter.category = category;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { ownerTeam: pattern }, { description: pattern }];
  }

  const [services, openCounts] = await Promise.all([
    Service.find(filter).sort({ name: 1 }).lean(),
    Incident.aggregate([
      { $match: { status: { $ne: 'Resolved' } } },
      { $group: { _id: '$service', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(openCounts.map((row) => [String(row._id), row.count]));

  const data = services.map((service) => ({
    id: service._id,
    name: service.name,
    slug: service.slug,
    description: service.description,
    category: service.category,
    environment: service.environment,
    ownerTeam: service.ownerTeam,
    status: service.status,
    uptimeTarget: service.uptimeTarget,
    region: service.region,
    createdAt: service.createdAt,
    updatedAt: service.updatedAt,
    openIncidentsCount: countMap.get(String(service._id)) || 0,
  }));

  res.json({ success: true, data });
});

export const getServiceById = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw ApiError.notFound('Service not found');

  const recentIncidents = await Incident.find({ service: service._id })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  const openIncidentsCount = await Incident.countDocuments({
    service: service._id,
    status: { $ne: 'Resolved' },
  });

  res.json({
    success: true,
    data: {
      ...service.toJSON(),
      openIncidentsCount,
      recentIncidents: recentIncidents.map((inc) => ({
        ...inc,
        id: inc._id,
        _id: undefined,
      })),
    },
  });
});

export const createService = asyncHandler(async (req, res) => {
  const slug = String(req.body.name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const existing = await Service.findOne({ slug }).lean();
  if (existing) {
    throw ApiError.conflict(`A service named "${req.body.name}" already exists`);
  }

  const service = await Service.create(req.body);
  res.status(201).json({
    success: true,
    data: { ...service.toJSON(), openIncidentsCount: 0 },
  });
});

export const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw ApiError.notFound('Service not found');

  const allowedFields = [
    'name',
    'description',
    'category',
    'environment',
    'ownerTeam',
    'status',
    'uptimeTarget',
    'region',
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      service[field] = req.body[field];
    }
  }

  await service.save();

  const openIncidentsCount = await Incident.countDocuments({
    service: service._id,
    status: { $ne: 'Resolved' },
  });

  res.json({
    success: true,
    data: { ...service.toJSON(), openIncidentsCount },
  });
});

export const deleteService = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const service = await Service.findById(id);
  if (!service) throw ApiError.notFound('Service not found');

  const activeCount = await Incident.countDocuments({
    service: new mongoose.Types.ObjectId(id),
    status: { $ne: 'Resolved' },
  });

  if (activeCount > 0) {
    throw ApiError.conflict(
      `Cannot delete "${service.name}" while it has ${activeCount} open incident(s). Resolve them first.`
    );
  }

  await Incident.deleteMany({ service: service._id });
  await service.deleteOne();

  res.json({
    success: true,
    data: { id: service._id, deleted: true },
  });
});
