import Bull from 'bull';
import redis from '../config/redis.js';
import scraperService from './scraper.service.js';
import geminiService from './gemini.service.js';
import woocommerceService from './woocommerce.service.js';
import Product from '../models/Product.js';
import Job from '../models/Job.js';
import ProcessLog from '../models/ProcessLog.js';
import logger from '../config/logger.js';

class QueueService {
  constructor() {
    this.productQueue = new Bull('product-processing', {
      redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        password: process.env.REDIS_PASSWORD || undefined,
      },
      defaultJobOptions: {
        attempts: parseInt(process.env.QUEUE_MAX_RETRIES) || 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: 100,
        removeOnFail: 500,
      },
    });

    this.setupProcessors();
    this.setupEventHandlers();
  }

  setupProcessors() {
    this.productQueue.process(
      parseInt(process.env.QUEUE_CONCURRENCY) || 5,
      async (job) => {
        return await this.processProduct(job.data);
      }
    );
  }

  setupEventHandlers() {
    this.productQueue.on('completed', async (job, result) => {
      logger.info(`Job ${job.id} completed successfully`);
      await this.updateJobProgress(job.data.jobId);
    });

    this.productQueue.on('failed', async (job, err) => {
      logger.error(`Job ${job.id} failed: ${err.message}`);
      await this.updateJobProgress(job.data.jobId);
    });

    this.productQueue.on('stalled', (job) => {
      logger.warn(`Job ${job.id} stalled`);
    });
  }

  async processProduct(data) {
    const { jobId, url, productId } = data;
    const startTime = Date.now();

    try {
      // Update product status
      await Product.findByIdAndUpdate(productId, { status: 'scraping' });

      // Step 1: Scrape product
      const scrapeResult = await scraperService.scrapeProduct(url);
      
      if (!scrapeResult.success) {
        throw new Error(`Scraping failed: ${scrapeResult.error}`);
      }

      await this.logProcess(jobId, productId, url, 'scraping', 'success', 
        'Product scraped successfully', scrapeResult.scrapingTime);

      await Product.findByIdAndUpdate(productId, {
        originalData: scrapeResult.data,
        status: 'rewriting',
        'processingTime.scrapingTime': scrapeResult.scrapingTime,
      });

      // Step 2: Rewrite content with Gemini
      const rewriteResult = await geminiService.rewriteProduct(scrapeResult.data);
      
      if (!rewriteResult.success) {
        throw new Error(`Rewriting failed: ${rewriteResult.error}`);
      }

      await this.logProcess(jobId, productId, url, 'rewriting', 'success',
        'Content rewritten successfully', rewriteResult.rewritingTime);

      await Product.findByIdAndUpdate(productId, {
        rewrittenData: rewriteResult.data,
        status: 'uploading',
        'processingTime.rewritingTime': rewriteResult.rewritingTime,
      });

      // Step 3: Upload to WooCommerce
      const uploadResult = await woocommerceService.createProduct(
        scrapeResult.data,
        rewriteResult.data
      );

      if (!uploadResult.success) {
        throw new Error(`Upload failed: ${uploadResult.error}`);
      }

      await this.logProcess(jobId, productId, url, 'uploading', 'success',
        'Product uploaded to WooCommerce', uploadResult.uploadingTime);

      const totalTime = Date.now() - startTime;

      await Product.findByIdAndUpdate(productId, {
        woocommerceId: uploadResult.productId,
        status: 'completed',
        'processingTime.uploadingTime': uploadResult.uploadingTime,
        'processingTime.totalTime': totalTime,
      });

      await this.logProcess(jobId, productId, url, 'completed', 'success',
        `Product processing completed. WooCommerce ID: ${uploadResult.productId}`, totalTime);

      return {
        success: true,
        productId: uploadResult.productId,
        totalTime,
      };

    } catch (error) {
      const totalTime = Date.now() - startTime;
      
      await Product.findByIdAndUpdate(productId, {
        status: 'failed',
        errorMessage: error.message,
        'processingTime.totalTime': totalTime,
      });

      await this.logProcess(jobId, productId, url, 'completed', 'failed',
        error.message, totalTime, { stack: error.stack });

      throw error;
    }
  }

  async addProductJob(jobId, url, productId) {
    return await this.productQueue.add({
      jobId,
      url,
      productId,
    }, {
      jobId: `${jobId}-${productId}`,
    });
  }

  async logProcess(jobId, productId, url, stage, status, message, duration = null, errorDetails = null) {
    try {
      await ProcessLog.create({
        jobId,
        productId,
        sourceUrl: url,
        stage,
        status,
        message,
        duration,
        errorDetails,
      });
    } catch (error) {
      logger.error(`Failed to create process log: ${error.message}`);
    }
  }

  async updateJobProgress(jobId) {
    try {
      const products = await Product.find({ jobId });
      const totalProducts = products.length;
      const completedProducts = products.filter(p => 
        p.status === 'completed' || p.status === 'failed'
      ).length;
      const successCount = products.filter(p => p.status === 'completed').length;
      const failedCount = products.filter(p => p.status === 'failed').length;

      const avgProcessingTime = products
        .filter(p => p.processingTime?.totalTime)
        .reduce((sum, p) => sum + p.processingTime.totalTime, 0) / 
        (products.filter(p => p.processingTime?.totalTime).length || 1);

      const updateData = {
        processedProducts: completedProducts,
        successCount,
        failedCount,
        'metadata.averageProcessingTime': Math.round(avgProcessingTime),
      };

      if (completedProducts === totalProducts) {
        updateData.status = failedCount === totalProducts ? 'failed' : 
                          failedCount > 0 ? 'partial' : 'completed';
        updateData.completedAt = new Date();
      } else if (completedProducts > 0) {
        updateData.status = 'processing';
      }

      await Job.findOneAndUpdate({ jobId }, updateData);
    } catch (error) {
      logger.error(`Failed to update job progress: ${error.message}`);
    }
  }

  async getQueueStats() {
    const waiting = await this.productQueue.getWaitingCount();
    const active = await this.productQueue.getActiveCount();
    const completed = await this.productQueue.getCompletedCount();
    const failed = await this.productQueue.getFailedCount();
    const delayed = await this.productQueue.getDelayedCount();

    return {
      waiting,
      active,
      completed,
      failed,
      delayed,
      total: waiting + active + completed + failed + delayed,
    };
  }

  async clearQueue() {
    await this.productQueue.empty();
    await this.productQueue.clean(0, 'completed');
    await this.productQueue.clean(0, 'failed');
  }
}

export default new QueueService();