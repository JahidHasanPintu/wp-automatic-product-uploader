import Job from '../models/Job.js';
import Product from '../models/Product.js';
import ProcessLog from '../models/ProcessLog.js';
import queueService from '../services/queue.service.js';

class JobController {
  async getJobs(req, res, next) {
    try {
      const { page, limit, status, sortBy, sortOrder } = req.query;
      const skip = (page - 1) * limit;

      const filter = {};
      if (status) filter.status = status;

      const sortOptions = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

      const [jobs, total] = await Promise.all([
        Job.find(filter)
          .sort(sortOptions)
          .skip(skip)
          .limit(limit)
          .lean(),
        Job.countDocuments(filter),
      ]);

      res.json({
        success: true,
        data: {
          jobs,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getJob(req, res, next) {
    try {
      const { jobId } = req.params;

      const job = await Job.findOne({ jobId });

      if (!job) {
        return res.status(404).json({
          success: false,
          message: 'Job not found',
        });
      }

      // Get associated products
      const products = await Product.find({ jobId })
        .select('sourceUrl status woocommerceId errorMessage processingTime')
        .lean();

      res.json({
        success: true,
        data: {
          ...job.toObject(),
          products,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getJobLogs(req, res, next) {
    try {
      const { jobId } = req.params;
      const { page = 1, limit = 50 } = req.query;
      const skip = (page - 1) * limit;

      const job = await Job.findOne({ jobId });

      if (!job) {
        return res.status(404).json({
          success: false,
          message: 'Job not found',
        });
      }

      const [logs, total] = await Promise.all([
        ProcessLog.find({ jobId })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        ProcessLog.countDocuments({ jobId }),
      ]);

      res.json({
        success: true,
        data: {
          logs,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            pages: Math.ceil(total / limit),
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async cancelJob(req, res, next) {
    try {
      const { jobId } = req.params;

      const job = await Job.findOne({ jobId });

      if (!job) {
        return res.status(404).json({
          success: false,
          message: 'Job not found',
        });
      }

      if (['completed', 'failed'].includes(job.status)) {
        return res.status(400).json({
          success: false,
          message: 'Cannot cancel a completed or failed job',
        });
      }

      // Update job status
      job.status = 'failed';
      job.errorMessage = 'Job cancelled by user';
      job.completedAt = new Date();
      await job.save();

      // Update all pending/processing products
      await Product.updateMany(
        { 
          jobId, 
          status: { $in: ['pending', 'scraping', 'rewriting', 'uploading'] } 
        },
        { 
          status: 'failed',
          errorMessage: 'Job cancelled by user',
        }
      );

      res.json({
        success: true,
        message: 'Job cancelled successfully',
        data: job,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteJob(req, res, next) {
    try {
      const { jobId } = req.params;

      const job = await Job.findOne({ jobId });

      if (!job) {
        return res.status(404).json({
          success: false,
          message: 'Job not found',
        });
      }

      // Delete associated products and logs
      await Promise.all([
        Product.deleteMany({ jobId }),
        ProcessLog.deleteMany({ jobId }),
        Job.deleteOne({ jobId }),
      ]);

      res.json({
        success: true,
        message: 'Job and associated data deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async retryFailedProducts(req, res, next) {
    try {
      const { jobId } = req.params;

      const job = await Job.findOne({ jobId });

      if (!job) {
        return res.status(404).json({
          success: false,
          message: 'Job not found',
        });
      }

      const failedProducts = await Product.find({ 
        jobId, 
        status: 'failed' 
      });

      if (failedProducts.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No failed products to retry',
        });
      }

      // Reset failed products and re-add to queue
      for (const product of failedProducts) {
        product.status = 'pending';
        product.errorMessage = null;
        product.retryCount += 1;
        await product.save();

        await queueService.addProductJob(
          jobId,
          product.sourceUrl,
          product._id.toString()
        );
      }

      // Update job status
      job.status = 'processing';
      await job.save();

      res.json({
        success: true,
        message: `${failedProducts.length} products queued for retry`,
        data: {
          retriedCount: failedProducts.length,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new JobController();