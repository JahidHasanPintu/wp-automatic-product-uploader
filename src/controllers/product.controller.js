import Product from '../models/Product.js';
import Job from '../models/Job.js';
import queueService from '../services/queue.service.js';
import logger from '../config/logger.js';
import { v4 as uuidv4 } from 'uuid';

class ProductController {
  async createJob(req, res, next) {
    try {
      const { urls } = req.body;
      const jobId = uuidv4();

      logger.info(`Creating new job ${jobId} with ${urls.length} URLs`);

      // Create job record
      const job = await Job.create({
        jobId,
        urls,
        totalProducts: urls.length,
        status: 'queued',
      });

      // Create product records and add to queue
      const products = [];
      for (const url of urls) {
        const product = await Product.create({
          jobId,
          sourceUrl: url,
          status: 'pending',
        });
        products.push(product);

        // Add to processing queue
        await queueService.addProductJob(jobId, url, product._id.toString());
      }

      // Update job to processing
      await Job.findOneAndUpdate({ jobId }, { 
        status: 'processing',
        startedAt: new Date(),
      });

      logger.info(`Job ${jobId} created successfully with ${products.length} products`);

      res.status(201).json({
        success: true,
        message: 'Job created successfully',
        data: {
          jobId,
          totalProducts: urls.length,
          status: 'processing',
          products: products.map(p => ({
            id: p._id,
            url: p.sourceUrl,
            status: p.status,
          })),
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getProducts(req, res, next) {
    try {
      const { page, limit, status, jobId } = req.query;
      const skip = (page - 1) * limit;

      const filter = {};
      if (status) filter.status = status;
      if (jobId) filter.jobId = jobId;

      const [products, total] = await Promise.all([
        Product.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Product.countDocuments(filter),
      ]);

      res.json({
        success: true,
        data: {
          products,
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

  async getProduct(req, res, next) {
    try {
      const { id } = req.params;

      const product = await Product.findById(id);

      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Product not found',
        });
      }

      res.json({
        success: true,
        data: product,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateProduct(req, res, next) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const product = await Product.findByIdAndUpdate(
        id,
        { $set: updateData },
        { new: true, runValidators: true }
      );

      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Product not found',
        });
      }

      res.json({
        success: true,
        message: 'Product updated successfully',
        data: product,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteProduct(req, res, next) {
    try {
      const { id } = req.params;

      const product = await Product.findByIdAndDelete(id);

      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Product not found',
        });
      }

      res.json({
        success: true,
        message: 'Product deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async retryProduct(req, res, next) {
    try {
      const { id } = req.params;

      const product = await Product.findById(id);

      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Product not found',
        });
      }

      if (product.status !== 'failed') {
        return res.status(400).json({
          success: false,
          message: 'Only failed products can be retried',
        });
      }

      // Reset product status
      product.status = 'pending';
      product.errorMessage = null;
      product.retryCount += 1;
      await product.save();

      // Re-add to queue
      await queueService.addProductJob(
        product.jobId,
        product.sourceUrl,
        product._id.toString()
      );

      res.json({
        success: true,
        message: 'Product queued for retry',
        data: product,
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new ProductController();