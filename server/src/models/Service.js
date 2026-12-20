import mongoose from 'mongoose';

export const SERVICE_CATEGORIES = [
  'Compute',
  'API',
  'Database',
  'Storage',
  'Networking',
  'Auth',
  'CI/CD',
  'Observability',
];

export const SERVICE_ENVIRONMENTS = ['Production', 'Staging', 'Development'];

export const SERVICE_STATUSES = [
  'Operational',
  'Degraded',
  'Partial Outage',
  'Major Outage',
  'Maintenance',
];

const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      minlength: [2, 'Service name must be at least 2 characters'],
      maxlength: [80, 'Service name must be at most 80 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description must be at most 300 characters'],
      default: '',
    },
    category: {
      type: String,
      enum: SERVICE_CATEGORIES,
      default: 'API',
    },
    environment: {
      type: String,
      enum: SERVICE_ENVIRONMENTS,
      default: 'Production',
    },
    ownerTeam: {
      type: String,
      required: [true, 'Owner team is required'],
      trim: true,
      maxlength: [60, 'Owner team must be at most 60 characters'],
    },
    status: {
      type: String,
      enum: SERVICE_STATUSES,
      default: 'Operational',
      index: true,
    },
    uptimeTarget: {
      type: Number,
      min: [90, 'Uptime target must be at least 90%'],
      max: [100, 'Uptime target cannot exceed 100%'],
      default: 99.9,
    },
    region: {
      type: String,
      trim: true,
      maxlength: [40, 'Region must be at most 40 characters'],
      default: 'ap-south-1',
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
  }
);

serviceSchema.pre('validate', function (next) {
  if (this.name && (this.isModified('name') || !this.slug)) {
    this.slug = slugify(this.name);
  }
  next();
});

export const Service = mongoose.model('Service', serviceSchema);
