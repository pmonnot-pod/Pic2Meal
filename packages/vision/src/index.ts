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

export async function detectAll(files: { category: "fridge"|"pantry"|"freezer"; buffer: Buffer }[], vp: VisionProvider) {
  const out: DetectedItem[] = [];
  for (const f of files) out.push(...await vp.detectFromBuffer(f.buffer, f.category));
  const seen = new Set<string>();
  return out.filter(d => (seen.has(d.ingredient_id) ? false : (seen.add(d.ingredient_id), true)));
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
1. The ONLY output should be a valid JSON array following this exact schema:
[
  {
    "ingredient_id": "string",
    "confidence": number (0.0 to 1.0),
    "display_name": "string",
    "quantity_estimate": "string",
    "freshness_indicator": "fresh" | "frozen" | "canned" | "dried" | "unknown"
  }
]

2. JSON Compliance Rules:
   - Use double quotes for ALL keys and string values
   - NO trailing commas
   - NO comments, NO markdown, NO extra text
   - Validate your output before returning

3. Field Requirements:
   - ingredient_id: Use pattern "ING:[ingredient_name]" with descriptive, lowercase identifiers
   - confidence: 0.9+ for very clear items, 0.7-0.8 for somewhat clear, 0.5-0.6 for uncertain
   - display_name: Human-readable name (e.g., "Chicken Breast", "Fresh Broccoli")
   - quantity_estimate: Rough quantity if visible (e.g., "1 package", "2 cups", "500g")
   - freshness_indicator: One of: "fresh", "frozen", "canned", "dried", "unknown"

4. Decision Rules:
   - If unsure between two possible ingredients, choose the most likely and set confidence ≤ 0.75
   - If only part of an ingredient is visible, still include it if ≥ 50% of its features are recognizable
   - If the same ingredient appears in multiple places, combine them into one entry with aggregated quantity
   - For packaged foods, use the most descriptive name you can identify

5. Quality Guidelines:
   - Be thorough but accurate
   - Include ALL reasonably recognizable food items
   - Use specific ingredient IDs that distinguish similar items (e.g., "ING:bell_pepper_red" vs "ING:bell_pepper_green")

NO comments, NO markdown, NO extra text. Validate your output before returning.`;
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
                text: `Analyze this ${category} image and identify all visible food ingredients. Be thorough but accurate.`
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
        temperature: 0,
        response_format: { type: "json_object" }
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        console.warn('⚠️ No content received from OpenAI');
        return [];
      }

      // Parse the JSON response
      try {
        let detectedItems;
        
        // Handle both array and object responses
        if (content.trim().startsWith('[')) {
          detectedItems = JSON.parse(content);
        } else {
          const parsed = JSON.parse(content);
          // If response is wrapped in an object, look for items array
          detectedItems = parsed.items || parsed.detected || parsed.ingredients || parsed;
        }

        if (Array.isArray(detectedItems)) {
          const processedItems = detectedItems.map((item: any) => this.processDetectedItem(item, category));
          
          // Filter out invalid items and log results
          const validItems = processedItems.filter(item => item.ingredient_id && item.ingredient_id !== 'ING:unknown');
          
          console.log(`✅ Detected ${validItems.length} ingredients from ${category}`);
          validItems.forEach(item => {
            console.log(`  - ${item.display_name || item.ingredient_id} (${Math.round(item.confidence * 100)}%)`);
          });
          
          return validItems;
        } else {
          console.warn('⚠️ Response is not an array:', typeof detectedItems);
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
    } catch (error: any) {
      console.error('❌ Error in OpenAI vision detection:', error);
      if (error.response?.data) {
        console.error('OpenAI API error details:', error.response.data);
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


