import mongoose from 'mongoose';

const processLogSchema = new mongoose.Schema({
  jobId: {
    type: String,
    required: true,
    index: true,
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    default: null,
  },
  sourceUrl: {
    type: String,
    required: true,
  },
  stage: {
    type: String,
    enum: ['scraping', 'rewriting', 'uploading', 'completed'],
    required: true,
  },
  status: {
    type: String,
    enum: ['success', 'failed'],
    required: true,
  },
  message: {
    type: String,
    required: true,
  },
  errorDetails: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  duration: {
    type: Number, // milliseconds
    default: null,
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
}, {
  timestamps: true,
});

processLogSchema.index({ jobId: 1, createdAt: -1 });
processLogSchema.index({ status: 1, stage: 1 });

const ProcessLog = mongoose.model('ProcessLog', processLogSchema);

export default ProcessLog;