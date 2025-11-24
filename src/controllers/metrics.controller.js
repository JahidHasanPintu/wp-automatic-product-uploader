import Job from '../models/Job.js';
import Product from '../models/Product.js';
import ProcessLog from '../models/ProcessLog.js';
import queueService from '../services/queue.service.js';

class MetricsController {
  async getDashboard(req, res, next) {
    try {
      const [
        totalJobs,
        totalProducts,
        queueStats,
        jobStats,
        productStats,
        recentActivity,
      ] = await Promise.all([
        Job.countDocuments(),
        Product.countDocuments(),
        queueService.getQueueStats(),
        this.getJobStats(),
        this.getProductStats(),
        this.getRecentActivity(),
      ]);

      res.json({
        success: true,
        data: {
          overview: {
            totalJobs,
            totalProducts,
            queue: queueStats,
          },
          jobs: jobStats,
          products: productStats,
          recentActivity,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getJobStats() {
    const stats = await Job.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const statusCounts = {
      queued: 0,
      processing: 0,
      completed: 0,
      failed: 0,
      partial: 0,
    };

    stats.forEach(stat => {
      statusCounts[stat._id] = stat.count;
    });

    return statusCounts;
  }

  async getProductStats() {
    const [statusStats, avgProcessingTime] = await Promise.all([
      Product.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
      Product.aggregate([
        {
          $match: {
            'processingTime.totalTime': { $exists: true },
          },
        },
        {
          $group: {
            _id: null,
            avgTotal: { $avg: '$processingTime.totalTime' },
            avgScraping: { $avg: '$processingTime.scrapingTime' },
            avgRewriting: { $avg: '$processingTime.rewritingTime' },
            avgUploading: { $avg: '$processingTime.uploadingTime' },
          },
        },
      ]),
    ]);

    const statusCounts = {
      pending: 0,
      scraping: 0,
      rewriting: 0,
      uploading: 0,
      completed: 0,
      failed: 0,
    };

    statusStats.forEach(stat => {
      statusCounts[stat._id] = stat.count;
    });

    return {
      byStatus: statusCounts,
      averageProcessingTime: avgProcessingTime[0] || {
        avgTotal: 0,
        avgScraping: 0,
        avgRewriting: 0,
        avgUploading: 0,
      },
    };
  }

  async getRecentActivity() {
    const [recentJobs, recentProducts] = await Promise.all([
      Job.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('jobId status totalProducts successCount failedCount createdAt')
        .lean(),
      Product.find()
        .sort({ updatedAt: -1 })
        .limit(10)
        .select('sourceUrl status woocommerceId updatedAt')
        .lean(),
    ]);

    return {
      recentJobs,
      recentProducts,
    };
  }

  async getSuccessRate(req, res, next) {
    try {
      const { startDate, endDate } = req.query;

      const dateFilter = {};
      if (startDate && endDate) {
        dateFilter.createdAt = {
          $gte: new Date(startDate),
          $lte: new Date(endDate),
        };
      }

      const results = await Product.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            total: { $sum: 1 },
            successful: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            },
            failed: {
              $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]);

      const successRate = results.map(day => ({
        date: day._id,
        total: day.total,
        successful: day.successful,
        failed: day.failed,
        successRate: day.total > 0 ? (day.successful / day.total) * 100 : 0,
      }));

      res.json({
        success: true,
        data: successRate,
      });
    } catch (error) {
      next(error);
    }
  }

  async getProcessingTimeStats(req, res, next) {
    try {
      const stats = await Product.aggregate([
        {
          $match: {
            'processingTime.totalTime': { $exists: true },
          },
        },
        {
          $group: {
            _id: null,
            avgTotal: { $avg: '$processingTime.totalTime' },
            minTotal: { $min: '$processingTime.totalTime' },
            maxTotal: { $max: '$processingTime.totalTime' },
            avgScraping: { $avg: '$processingTime.scrapingTime' },
            avgRewriting: { $avg: '$processingTime.rewritingTime' },
            avgUploading: { $avg: '$processingTime.uploadingTime' },
          },
        },
      ]);

      res.json({
        success: true,
        data: stats[0] || {},
      });
    } catch (error) {
      next(error);
    }
  }

  async getErrorLogs(req, res, next) {
    try {
      const { page = 1, limit = 50, stage } = req.query;
      const skip = (page - 1) * limit;

      const filter = { status: 'failed' };
      if (stage) filter.stage = stage;

      const [logs, total] = await Promise.all([
        ProcessLog.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        ProcessLog.countDocuments(filter),
      ]);

      // Group errors by message
      const errorGroups = await ProcessLog.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$message',
            count: { $sum: 1 },
            stage: { $first: '$stage' },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]);

      res.json({
        success: true,
        data: {
          logs,
          errorGroups,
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

  async getQueueStatus(req, res, next) {
    try {
      const stats = await queueService.getQueueStats();

      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new MetricsController();