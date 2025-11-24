import express from 'express';
import jobController from '../controllers/job.controller.js';
import { validate } from '../middlewares/validator.js';
import { querySchema } from '../validators/product.validator.js';

const router = express.Router();

/**
 * @swagger
 * /api/jobs:
 *   get:
 *     summary: Get all jobs with pagination
 *     tags: [Jobs]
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
 *           default: 10
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [queued, processing, completed, failed, partial]
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           default: createdAt
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *     responses:
 *       200:
 *         description: List of jobs
 */
router.get('/', 
  validate(querySchema, 'query'), 
  jobController.getJobs
);

/**
 * @swagger
 * /api/jobs/{jobId}:
 *   get:
 *     summary: Get a single job by ID with all products
 *     tags: [Jobs]
 *     parameters:
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Job details with products
 *       404:
 *         description: Job not found
 */
router.get('/:jobId', jobController.getJob);

/**
 * @swagger
 * /api/jobs/{jobId}/logs:
 *   get:
 *     summary: Get all logs for a specific job
 *     tags: [Jobs]
 *     parameters:
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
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
 *     responses:
 *       200:
 *         description: Job logs
 *       404:
 *         description: Job not found
 */
router.get('/:jobId/logs', jobController.getJobLogs);

/**
 * @swagger
 * /api/jobs/{jobId}/cancel:
 *   post:
 *     summary: Cancel a running job
 *     tags: [Jobs]
 *     parameters:
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Job cancelled successfully
 *       400:
 *         description: Job cannot be cancelled
 *       404:
 *         description: Job not found
 */
router.post('/:jobId/cancel', jobController.cancelJob);

/**
 * @swagger
 * /api/jobs/{jobId}/retry:
 *   post:
 *     summary: Retry all failed products in a job
 *     tags: [Jobs]
 *     parameters:
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Failed products queued for retry
 *       400:
 *         description: No failed products to retry
 *       404:
 *         description: Job not found
 */
router.post('/:jobId/retry', jobController.retryFailedProducts);

/**
 * @swagger
 * /api/jobs/{jobId}:
 *   delete:
 *     summary: Delete a job and all associated data
 *     tags: [Jobs]
 *     parameters:
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Job deleted successfully
 *       404:
 *         description: Job not found
 */
router.delete('/:jobId', jobController.deleteJob);

export default router;