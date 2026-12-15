import mongoose from 'mongoose';
import { normalizeToUtcMidnight } from '../utils/date.js';

const usageMetricSchema = new mongoose.Schema(
  {
    resource: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resource',
      required: [true, 'Resource reference is required'],
    },
    date: {
      type: Date,
      required: [true, 'Metric date is required'],
      set: normalizeToUtcMidnight,
    },
    cpuUtilizationPercent: {
      type: Number,
      required: [true, 'CPU utilization percentage is required'],
      min: [0, 'CPU utilization must be between 0 and 100'],
      max: [100, 'CPU utilization must be between 0 and 100'],
    },
    memoryUtilizationPercent: {
      type: Number,
      required: [true, 'Memory utilization percentage is required'],
      min: [0, 'Memory utilization must be between 0 and 100'],
      max: [100, 'Memory utilization must be between 0 and 100'],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

usageMetricSchema.index({ resource: 1, date: 1 }, { unique: true });

function normalizeQueryAndUpdateDates() {
  const filter = this.getFilter();
  if (filter && filter.date !== undefined) {
    filter.date = normalizeToUtcMidnight(filter.date);
  }

  const update = this.getUpdate();
  if (update) {
    if (update.date !== undefined) {
      update.date = normalizeToUtcMidnight(update.date);
    }
    if (update.$set && update.$set.date !== undefined) {
      update.$set.date = normalizeToUtcMidnight(update.$set.date);
    }
    if (update.$setOnInsert && update.$setOnInsert.date !== undefined) {
      update.$setOnInsert.date = normalizeToUtcMidnight(update.$setOnInsert.date);
    }
  }
}

usageMetricSchema.pre('findOneAndUpdate', normalizeQueryAndUpdateDates);
usageMetricSchema.pre('updateOne', normalizeQueryAndUpdateDates);

const UsageMetric = mongoose.model('UsageMetric', usageMetricSchema);

export default UsageMetric;
