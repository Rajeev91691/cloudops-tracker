import mongoose from 'mongoose';

export const INCIDENT_SEVERITIES = ['P1', 'P2', 'P3', 'P4'];

export const INCIDENT_STATUSES = [
  'Investigating',
  'Identified',
  'Monitoring',
  'Resolved',
];

const timelineEntrySchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: [true, 'Update message is required'],
      trim: true,
      minlength: [3, 'Update message must be at least 3 characters'],
      maxlength: [1000, 'Update message must be at most 1000 characters'],
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      required: true,
    },
    author: {
      type: String,
      trim: true,
      maxlength: [60, 'Author name must be at most 60 characters'],
      default: 'On-Call Engineer',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: true,
    toJSON: {
      transform: (_doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
  }
);

const incidentSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [4, 'Incident title must be at least 4 characters'],
      maxlength: [120, 'Incident title must be at most 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description must be at most 2000 characters'],
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Affected service is required'],
      index: true,
    },
    severity: {
      type: String,
      enum: INCIDENT_SEVERITIES,
      default: 'P3',
      index: true,
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      default: 'Investigating',
      index: true,
    },
    assignee: {
      type: String,
      trim: true,
      maxlength: [60, 'Assignee must be at most 60 characters'],
      default: 'Unassigned',
    },
    rootCause: {
      type: String,
      trim: true,
      maxlength: [1000, 'Root cause must be at most 1000 characters'],
      default: '',
    },
    impactSummary: {
      type: String,
      trim: true,
      maxlength: [500, 'Impact summary must be at most 500 characters'],
      default: '',
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    resolutionMinutes: {
      type: Number,
      default: null,
      min: 0,
    },
    timeline: {
      type: [timelineEntrySchema],
      default: [],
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

incidentSchema.index({ createdAt: -1 });
incidentSchema.index({ status: 1, severity: 1 });

incidentSchema.pre('validate', function (next) {
  if (!this.code) {
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    const stamp = Date.now().toString().slice(-4);
    this.code = `INC-${stamp}${suffix}`;
  }
  next();
});

incidentSchema.pre('save', function (next) {
  if (this.status === 'Resolved') {
    if (!this.resolvedAt) {
      this.resolvedAt = new Date();
    }
    const start = this.startedAt ? new Date(this.startedAt).getTime() : this.resolvedAt.getTime();
    const diffMs = Math.max(0, this.resolvedAt.getTime() - start);
    this.resolutionMinutes = Math.round((diffMs / 60000) * 10) / 10;
  } else {
    this.resolvedAt = null;
    this.resolutionMinutes = null;
  }
  next();
});

export const Incident = mongoose.model('Incident', incidentSchema);
