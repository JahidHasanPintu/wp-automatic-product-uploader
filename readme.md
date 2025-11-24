# Product Uploader API

A Node.js Express API for automated product content scraping and upload, AI-powered rewriting, and WooCommerce integration. This system can process multiple products in batch, rewrite their content using Google Gemini AI, and automatically create draft products in WooCommerce.

## 🚀 Features

- **Batch Processing**: Process up to 100 products simultaneously
- **Web Scraping**: Extract product details from WordPress/WooCommerce sites
- **AI Content Rewriting**: Utilize Google Gemini for unique, SEO-friendly content
- **WooCommerce Integration**: Automatically create draft products
- **Queue Management**: Bull queue with Redis for reliable job processing
- **Comprehensive Logging**: Track success/failure for every operation
- **Metrics & Analytics**: Dashboard with success rates and performance metrics
- **Swagger Documentation**: Interactive API documentation
- **Error Handling**: Robust error tracking and retry mechanisms
- **Rate Limiting**: Prevent API abuse

## 📋 Prerequisites

- Node.js (v18 or higher)
- MongoDB (v6 or higher)
- Redis (v6 or higher)
- Google Gemini API Key
- WooCommerce Store with API access

## 🛠️ Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd product-rewriter-api
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment variables**
```bash
cp .env.example .env
```

Edit `.env` file with your credentials:
```env
PORT=3000
NODE_ENV=development

MONGODB_URI=mongodb://localhost:27017/product-rewriter
REDIS_HOST=localhost
REDIS_PORT=6379

GEMINI_API_KEY=your_gemini_api_key
WOOCOMMERCE_URL=https://your-store.com
WOOCOMMERCE_CONSUMER_KEY=ck_xxxxxxxxxxxxx
WOOCOMMERCE_CONSUMER_SECRET=cs_xxxxxxxxxxxxx
```

4. **Start services**
```bash
# Start MongoDB
mongod

# Start Redis
redis-server

# Start the application
npm run dev
```

## 📁 Project Structure

```
product-rewriter-api/
├── src/
│   ├── config/          # Configuration files
│   ├── models/          # MongoDB schemas
│   ├── services/        # Business logic services
│   ├── controllers/     # Route controllers
│   ├── routes/          # API routes
│   ├── middlewares/     # Express middlewares
│   ├── validators/      # Request validators
│   ├── utils/           # Utility functions
│   └── server.js        # Application entry point
├── logs/                # Application logs
├── .env                 # Environment variables
└── package.json
```

## 🔌 API Endpoints

### Products

- `POST /api/products/job` - Create a new batch processing job
- `GET /api/products` - Get all products with pagination
- `GET /api/products/:id` - Get single product details
- `PATCH /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product
- `POST /api/products/:id/retry` - Retry failed product

### Jobs

- `GET /api/jobs` - Get all jobs with filters
- `GET /api/jobs/:jobId` - Get job details with products
- `GET /api/jobs/:jobId/logs` - Get job processing logs
- `POST /api/jobs/:jobId/cancel` - Cancel running job
- `POST /api/jobs/:jobId/retry` - Retry all failed products
- `DELETE /api/jobs/:jobId` - Delete job and associated data

### Metrics

- `GET /api/metrics/dashboard` - Comprehensive dashboard metrics
- `GET /api/metrics/success-rate` - Success rate over time
- `GET /api/metrics/processing-time` - Processing time statistics
- `GET /api/metrics/errors` - Error logs with grouping
- `GET /api/metrics/queue` - Current queue status

### System

- `GET /health` - Health check endpoint
- `GET /` - API information
- `GET /api-docs` - Swagger documentation

## 📝 Usage Examples

### Create a Batch Job

```bash
curl -X POST http://localhost:3000/api/products/job \
  -H "Content-Type: application/json" \
  -d '{
    "urls": [
      "https://example.com/product1",
      "https://example.com/product2",
      "https://example.com/product3"
    ]
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Job created successfully",
  "data": {
    "jobId": "job_abc123",
    "totalProducts": 3,
    "status": "processing",
    "products": [...]
  }
}
```

### Check Job Status

```bash
curl http://localhost:3000/api/jobs/job_abc123
```

### Get Dashboard Metrics

```bash
curl http://localhost:3000/api/metrics/dashboard
```

## 🔄 Processing Pipeline

1. **Scraping**: Extract product data from source URL
2. **Rewriting**: Send to Google Gemini for content rewriting
3. **Uploading**: Create draft product in WooCommerce
4. **Logging**: Record success/failure at each stage

Each stage is tracked independently, allowing for granular error handling and retry mechanisms.

## 📊 Monitoring

### Queue Status
Monitor the Bull queue through the metrics endpoint:
```bash
GET /api/metrics/queue
```

### Processing Logs
View detailed logs for each job:
```bash
GET /api/jobs/:jobId/logs
```

### Error Tracking
Get error analytics:
```bash
GET /api/metrics/errors
```

## 🔧 Configuration

### Queue Settings
Configure in `.env`:
```env
QUEUE_CONCURRENCY=5        # Concurrent jobs
QUEUE_MAX_RETRIES=3        # Max retry attempts
```

### Rate Limiting
```env
RATE_LIMIT_WINDOW_MS=900000    # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100    # Max requests per window
```

## 🛡️ Security Features

- Helmet.js for HTTP headers security
- CORS enabled
- Rate limiting per IP
- Request validation with Joi
- Input sanitization
- Error message sanitization in production

## 📈 Performance

- Concurrent processing with Bull queue
- Redis caching for queue management
- MongoDB indexing for fast queries
- Efficient scraping with Cheerio
- Optimized batch processing

## 🔍 Logging

Logs are stored in the `logs/` directory:
- `error.log` - Error-level logs
- `combined.log` - All logs

Winston logger configuration:
- Development: Console + File
- Production: File only

## 🧪 Testing

```bash
npm test
```

## 🐛 Troubleshooting

### Redis Connection Issues
```bash
# Check Redis status
redis-cli ping

# Should return: PONG
```

### MongoDB Connection Issues
```bash
# Check MongoDB status
mongosh --eval "db.adminCommand('ping')"
```

### Scraping Failures
- Verify the source website is accessible
- Check if the website has anti-scraping measures
- Review selector patterns in `scraper.service.js`

### WooCommerce API Errors
- Verify API credentials
- Check WooCommerce REST API is enabled
- Ensure proper permissions for API keys

## 📚 API Documentation

Interactive Swagger documentation is available at:
```
http://localhost:3000/api-docs
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📄 License

MIT License

## 👥 Support

For issues and questions:
- Open an issue on GitHub
- Contact support team

## 🔄 Version History

- **v1.0.0** - Initial release
  - Batch product processing
  - Google Gemini integration
  - WooCommerce API integration
  - Comprehensive logging and metrics

## 🚀 Deployment

### Production Checklist
- [ ] Set `NODE_ENV=production`
- [ ] Use production MongoDB URI
- [ ] Configure Redis with authentication
- [ ] Set up SSL/TLS certificates
- [ ] Configure reverse proxy (nginx)
- [ ] Set up process manager (PM2)
- [ ] Configure log rotation
- [ ] Set up monitoring (e.g., Prometheus)
- [ ] Configure backups

### PM2 Deployment
```bash
pm2 start src/server.js --name product-rewriter-api
pm2 save
pm2 startup
```

---

Built with ❤️ using Node.js, Express, MongoDB, Redis, and Google Gemini AI