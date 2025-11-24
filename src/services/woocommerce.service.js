import WooCommerceRestApi from '@woocommerce/woocommerce-rest-api';
import logger from '../config/logger.js';

class WooCommerceService {
  constructor() {
    this.api = new WooCommerceRestApi({
      url: process.env.WOOCOMMERCE_URL,
      consumerKey: process.env.WOOCOMMERCE_CONSUMER_KEY,
      consumerSecret: process.env.WOOCOMMERCE_CONSUMER_SECRET,
      version: 'wc/v3',
      queryStringAuth: true,
    });
  }

  async createProduct(originalData, rewrittenData) {
    const startTime = Date.now();
    try {
      logger.info(`Creating product in WooCommerce: ${rewrittenData.title}`);

      const productPayload = this.buildProductPayload(originalData, rewrittenData);
      
      const response = await this.api.post('products', productPayload);
      
      const uploadingTime = Date.now() - startTime;
      logger.info(`Product created successfully with ID: ${response.data.id} in ${uploadingTime}ms`);

      return {
        success: true,
        productId: response.data.id,
        uploadingTime,
      };
    } catch (error) {
      const uploadingTime = Date.now() - startTime;
      logger.error(`Failed to create product in WooCommerce: ${error.message}`);
      
      return {
        success: false,
        error: error.response?.data?.message || error.message,
        uploadingTime,
      };
    }
  }

  buildProductPayload(originalData, rewrittenData) {
    const payload = {
      name: rewrittenData.title,
      type: 'simple',
      status: 'draft', // Create as draft for admin review
      description: rewrittenData.description,
      short_description: rewrittenData.shortDescription,
      categories: rewrittenData.categories.map(cat => ({ name: cat })),
      tags: rewrittenData.tags.map(tag => ({ name: tag })),
      meta_data: [
        {
          key: '_yoast_wpseo_title',
          value: rewrittenData.metaTitle,
        },
        {
          key: '_yoast_wpseo_metadesc',
          value: rewrittenData.metaDescription,
        },
      ],
    };

    // Add pricing if available
    if (originalData.regularPrice) {
      payload.regular_price = this.cleanPrice(originalData.regularPrice);
    }

    if (originalData.salePrice) {
      payload.sale_price = this.cleanPrice(originalData.salePrice);
    }

    // Add SKU if available
    if (originalData.sku) {
      payload.sku = originalData.sku;
    }

    // Add attributes if available
    if (originalData.attributes && Object.keys(originalData.attributes).length > 0) {
      payload.attributes = Object.entries(originalData.attributes).map(([name, value]) => ({
        name,
        options: [value],
        visible: true,
      }));
    }

    return payload;
  }

  cleanPrice(priceString) {
    // Remove currency symbols and extract numeric value
    return priceString.replace(/[^0-9.]/g, '');
  }

  async updateProduct(productId, data) {
    try {
      const response = await this.api.put(`products/${productId}`, data);
      return {
        success: true,
        productId: response.data.id,
      };
    } catch (error) {
      logger.error(`Failed to update product ${productId}: ${error.message}`);
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  async deleteProduct(productId) {
    try {
      await this.api.delete(`products/${productId}`, { force: true });
      return { success: true };
    } catch (error) {
      logger.error(`Failed to delete product ${productId}: ${error.message}`);
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  async getProduct(productId) {
    try {
      const response = await this.api.get(`products/${productId}`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }
}

export default new WooCommerceService();