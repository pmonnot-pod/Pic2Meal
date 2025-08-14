import { z } from "zod";

export const Unit = z.string(); // Allow any string for units instead of strict enum
export const Method = z.enum(["stir_fry","sheet_pan","tacos_wraps","bowls","pasta","soups","salads","egg_based"]);
export const Allergen = z.enum(["dairy","gluten","nuts","peanut","shellfish","soy","egg","sesame"]);
export const DietFlag = z.enum(["vegetarian","vegan","pescatarian","halal_ok","kosher_ok"]);

export const Constraints = z.object({
  cook_time_cap_min: z.number().int().min(10).max(60),
  servings: z.number().int().min(1).max(8),
  diet: z.array(DietFlag),
  allergens_blocked: z.array(Allergen)
});

export const IngredientLine = z.object({
  ingredient_id: z.string(),
  amount: z.number().finite().nonnegative(),
  unit: Unit,
  source: z.enum(["inventory","staple","missing"])
});

export const Meal = z.object({
  meal_id: z.string(),
  title: z.string(),
  hero_image_archetype: z.string(),
  method: Method,
  prep_minutes: z.number().int().min(0), // Removed max since prep time could vary
  cook_minutes: z.number().int().min(0), // Removed max since cook time could vary
  total_minutes: z.number().int().min(1), // Total time shouldn't be artificially capped
  servings: z.number().int().min(1), // No max - could be meal prepping for large groups
  rationale: z.string().optional(),
  summary: z.string(), // Removed max length - let UI handle truncation
  ingredients: z.array(IngredientLine), // Removed max - complex recipes may need more ingredients
  steps: z.array(z.string()).min(3), // Min steps makes sense for validation, but max could limit detail
  allergens: z.array(Allergen),
  diet_flags: z.array(DietFlag),
  macros_est: z.object({
    kcal: z.number().int().min(0),
    protein_g: z.number().min(0), 
    carbs_g: z.number().min(0),
    fat_g: z.number().min(0),
  }),
  missing: z.array(IngredientLine.pick({ ingredient_id: true, amount: true, unit: true }))
});

export const Plan = z.object({
  plan_id: z.string(),
  week_start: z.string().optional(),
  servings: z.number().int().min(1), // No max - could be meal planning for large groups
  constraints: Constraints,
  inventory_used: z.array(z.string()),
  staples_assumed: z.array(z.string()),
  meals: z.array(Meal) // Removed minimum constraint - allow any number of meals
});

// Export the inferred types
export type TPlan = z.infer<typeof Plan>;
export type TMeal = z.infer<typeof Meal>;
export type TConstraints = z.infer<typeof Constraints>;
export type TIngredientLine = z.infer<typeof IngredientLine>;
export type TUnit = z.infer<typeof Unit>;
export type TMethod = z.infer<typeof Method>;
export type TAllergen = z.infer<typeof Allergen>;
export type TDietFlag = z.infer<typeof DietFlag>;


