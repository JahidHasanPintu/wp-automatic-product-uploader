import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema({
  jobId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  urls: [{
    type: String,
    required: true,
  }],
  status: {
    type: String,
    enum: ['queued', 'processing', 'completed', 'failed', 'partial'],
    default: 'queued',
  },
  totalProducts: {
    type: Number,
    required: true,
  },
  processedProducts: {
    type: Number,
    default: 0,
  },
  successCount: {
    type: Number,
    default: 0,
  },
  failedCount: {
    type: Number,
    default: 0,
  },
  startedAt: {
    type: Date,
    default: null,
  },
  completedAt: {
    type: Date,
    default: null,
  },
  errorMessage: {
    type: String,
    default: null,
  },
  metadata: {
    averageProcessingTime: Number,
    estimatedTimeRemaining: Number,
  },
}, {
  timestamps: true,
});

jobSchema.index({ status: 1, createdAt: -1 });

const Job = mongoose.model('Job', jobSchema);

export default Job;