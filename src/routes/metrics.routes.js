import express from 'express';
import metricsController from '../controllers/metrics.controller.js';
import { validate } from '../middlewares/validator.js';
import { dateRangeSchema } from '../validators/product.validator.js';

const router = express.Router();

/**
 * @swagger
 * /api/metrics/dashboard:
 *   get:
 *     summary: Get comprehensive dashboard metrics
 *     tags: [Metrics]
 *     responses:
 *       200:
 *         description: Dashboard metrics including jobs, products, and queue status
 */
router.get('/dashboard', metricsController.getDashboard);

/**
 * @swagger
 * /api/metrics/success-rate:
 *   get:
 *     summary: Get success rate statistics over time
 *     tags: [Metrics]
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Success rate by day
 */
router.get('/success-rate', 
  validate(dateRangeSchema, 'query'), 
  metricsController.getSuccessRate
);

/**
 * @swagger
 * /api/metrics/processing-time:
 *   get:
 *     summary: Get processing time statistics
 *     tags: [Metrics]
 *     responses:
 *       200:
 *         description: Average, min, max processing times
 */
router.get('/processing-time', metricsController.getProcessingTimeStats);

/**
 * @swagger
 * /api/metrics/errors:
 *   get:
 *     summary: Get error logs with grouping
 *     tags: [Metrics]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *       - in: query
 *         name: stage
 *         schema:
 *           type: string
 *           enum: [scraping, rewriting, uploading]
 *     responses:
 *       200:
 *         description: Error logs and error groups
 */
router.get('/errors', metricsController.getErrorLogs);

/**
 * @swagger
 * /api/metrics/queue:
 *   get:
 *     summary: Get current queue status
 *     tags: [Metrics]
 *     responses:
 *       200:
 *         description: Queue statistics (waiting, active, completed, failed)
 */
router.get('/queue', metricsController.getQueueStatus);

export default router;