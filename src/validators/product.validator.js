import Joi from 'joi';

export const createJobSchema = Joi.object({
  urls: Joi.array()
    .items(Joi.string().uri().required())
    .min(1)
    .max(100)
    .required()
    .messages({
      'array.min': 'At least one URL is required',
      'array.max': 'Maximum 100 URLs allowed per batch',
      'string.uri': 'Each URL must be a valid URI',
    }),
});

export const getJobSchema = Joi.object({
  jobId: Joi.string().required(),
});

export const querySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  status: Joi.string().valid('queued', 'processing', 'completed', 'failed', 'partial'),
  sortBy: Joi.string().valid('createdAt', 'updatedAt', 'status').default('createdAt'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
});

export const dateRangeSchema = Joi.object({
  startDate: Joi.date().iso(),
  endDate: Joi.date().iso().min(Joi.ref('startDate')),
}).and('startDate', 'endDate');

export const productQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  status: Joi.string().valid('pending', 'scraping', 'rewriting', 'uploading', 'completed', 'failed'),
  jobId: Joi.string(),
});

export const updateProductSchema = Joi.object({
  status: Joi.string().valid('pending', 'scraping', 'rewriting', 'uploading', 'completed', 'failed'),
  woocommerceId: Joi.number().integer(),
  rewrittenData: Joi.object({
    title: Joi.string(),
    description: Joi.string(),
    shortDescription: Joi.string(),
    categories: Joi.array().items(Joi.string()),
    tags: Joi.array().items(Joi.string()),
    metaTitle: Joi.string(),
    metaDescription: Joi.string(),
  }),
}).min(1);