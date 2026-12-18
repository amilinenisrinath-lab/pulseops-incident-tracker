const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    tier: {
      type: String,
      enum: ['Tier-1', 'Tier-2', 'Tier-3'],
      required: true,
    },
    ownerTeam: {
      type: String,
      required: true,
      trim: true,
    },
    runbookUrl: {
      type: String,
      trim: true,
      default: '',
    },
    runbookSteps: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Service || mongoose.model('Service', serviceSchema);
