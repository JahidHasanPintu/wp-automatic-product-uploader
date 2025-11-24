import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  jobId: {
    type: String,
    required: true,
    index: true,
  },
  sourceUrl: {
    type: String,
    required: true,
  },
  originalData: {
    title: String,
    description: String,
    shortDescription: String,
    price: String,
    regularPrice: String,
    salePrice: String,
    sku: String,
    categories: [String],
    tags: [String],
    attributes: mongoose.Schema.Types.Mixed,
    metaTitle: String,
    metaDescription: String,
  },
  rewrittenData: {
    title: String,
    description: String,
    shortDescription: String,
    categories: [String],
    tags: [String],
    metaTitle: String,
    metaDescription: String,
  },
  woocommerceId: {
    type: Number,
    default: null,
  },
  status: {
    type: String,
    enum: ['pending', 'scraping', 'rewriting', 'uploading', 'completed', 'failed'],
    default: 'pending',
  },
  errorMessage: {
    type: String,
    default: null,
  },
  retryCount: {
    type: Number,
    default: 0,
  },
  processingTime: {
    scrapingTime: Number,
    rewritingTime: Number,
    uploadingTime: Number,
    totalTime: Number,
  },
}, {
  timestamps: true,
});

productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ woocommerceId: 1 });

const Product = mongoose.model('Product', productSchema);

export default Product;