import axios from 'axios';
import * as cheerio from 'cheerio';
import logger from '../config/logger.js';

class ScraperService {
  async scrapeProduct(url) {
    const startTime = Date.now();
    try {
      logger.info(`Starting to scrape URL: ${url}`);

      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        timeout: 30000,
      });

      const $ = cheerio.load(response.data);
      
      const productData = this.extractProductData($);
      
      const scrapingTime = Date.now() - startTime;
      logger.info(`Successfully scraped ${url} in ${scrapingTime}ms`);

      return {
        success: true,
        data: productData,
        scrapingTime,
      };
    } catch (error) {
      const scrapingTime = Date.now() - startTime;
      logger.error(`Failed to scrape ${url}: ${error.message}`);
      
      return {
        success: false,
        error: error.message,
        scrapingTime,
      };
    }
  }

  extractProductData($) {
    // WooCommerce/WordPress standard selectors
    const title = this.extractText($, [
      '.product_title',
      '.entry-title',
      'h1.title',
      'h1',
    ]);

    const description = this.extractHTML($, [
      '.woocommerce-product-details__short-description',
      '.product-description',
      '.entry-content',
      '[itemprop="description"]',
    ]);

    const shortDescription = this.extractText($, [
      '.woocommerce-product-details__short-description p',
      '.short-description',
    ]);

    const price = this.extractText($, [
      '.price .woocommerce-Price-amount',
      '.price ins .amount',
      'p.price',
      '[itemprop="price"]',
    ]);

    const regularPrice = this.extractText($, [
      '.price del .amount',
      'del .woocommerce-Price-amount',
    ]);

    const salePrice = this.extractText($, [
      '.price ins .amount',
      'ins .woocommerce-Price-amount',
    ]);

    const sku = this.extractText($, [
      '.sku',
      '[itemprop="sku"]',
      '.product_meta .sku',
    ]);

    const categories = this.extractArray($, [
      '.posted_in a',
      '.product_meta a[rel="tag"]',
      '.product-categories a',
    ]);

    const tags = this.extractArray($, [
      '.tagged_as a',
      '.product-tags a',
    ]);

    const attributes = this.extractAttributes($);

    const metaTitle = $('meta[property="og:title"]').attr('content') || 
                      $('title').text();

    const metaDescription = $('meta[property="og:description"]').attr('content') || 
                           $('meta[name="description"]').attr('content');

    return {
      title,
      description,
      shortDescription,
      price,
      regularPrice: regularPrice || price,
      salePrice: salePrice || null,
      sku,
      categories,
      tags,
      attributes,
      metaTitle,
      metaDescription,
    };
  }

  extractText($, selectors) {
    for (const selector of selectors) {
      const element = $(selector).first();
      if (element.length) {
        return element.text().trim();
      }
    }
    return '';
  }

  extractHTML($, selectors) {
    for (const selector of selectors) {
      const element = $(selector).first();
      if (element.length) {
        return element.html().trim();
      }
    }
    return '';
  }

  extractArray($, selectors) {
    for (const selector of selectors) {
      const elements = $(selector);
      if (elements.length) {
        return elements.map((_, el) => $(el).text().trim()).get();
      }
    }
    return [];
  }

  extractAttributes($) {
    const attributes = {};
    $('.woocommerce-product-attributes tr, .shop_attributes tr').each((_, row) => {
      const label = $(row).find('th').text().trim();
      const value = $(row).find('td').text().trim();
      if (label && value) {
        attributes[label] = value;
      }
    });
    return attributes;
  }
}

export default new ScraperService();