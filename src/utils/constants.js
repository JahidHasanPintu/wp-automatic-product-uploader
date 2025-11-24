export const JOB_STATUS = {
  QUEUED: 'queued',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  PARTIAL: 'partial',
};

export const PRODUCT_STATUS = {
  PENDING: 'pending',
  SCRAPING: 'scraping',
  REWRITING: 'rewriting',
  UPLOADING: 'uploading',
  COMPLETED: 'completed',
  FAILED: 'failed',
};

export const PROCESS_STAGE = {
  SCRAPING: 'scraping',
  REWRITING: 'rewriting',
  UPLOADING: 'uploading',
  COMPLETED: 'completed',
};

export const LOG_STATUS = {
  SUCCESS: 'success',
  FAILED: 'failed',
};

export const WOOCOMMERCE_PRODUCT_STATUS = {
  DRAFT: 'draft',
  PENDING: 'pending',
  PRIVATE: 'private',
  PUBLISH: 'publish',
};

export const ERROR_MESSAGES = {
  INVALID_URL: 'Invalid URL format',
  SCRAPING_FAILED: 'Failed to scrape product data',
  REWRITING_FAILED: 'Failed to rewrite content',
  UPLOAD_FAILED: 'Failed to upload to WooCommerce',
  JOB_NOT_FOUND: 'Job not found',
  PRODUCT_NOT_FOUND: 'Product not found',
  INVALID_STATUS: 'Invalid status',
  RATE_LIMIT_EXCEEDED: 'Rate limit exceeded',
};

export const SUCCESS_MESSAGES = {
  JOB_CREATED: 'Job created successfully',
  PRODUCT_UPDATED: 'Product updated successfully',
  PRODUCT_DELETED: 'Product deleted successfully',
  JOB_CANCELLED: 'Job cancelled successfully',
  RETRY_QUEUED: 'Product queued for retry',
};

export const VALIDATION_RULES = {
  MAX_URLS_PER_BATCH: 100,
  MIN_URLS_PER_BATCH: 1,
  MAX_URL_LENGTH: 2048,
  MAX_TITLE_LENGTH: 200,
  MAX_DESCRIPTION_LENGTH: 10000,
  MAX_SHORT_DESCRIPTION_LENGTH: 500,
};

export const QUEUE_CONFIG = {
  DEFAULT_CONCURRENCY: 5,
  MAX_RETRIES: 3,
  BACKOFF_DELAY: 2000,
  JOB_TIMEOUT: 300000, // 5 minutes
};

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
};

export const GEMINI_CONFIG = {
  MODEL: 'gemini-pro',
  MAX_TOKENS: 2048,
  TEMPERATURE: 0.7,
};

export const SCRAPER_CONFIG = {
  TIMEOUT: 30000,
  USER_AGENT: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  MAX_REDIRECTS: 5,
};