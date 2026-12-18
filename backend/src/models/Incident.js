const mongoose = require('mongoose');

const timelineEntrySchema = new mongoose.Schema({
  timestamp: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    enum: ['Open', 'Investigating', 'Mitigated', 'Resolved'],
  },
  message: {
    type: String,
    trim: true,
    default: '',
  },
  actor: {
    type: String,
    trim: true,
    default: '',
  },
});

const incidentSchema = new mongoose.Schema(
  {
    incidentKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    severity: {
      type: String,
      enum: ['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4'],
      required: true,
    },
    status: {
      type: String,
      enum: ['Open', 'Investigating', 'Mitigated', 'Resolved'],
      default: 'Open',
      required: true,
    },
    assignee: {
      type: String,
      trim: true,
      default: '',
    },
    rootCause: {
      type: String,
      trim: true,
      required() {
        return this.status === 'Resolved';
      },
    },
    resolvedAt: {
      type: Date,
    },
    timeline: {
      type: [timelineEntrySchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Incident || mongoose.model('Incident', incidentSchema);
