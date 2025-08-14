import OpenAI from "openai";
import { LLM } from "@ftm/planner";

/**
 * OpenAI-based LLM provider for meal plan generation
 * Implements the LLM interface required by the enhanced planner
 */
export class OpenAIMealLLM implements LLM {
  private client: OpenAI;
  private model: string;

  constructor(apiKey: string, model: string = "gpt-4o-mini") {
    this.client = new OpenAI({ apiKey });
    this.model = model;
  }

  async generatePlanJSON(prompt: string): Promise<string> {
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          { role: "system", content: "You are a meal planning expert. Output only valid JSON (no prose)." },
          { role: "user", content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 4000,
        response_format: { type: "json_object" },
      });
      const content = response.choices[0]?.message?.content;
      if (!content) throw new Error("No content from OpenAI");
      return content;
    } catch {
      return this.generateFallbackMealPlan();
    }
  }

  private generateFallbackMealPlan(): string {
    const fallbackPlan = {
      plan_id: `fallback_${Date.now()}`,
      week_start: new Date().toISOString().split("T")[0],
      servings: 4,
      constraints: {
        cook_time_cap_min: 30,
        servings: 4,
        diet: ["vegetarian"],
        allergens_blocked: [],
      },
      inventory_used: [],
      staples_assumed: ["ING:olive_oil", "ING:salt", "ING:black_pepper"],
      meals: [
        {
          meal_id: "fallback_meal_1",
          title: "Simple Vegetable Stir Fry",
          hero_image_archetype: "stir_fry_vegetables",
          method: "stir_fry",
          prep_minutes: 10,
          cook_minutes: 15,
          total_minutes: 25,
          servings: 4,
          rationale: "Fallback meal using basic staples",
          summary: "Quick vegetable stir fry with olive oil and basic seasonings",
          ingredients: [
            { ingredient_id: "ING:olive_oil", amount: 2, unit: "tablespoons", source: "staple" },
            { ingredient_id: "ING:salt", amount: 1, unit: "teaspoon", source: "staple" },
            { ingredient_id: "ING:black_pepper", amount: 1, unit: "teaspoon", source: "staple" },
          ],
          steps: [
            "Heat oil in a large pan over medium heat",
            "Add chopped vegetables and stir-fry for 8-10 minutes",
            "Season with salt and pepper",
            "Serve hot",
          ],
          allergens: [],
          diet_flags: ["vegetarian", "vegan"],
          macros_est: { kcal: 150, protein_g: 5, carbs_g: 20, fat_g: 8 },
          missing: [],
        },
      ],
    };
    return JSON.stringify(fallbackPlan);
  }
}
