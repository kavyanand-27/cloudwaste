import mongoose from 'mongoose';

const resourceSchema = new mongoose.Schema(
  {
    inputRevision: { type: Number, default: 0, min: 0 },
    analysisFence: { type: Number, select: false },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner reference is required'],
      index: true,
    },
    resourceName: {
      type: String,
      required: [true, 'Resource name is required'],
      trim: true,
      maxlength: [150, 'Resource name cannot exceed 150 characters'],
    },
    cloudProvider: {
      type: String,
      required: [true, 'Cloud provider is required'],
      enum: {
        values: ['AWS', 'Azure', 'GCP'],
        message: 'Cloud provider must be AWS, Azure, or GCP',
      },
    },
    resourceType: {
      type: String,
      required: [true, 'Resource type is required'],
      trim: true,
    },
    instanceType: {
      type: String,
      required: [true, 'Instance type is required'],
      trim: true,
    },
    region: {
      type: String,
      required: [true, 'Region is required'],
      trim: true,
    },
    environment: {
      type: String,
      required: [true, 'Environment is required'],
      enum: {
        values: ['Development', 'Testing', 'Production'],
        message: 'Environment must be Development, Testing, or Production',
      },
    },
    vcpuCount: {
      type: Number,
      required: [true, 'vCPU count is required'],
      min: [0.25, 'vCPU count must be at least 0.25'],
    },
    memoryCapacityGb: {
      type: Number,
      required: [true, 'Memory capacity (GB) is required'],
      min: [0.25, 'Memory capacity must be at least 0.25 GB'],
    },
    monthlyCostUsd: {
      type: Number,
      required: [true, 'Monthly cost (USD) is required'],
      min: [0, 'Monthly cost cannot be negative'],
    },
    tags: {
      type: Map,
      of: String,
      default: {},
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    demoKey: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

resourceSchema.index({ owner: 1, cloudProvider: 1, environment: 1 });

resourceSchema.index({ owner: 1, demoKey: 1 }, {
  unique: true,
  partialFilterExpression: { isDemo: true, demoKey: { $type: 'string' } },
});

const Resource = mongoose.model('Resource', resourceSchema);

export default Resource;
