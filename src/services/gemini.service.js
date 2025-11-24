import { GoogleGenerativeAI } from '@google/generative-ai';
import logger from '../config/logger.js';

class GeminiService {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-pro' });
  }

  async rewriteProduct(productData) {
    const startTime = Date.now();
    try {
      logger.info(`Starting content rewrite for product: ${productData.title}`);

      const prompt = this.buildPrompt(productData);
      
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      const rewrittenData = this.parseRewrittenContent(text);
      
      const rewritingTime = Date.now() - startTime;
      logger.info(`Successfully rewrote content in ${rewritingTime}ms`);

      return {
        success: true,
        data: rewrittenData,
        rewritingTime,
      };
    } catch (error) {
      const rewritingTime = Date.now() - startTime;
      logger.error(`Failed to rewrite content: ${error.message}`);
      
      return {
        success: false,
        error: error.message,
        rewritingTime,
      };
    }
  }

  buildPrompt(productData) {
    return `You are an expert e-commerce content writer. Rewrite the following product information to make it unique, engaging, and SEO-friendly. Maintain all factual information like price, SKU, and attributes, but rewrite all descriptive text.

Original Product Data:
Title: ${productData.title}
Description: ${productData.description}
Short Description: ${productData.shortDescription}
Categories: ${productData.categories.join(', ')}
Tags: ${productData.tags.join(', ')}
Meta Title: ${productData.metaTitle}
Meta Description: ${productData.metaDescription}

Requirements:
1. Create a compelling, unique title (60 characters max)
2. Write a detailed, engaging product description (200-500 words)
3. Create a concise short description (1-2 sentences, 150 characters max)
4. Suggest relevant categories (3-5)
5. Suggest relevant tags (5-10)
6. Write an SEO-optimized meta title (55-60 characters)
7. Write an SEO-optimized meta description (150-160 characters)

Return the response in the following JSON format:
{
  "title": "rewritten title",
  "description": "rewritten description",
  "shortDescription": "rewritten short description",
  "categories": ["category1", "category2"],
  "tags": ["tag1", "tag2", "tag3"],
  "metaTitle": "rewritten meta title",
  "metaDescription": "rewritten meta description"
}

Only return the JSON object, no additional text.`;
  }

  parseRewrittenContent(text) {
    try {
      // Remove markdown code blocks if present
      const cleanText = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const parsed = JSON.parse(cleanText);
      
      return {
        title: parsed.title || '',
        description: parsed.description || '',
        shortDescription: parsed.shortDescription || '',
        categories: Array.isArray(parsed.categories) ? parsed.categories : [],
        tags: Array.isArray(parsed.tags) ? parsed.tags : [],
        metaTitle: parsed.metaTitle || '',
        metaDescription: parsed.metaDescription || '',
      };
    } catch (error) {
      logger.error(`Failed to parse Gemini response: ${error.message}`);
      throw new Error('Failed to parse AI response');
    }
  }

  async rewriteBatch(productsData) {
    const results = [];
    
    for (const productData of productsData) {
      const result = await this.rewriteProduct(productData);
      results.push(result);
      
      // Small delay to avoid rate limiting
      await this.delay(1000);
    }
    
    return results;
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default new GeminiService();