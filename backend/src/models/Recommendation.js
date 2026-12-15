import mongoose from 'mongoose';

const recommendationSchema = new mongoose.Schema(
  {
    inputRevision: Number,
    configurationKey: String,
    rightsizingVersion: Number,
    analysisPeriod: mongoose.Schema.Types.Mixed,
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner reference is required'],
      index: true,
    },
    resource: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resource',
      required: [true, 'Resource reference is required'],
      index: true,
    },
    classification: {
      type: String,
      required: [true, 'Classification is required'],
      trim: true,
    },
    recommendedAction: {
      type: String,
      required: [true, 'Recommended action is required'],
      trim: true,
    },
    explanation: {
      type: String,
      required: [true, 'Explanation is required'],
      trim: true,
    },
    heuristicConfidenceScore: {
      type: Number,
      required: [true, 'Heuristic confidence score is required'],
      min: [0, 'Confidence score must be between 0 and 100'],
      max: [100, 'Confidence score must be between 0 and 100'],
    },
    currentMonthlyCost: {
      type: Number,
      required: [true, 'Current monthly cost is required'],
      min: [0, 'Current monthly cost cannot be negative'],
    },
    estimatedOptimizedMonthlyCost: {
      type: Number,
      required: [true, 'Estimated optimized monthly cost is required'],
      min: [0, 'Estimated optimized monthly cost cannot be negative'],
    },
    estimatedMonthlySavings: {
      type: Number,
      required: [true, 'Estimated monthly savings is required'],
      min: [0, 'Estimated monthly savings cannot be negative'],
    },
    suggestedInstanceType: {
      type: String,
      trim: true,
      default: null,
    },
    currentInstanceType: {
      type: String,
      trim: true,
      default: null,
    },
    estimatedAnnualSavings: {
      type: Number,
      min: [0, 'Estimated annual savings cannot be negative'],
      default: 0,
    },
    savingsPercent: {
      type: Number,
      min: [0, 'Savings percentage cannot be negative'],
      max: [100, 'Savings percentage cannot exceed 100'],
      default: 0,
    },
    implementationEffort: {
      type: String,
      enum: {
        values: ['Low', 'Medium', 'High'],
        message: 'Implementation effort must be Low, Medium, or High',
      },
      default: 'Medium',
    },
    projectedUtilization: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    pricingAssumptions: {
      type: String,
      trim: true,
      default: null,
    },
    warnings: {
      type: [String],
      default: [],
    },
    advisoryOnly: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    evidence: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    completeness: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    confidenceNote: {
      type: String,
      default: null,
    },
    riskLevel: {
      type: String,
      required: [true, 'Risk level is required'],
      enum: {
        values: ['Low', 'Medium', 'High'],
        message: 'Risk level must be Low, Medium, or High',
      },
    },
    priorityScore: {
      type: Number,
      required: [true, 'Priority score is required'],
      min: [0, 'Priority score must be between 0 and 100'],
      max: [100, 'Priority score must be between 0 and 100'],
    },
    actionStatus: {
      type: String,
      enum: {
        values: ['Pending', 'Accepted', 'Dismissed', 'Implemented'],
        message: 'Action status must be Pending, Accepted, Dismissed, or Implemented',
      },
      default: 'Pending',
    },
    analyzedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

recommendationSchema.index({ owner: 1, actionStatus: 1, priorityScore: -1 });

export const activeKey = { owner: 1, resource: 1 };
export const activeOptions = { unique: true, partialFilterExpression: { isActive: true } };
recommendationSchema.index(activeKey, activeOptions);

const Recommendation = mongoose.model('Recommendation', recommendationSchema);

export default Recommendation;
