export type DetectedItem = { 
  ingredient_id: string; 
  confidence: number; 
  source_category: "fridge"|"pantry"|"freezer";
  display_name?: string;
  quantity_estimate?: string;
  freshness_indicator?: "fresh" | "frozen" | "canned" | "dried" | "unknown";
};

export interface VisionProvider {
  detectFromBuffer(buf: Buffer, category: "fridge"|"pantry"|"freezer"): Promise<DetectedItem[]>;
}

// Enhanced OpenAI Vision provider with better ingredient recognition
export class OpenAIVisionProvider implements VisionProvider {
  private client: any;
  private apiKey: string;
  private categoryPrompts: Record<string, string>;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.client = null;
    
    // Category-specific prompts for better recognition
    this.categoryPrompts = {
      fridge: `Focus on fresh, perishable items:
- Fresh produce (vegetables, fruits, herbs)
- Dairy products (milk, cheese, yogurt, eggs)
- Fresh meat, fish, and poultry
- Leftovers and prepared foods
- Beverages and drinks
- Fresh condiments and sauces`,
      
      pantry: `Focus on dry goods and shelf-stable items:
- Grains and cereals (rice, pasta, bread, flour)
- Canned goods (vegetables, fruits, beans, soups)
- Dried goods (beans, lentils, nuts, dried fruits)
- Spices, herbs, and seasonings
- Oils, vinegars, and condiments
- Snacks and packaged foods
- Baking ingredients`,
      
      freezer: `Focus on frozen items:
- Frozen vegetables and fruits
- Frozen meat, fish, and poultry
- Frozen prepared meals and entrees
- Ice cream and frozen desserts
- Frozen bread and baked goods
- Frozen herbs and ingredients`
    };
  }

  private async getClient() {
    if (!this.client) {
      const { OpenAI } = await import('openai');
      this.client = new OpenAI({
        apiKey: this.apiKey,
      });
    }
    return this.client;
  }

  private getSystemPrompt(category: "fridge"|"pantry"|"freezer"): string {
    return `You are an expert food analyst specializing in ${category} contents. Your task is to identify all visible food ingredients and return them in a structured JSON format.

${this.categoryPrompts[category]}

IMPORTANT INSTRUCTIONS:
1. Return ONLY valid JSON array - no other text, no markdown formatting
2. Each item must have these exact fields:
   - ingredient_id: Standardized ID (e.g., "ING:chicken_breast", "ING:broccoli", "ING:olive_oil")
   - confidence: Number between 0.0 and 1.0 (0.9+ for very clear items, 0.7-0.8 for somewhat clear, 0.5-0.6 for partially visible)
   - display_name: Human-readable name (e.g., "Chicken Breast", "Fresh Broccoli")
   - quantity_estimate: Rough quantity if visible (e.g., "1 package", "2 cups", "500g")
   - freshness_indicator: One of: "fresh", "frozen", "canned", "dried", "unknown"

3. Use these ingredient ID patterns as examples, but feel free to create new ones for any ingredients you identify:
   - Proteins: ING:chicken_breast, ING:ground_beef, ING:salmon_fillet, ING:eggs, ING:chicken_thighs, ING:pork_chops, ING:ground_turkey, ING:beef_steak, ING:fish_fillet
   - Vegetables: ING:broccoli, ING:carrots, ING:spinach, ING:bell_peppers, ING:onions, ING:garlic, ING:tomatoes, ING:potatoes, ING:zucchini, ING:mushrooms, ING:celery, ING:cucumber
   - Fruits: ING:apples, ING:bananas, ING:oranges, ING:berries, ING:lemons, ING:limes, ING:grapes, ING:pears, ING:peaches, ING:pineapple, ING:mango
   - Dairy: ING:milk, ING:cheese_cheddar, ING:yogurt, ING:butter, ING:cream, ING:sour_cream, ING:cottage_cheese, ING:heavy_cream, ING:half_and_half
   - Grains: ING:rice_basmati, ING:pasta_spaghetti, ING:bread_whole_wheat, ING:flour, ING:oats, ING:quinoa, ING:barley, ING:cornmeal, ING:breadcrumbs
   - Condiments: ING:olive_oil, ING:soy_sauce, ING:ketchup, ING:mustard, ING:hot_sauce, ING:vinegar, ING:mayonnaise, ING:worcestershire_sauce
   - Herbs & Spices: ING:basil, ING:oregano, ING:thyme, ING:rosemary, ING:parsley, ING:cilantro, ING:ginger, ING:garlic_powder, ING:onion_powder, ING:chili_powder
   
   IMPORTANT: These are just examples to show the format. You can and should create new ingredient IDs for any food items you identify that aren't in this list. Follow the pattern ING:ingredient_name (lowercase with underscores) for any new ingredients you discover.

4. BE THOROUGH - identify EVERY food item you can see, even if partially visible or unclear
5. Don't miss any visible ingredients - be comprehensive
6. If you see multiple of the same item, list it once with appropriate quantity
7. For packaged foods, use generic names unless brand is clearly visible
8. Include items that might be in the background or partially obscured
9. Look for small items like herbs, spices, and condiments
10. Consider items that might be in containers or bags

Example response format:
[
  {
    "ingredient_id": "ING:chicken_breast",
    "confidence": 0.95,
    "display_name": "Chicken Breast",
    "quantity_estimate": "2 packages",
    "freshness_indicator": "fresh"
  }
]`;
  }

  async detectFromBuffer(buf: Buffer, category: "fridge"|"pantry"|"freezer"): Promise<DetectedItem[]> {
    try {
      const client = await this.getClient();
      
      // Convert buffer to base64
      const base64Image = buf.toString('base64');
      
      // Determine image format for proper MIME type
      const imageFormat = this.detectImageFormat(buf);
      const mimeType = imageFormat === 'png' ? 'image/png' : 'image/jpeg';
      
      console.log(`🔍 Analyzing ${category} image (${imageFormat.toUpperCase()}, ${Math.round(buf.length / 1024)}KB)`);
      
      // Use OpenAI's GPT-4 Vision model with enhanced prompt
      const response = await client.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: this.getSystemPrompt(category)
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Analyze this ${category} image and identify ALL visible food ingredients. Be extremely thorough and comprehensive - don't miss any items, even if they're partially visible, in the background, or in containers. Look for every single food item you can identify.`
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${base64Image}`,
                  detail: "high"
                }
              }
            ]
          }
        ],
        max_tokens: 1500,
        temperature: 0.1
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        console.warn('⚠️ No content received from OpenAI');
        return [];
      }

      console.log(`📝 Raw OpenAI response:`, content);

      // Parse the JSON response
      try {
        let detectedItems;
        
        // Parse the JSON array response
        detectedItems = JSON.parse(content);
        console.log(`🔍 Parsed response structure:`, Array.isArray(detectedItems) ? `Array with ${detectedItems.length} items` : typeof detectedItems);
        
        if (Array.isArray(detectedItems)) {
          console.log(`📋 Found ${detectedItems.length} raw detected items:`, detectedItems);
          
          const processedItems = detectedItems.map((item: any) => this.processDetectedItem(item, category));
          
          // Filter out invalid items and log results
          const validItems = processedItems.filter(item => item.ingredient_id && item.ingredient_id !== 'ING:unknown');
          
          console.log(`✅ Successfully processed ${validItems.length} ingredients from ${category}:`);
          validItems.forEach(item => {
            console.log(`  🥬 ${item.display_name || item.ingredient_id} (${Math.round(item.confidence * 100)}% confidence)`);
            console.log(`     - ID: ${item.ingredient_id}`);
            console.log(`     - Quantity: ${item.quantity_estimate}`);
            console.log(`     - Freshness: ${item.freshness_indicator}`);
            console.log(`     - Source: ${item.source_category}`);
          });
          
          if (validItems.length === 0) {
            console.warn(`⚠️ No valid ingredients detected from ${category} image`);
          }
          
          return validItems;
        } else {
          console.warn('⚠️ Response is not an array:', typeof detectedItems);
          console.warn('Response structure:', detectedItems);
          return [];
        }
      } catch (parseError) {
        console.error('❌ Failed to parse OpenAI response as JSON:', parseError);
        console.error('Raw response:', content);
        
        // Try to extract JSON from the response if it's wrapped in text
        const jsonMatch = content.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          try {
            const extractedItems = JSON.parse(jsonMatch[0]);
            if (Array.isArray(extractedItems)) {
              console.log('✅ Successfully extracted JSON from wrapped response');
              return extractedItems.map((item: any) => this.processDetectedItem(item, category));
            }
          } catch (extractError) {
            console.error('❌ Failed to parse extracted JSON:', extractError);
          }
        }
        
        return [];
      }
    } catch (error) {
      console.error('❌ Error in OpenAI vision detection:', error);
      if (error && typeof error === 'object' && 'response' in error && error.response && typeof error.response === 'object' && 'data' in error.response) {
        console.error('OpenAI API error details:', (error.response as any).data);
      }
      return [];
    }
  }

  private processDetectedItem(item: any, category: "fridge"|"pantry"|"freezer"): DetectedItem {
    // Normalize ingredient ID
    let ingredientId = item.ingredient_id || item.id || item.name;
    if (ingredientId && !ingredientId.startsWith('ING:')) {
      ingredientId = `ING:${ingredientId.toLowerCase().replace(/\s+/g, '_')}`;
    }

    // Set default values and validate
    return {
      ingredient_id: ingredientId || 'ING:unknown',
      confidence: Math.max(0.0, Math.min(1.0, item.confidence || 0.8)),
      source_category: category,
      display_name: item.display_name || item.name || ingredientId?.replace('ING:', '').replace(/_/g, ' '),
      quantity_estimate: item.quantity_estimate || item.quantity || 'unknown',
      freshness_indicator: this.validateFreshnessIndicator(item.freshness_indicator, category)
    };
  }

  private validateFreshnessIndicator(indicator: string, category: "fridge"|"pantry"|"freezer"): "fresh" | "frozen" | "canned" | "dried" | "unknown" {
    const validIndicators = ["fresh", "frozen", "canned", "dried", "unknown"];
    const normalized = indicator?.toLowerCase();
    
    if (validIndicators.includes(normalized)) {
      return normalized as any;
    }
    
    // Set sensible defaults based on category
    switch (category) {
      case "fridge": return "fresh";
      case "pantry": return "dried";
      case "freezer": return "frozen";
      default: return "unknown";
    }
  }

  private detectImageFormat(buffer: Buffer): string {
    // Simple format detection based on file headers
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47) {
      return 'png';
    }
    if (buffer[0] === 0xFF && buffer[1] === 0xD8) {
      return 'jpeg';
    }
    if (buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46) {
      return 'webp';
    }
    return 'jpeg'; // Default fallback
  }
}
