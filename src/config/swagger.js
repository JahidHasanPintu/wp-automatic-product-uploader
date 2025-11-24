import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Product Rewriter API',
      version: '1.0.0',
      description: 'API for automated product content rewriting and WooCommerce integration',
      contact: {
        name: 'API Support',
      },
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 3000}`,
        description: 'Development server',
      },
    ],
    components: {
      schemas: {
        Product: {
          type: 'object',
          properties: {
            sourceUrl: { type: 'string', format: 'uri' },
            originalData: { type: 'object' },
            rewrittenData: { type: 'object' },
            woocommerceId: { type: 'number' },
            status: { type: 'string', enum: ['pending', 'processing', 'completed', 'failed'] },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        Job: {
          type: 'object',
          properties: {
            jobId: { type: 'string' },
            urls: { type: 'array', items: { type: 'string' } },
            status: { type: 'string', enum: ['queued', 'processing', 'completed', 'failed'] },
            totalProducts: { type: 'number' },
            processedProducts: { type: 'number' },
            successCount: { type: 'number' },
            failedCount: { type: 'number' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  },
  apis: ['./src/routes/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;