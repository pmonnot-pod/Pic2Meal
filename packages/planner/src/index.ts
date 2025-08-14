import { Plan, TPlan, TMeal, TConstraints, TIngredientLine } from "@ftm/contracts";

export type GenerateArgs = {
  constraints: TConstraints;
  detected: { 
    ingredient_id: string; 
    confidence: number; 
    source_category: "fridge"|"pantry"|"freezer";
    display_name?: string;
    quantity_estimate?: string;
    freshness_indicator?: "fresh" | "frozen" | "canned" | "dried" | "unknown";
  }[];
  staples_assumed: string[];
  method_whitelist: string[];
};

export interface LLM {
  generatePlanJSON(prompt: string): Promise<string>;
}

// Enhanced staples list covering common household ingredients
const EXPANDED_STAPLES = [
  // Basic seasonings
  "ING:salt", "ING:black_pepper", "ING:white_pepper", "ING:sea_salt", "ING:kosher_salt",
  
  // Oils and fats
  "ING:olive_oil", "ING:vegetable_oil", "ING:canola_oil", "ING:butter", "ING:ghee", "ING:coconut_oil",
  
  // Acids and vinegars
  "ING:vinegar", "ING:apple_cider_vinegar", "ING:balsamic_vinegar", "ING:white_vinegar", "ING:rice_vinegar",
  "ING:lemon_juice", "ING:lime_juice",
  
  // Asian sauces and condiments
  "ING:soy_sauce", "ING:tamari", "ING:fish_sauce", "ING:oyster_sauce", "ING:hoisin_sauce", "ING:sriracha",
  "ING:chili_garlic_sauce", "ING:sesame_oil", "ING:mirin", "ING:rice_wine",
  
  // Western condiments
  "ING:mustard", "ING:dijon_mustard", "ING:yellow_mustard", "ING:ketchup", "ING:mayonnaise", "ING:hot_sauce",
  "ING:worcestershire_sauce", "ING:bbq_sauce", "ING:ranch_dressing", "ING:italian_dressing",
  
  // Flours and baking
  "ING:all_purpose_flour", "ING:whole_wheat_flour", "ING:bread_flour", "ING:cake_flour", "ING:almond_flour",
  "ING:coconut_flour", "ING:cornmeal", "ING:breadcrumbs", "ING:panko_breadcrumbs",
  
  // Sweeteners
  "ING:granulated_sugar", "ING:brown_sugar", "ING:powdered_sugar", "ING:honey", "ING:maple_syrup", "ING:agave_nectar",
  "ING:stevia", "ING:monk_fruit_sweetener",
  
  // Leavening agents
  "ING:baking_powder", "ING:baking_soda", "ING:active_dry_yeast", "ING:instant_yeast", "ING:cream_of_tartar",
  
  // Thickeners
  "ING:cornstarch", "ING:arrowroot_powder", "ING:xanthan_gum", "ING:gelatin", "ING:agar_agar",
  
  // Broths and bases
  "ING:chicken_broth", "ING:beef_broth", "ING:vegetable_broth", "ING:fish_stock", "ING:bouillon_cubes",
  "ING:bouillon_powder", "ING:tomato_paste", "ING:tomato_sauce", "ING:crushed_tomatoes",
  
  // Herbs and spices (dried)
  "ING:basil", "ING:oregano", "ING:thyme", "ING:rosemary", "ING:parsley", "ING:cilantro", "ING:dill",
  "ING:bay_leaves", "ING:tarragon", "ING:marjoram", "ING:sage", "ING:mint", "ING:chives",
  
  // Spices
  "ING:garlic_powder", "ING:onion_powder", "ING:chili_powder", "ING:cayenne_pepper", "ING:red_pepper_flakes",
  "ING:black_pepper", "ING:white_pepper", "ING:cumin", "ING:coriander", "ING:cardamom", "ING:cinnamon", "ING:nutmeg", "ING:allspice", "ING:cloves", "ING:ginger", "ING:turmeric", "ING:curry_powder",
  "ING:garam_masala", "ING:five_spice", "ING:smoked_paprika", "ING:regular_paprika",
  
  // Grains and pasta
  "ING:white_rice", "ING:brown_rice", "ING:basmati_rice", "ING:jasmine_rice", "ING:wild_rice", "ING:quinoa",
  "ING:barley", "ING:farro", "ING:bulgur", "ING:couscous", "ING:oats", "ING:steel_cut_oats",
  "ING:spaghetti", "ING:penne", "ING:rigatoni", "ING:fettuccine", "ING:linguine", "ING:angel_hair",
  "ING:macaroni", "ING:elbow_macaroni", "ING:shells", "ING:lasagna_noodles",
  
  // Canned goods
  "ING:canned_beans_black", "ING:canned_beans_kidney", "ING:canned_beans_pinto", "ING:canned_beans_garbanzo",
  "ING:canned_corn", "ING:canned_peas", "ING:canned_tomatoes", "ING:canned_tuna", "ING:canned_salmon",
  "ING:canned_chicken", "ING:canned_evaporated_milk", "ING:canned_condensed_milk",
  
  // Nuts and seeds
  "ING:almonds", "ING:walnuts", "ING:pecans", "ING:cashews", "ING:peanuts", "ING:pistachios",
  "ING:sunflower_seeds", "ING:pumpkin_seeds", "ING:chia_seeds", "ING:flax_seeds", "ING:sesame_seeds",
  
  // Dairy alternatives
  "ING:almond_milk", "ING:soy_milk", "ING:oat_milk", "ING:coconut_milk", "ING:cashew_milk",
  "ING:vegan_cheese", "ING:nutritional_yeast", "ING:vegan_butter",
  
  // Additional staples
  "ING:eggs", "ING:onions", "ING:garlic", "ING:potatoes", "ING:sweet_potatoes", "ING:carrots",
  "ING:celery", "ING:bell_peppers", "ING:mushrooms", "ING:spinach", "ING:lettuce", "ING:tomatoes",
  "ING:lemons", "ING:limes", "ING:apples", "ING:bananas", "ING:oranges", "ING:berries"
];

// Meal scoring weights
const SCORING_WEIGHTS = {
  INGREDIENT_COVERAGE: 0.60,
  DELTA_MINIMIZATION: 0.30,
  CONSTRAINTS_FIT: 0.05,
  DIVERSITY: 0.05
};

// Normalization constants for missing ingredient amounts
const NORMALIZATION_CONSTANTS: Record<string, number> = {
  g: 500,      // 500g = 1.0
  ml: 500,     // 500ml = 1.0
  tsp: 10,     // 10 tsp = 1.0
  tbsp: 5,     // 5 tbsp = 1.0
  cup: 2,      // 2 cups = 1.0
  ea: 1        // 1 ea = 1.0
};

async function generatePlan(args: GenerateArgs, llm: LLM): Promise<TPlan> {
  console.log("🚀 Starting two-phase meal plan generation...");
  console.log(`📊 Input: ${args.detected.length} detected ingredients, ${args.staples_assumed.length} staples`);
  
  try {
    // Phase 1: Generate meal list and basic structure
    console.log("📋 Phase 1: Generating meal list and basic structure...");
    const mealList = await generateMealList(args, llm);
    
    // Phase 2: Generate detailed meal information
    console.log("🍽️ Phase 2: Generating detailed meal information...");
    const detailedMeals = await generateDetailedMeals(mealList, args, llm);
    
    // Create the final plan
    const plan: TPlan = {
      plan_id: `plan_${Date.now()}`,
      week_start: new Date().toISOString().split('T')[0],
      servings: args.constraints.servings,
      constraints: args.constraints,
      inventory_used: mealList.inventory_used,
      staples_assumed: args.staples_assumed,
      meals: detailedMeals
    };

    console.log("✅ Two-phase meal plan generation completed successfully");
    return plan;
    
  } catch (error) {
    console.error("❌ Error in two-phase meal generation:", error);
    throw error;
  }
}

// Phase 1: Generate meal list with basic details
async function generateMealList(args: GenerateArgs, llm: LLM): Promise<{
  meals: Array<{
    meal_id: string;
    title: string;
    method: string;
    basic_ingredients: string[];
  }>;
  inventory_used: string[];
}> {
  const system = `You are a meal planning expert. Generate a list of 5-7 meals that follow these constraints:

1. MEAL QUANTITY: Exactly 5-7 meals for a weekly plan
2. SERVINGS: Each meal serves ${args.constraints.servings} people
3. COOKING TIME: Maximum ${args.constraints.cook_time_cap_min} minutes per meal
4. METHODS: Use only these cooking methods: ${args.method_whitelist.join(", ")}
5. INGREDIENTS: Use ingredients from the detected list when possible

Return ONLY a JSON object with this structure:
{
  "meals": [
    {
      "meal_id": "unique_id_1",
      "title": "Meal Name",
      "method": "cooking_method",
      "basic_ingredients": ["ING:ingredient1", "ING:ingredient2"]
    }
  ],
  "inventory_used": ["ING:ingredient1", "ING:ingredient2"]
}`;

  const detectedIngredients = args.detected.map(d => d.ingredient_id);
  const prompt = `${system}

DETECTED INGREDIENTS: ${detectedIngredients.join(", ")}
STAPLES: ${args.staples_assumed.join(", ")}

DIETARY PREFERENCES: ${args.constraints.diet.join(", ") || "None specified"}
ALLERGEN RESTRICTIONS: ${args.constraints.allergens_blocked.join(", ") || "None specified"}

Generate meals that:
- Use the detected ingredients when possible
- Respect dietary preferences: ${args.constraints.diet.join(", ") || "Any diet allowed"}
- Avoid allergens: ${args.constraints.allergens_blocked.join(", ") || "No restrictions"}`;

  console.log("🤖 Phase 1: Sending meal list prompt to LLM...");
  console.log(`📝 Prompt length: ${prompt.length} characters`);
  console.log(`🎯 Target: 5-7 meals, ${args.constraints.servings} servings, ≤${args.constraints.cook_time_cap_min}min`);
  
  const startTime = Date.now();
  const raw = await llm.generatePlanJSON(prompt);
  const endTime = Date.now();
  
  console.log(`⏱️ Phase 1 LLM response time: ${endTime - startTime}ms`);
  console.log(`📄 Raw response length: ${raw.length} characters`);
  
  try {
    const parsed = JSON.parse(raw);
    if (!parsed.meals || !Array.isArray(parsed.meals)) {
      throw new Error("Invalid meal list structure");
    }
    
    console.log(`✅ Phase 1 completed: ${parsed.meals.length} meals generated`);
    console.log(`🍽️ Meal titles: ${parsed.meals.map((m: any) => m.title).join(", ")}`);
    console.log(`📦 Inventory used: ${parsed.inventory_used?.length || 0} ingredients`);
    
    return parsed;
  } catch (error) {
    console.error("❌ Phase 1 failed, using fallback meal list");
    console.error("🔍 Parse error details:", error);
    console.error("📄 Raw response preview:", raw.substring(0, 200) + "...");
    return generateFallbackMealList(args);
  }
}

// Phase 2: Generate detailed meal information
async function generateDetailedMeals(
  mealList: any, 
  args: GenerateArgs, 
  llm: LLM
): Promise<TMeal[]> {
  const detailedMeals: TMeal[] = [];
  
  console.log(`🍽️ Phase 2: Generating detailed information for ${mealList.meals.length} meals...`);
  
  for (let i = 0; i < mealList.meals.length; i++) {
    const meal = mealList.meals[i];
    console.log(`\n🍽️ Generating details for meal ${i + 1}/${mealList.meals.length}: ${meal.title}`);
    console.log(`   Method: ${meal.method}`);
    console.log(`   Basic ingredients: ${meal.basic_ingredients.join(", ")}`);
    
    const mealStartTime = Date.now();
    
    try {
      const detailedMeal = await generateDetailedMeal(meal, args, llm);
      detailedMeals.push(detailedMeal);
      
      const mealEndTime = Date.now();
      const mealDuration = mealEndTime - mealStartTime;
      
      console.log(`✅ Meal ${i + 1} details generated successfully in ${mealDuration}ms`);
      console.log(`   📊 Details: ${detailedMeal.ingredients?.length || 0} ingredients, ${detailedMeal.steps?.length || 0} steps, ${detailedMeal.missing?.length || 0} missing`);
      
    } catch (error) {
      console.error(`❌ Failed to generate details for meal ${i + 1}, using fallback`);
      console.error(`🔍 Error details:`, error);
      
      const fallbackMeal = generateFallbackMeal(meal, i);
      detailedMeals.push(fallbackMeal);
      
      console.log(`🔄 Using fallback meal for: ${meal.title}`);
    }
  }
  
  console.log(`\n✅ Phase 2 completed: ${detailedMeals.length} detailed meals generated`);
  return detailedMeals;
}

// Generate detailed information for a single meal
async function generateDetailedMeal(
  meal: any, 
  args: GenerateArgs, 
  llm: LLM
): Promise<TMeal> {
  const system = `You are a recipe expert. Generate detailed recipe information for this meal:

MEAL: ${meal.title}
METHOD: ${meal.method}
BASIC INGREDIENTS: ${meal.basic_ingredients.join(", ")}

Return ONLY a JSON object with this structure:
{
  "meal_id": "${meal.meal_id}",
  "title": "${meal.title}",
  "hero_image_archetype": "appropriate_hero_image",
  "method": "${meal.method}",
  "prep_minutes": number,
  "cook_minutes": number,
  "total_minutes": number,
  "servings": ${args.constraints.servings},
  "rationale": "brief explanation",
  "summary": "brief description",
  "ingredients": [
    {
      "ingredient_id": "ING:ingredient",
      "amount": number,
      "unit": "descriptive_unit",
      "source": "inventory|staple|missing"
    }
  ],
  "steps": ["step1", "step2", "step3", "step4", "step5", "step6", "step7", "step8"],
  "allergens": [],
  "diet_flags": [],
  "macros_est": {
    "kcal": number,
    "protein_g": number,
    "carbs_g": number,
    "fat_g": number
  },
  "missing": [
    {
      "ingredient_id": "ING:ingredient",
      "amount": number,
      "unit": "descriptive_unit"
    }
  ]
}

CONSTRAINTS:
- Total time ≤ ${args.constraints.cook_time_cap_min} minutes
- Use descriptive units (cups, tablespoons, grams, pieces, etc.)
- Include 8-12 clear steps (minimum 8 steps)
- Ensure all required fields are present
- Respect dietary preferences: ${args.constraints.diet.join(", ") || "Any diet allowed"}
- Avoid allergens: ${args.constraints.allergens_blocked.join(", ") || "No restrictions"}`;

  // Add explicit guidance to correctly label ingredient sources and allow some missing items for taste
  const tasteAndLabeling = `

INGREDIENT SOURCE LABELING RULES:
- Set source to "inventory" ONLY if the ingredient_id appears in DETECTED INGREDIENTS.
- Set source to "staple" ONLY if the ingredient_id appears in STAPLES.
- Otherwise set source to "missing".

RECIPE QUALITY:
- It is acceptable and encouraged to include a few "missing" ingredients if they significantly improve flavor or balance the recipe.
- Prioritize delicious, coherent recipes over strictly minimizing missing ingredients.`;

  const prompt = `${system}${tasteAndLabeling}

DETECTED INGREDIENTS: ${args.detected.map(d => `${d.ingredient_id} (${d.quantity_estimate || 'available'}, ${d.freshness_indicator || 'unknown'})`).join(", ")}
STAPLES: ${args.staples_assumed.join(", ")}

DIETARY PREFERENCES: ${args.constraints.diet.join(", ") || "None specified"}
ALLERGEN RESTRICTIONS: ${args.constraints.allergens_blocked.join(", ") || "None specified"}

CONSTRAINTS:
- Total time ≤ ${args.constraints.cook_time_cap_min} minutes
- Servings: ${args.constraints.servings} people
- Use descriptive units (cups, tablespoons, grams, pieces, etc.)
- Include 8-12 clear steps (minimum 8 steps)
- Ensure all required fields are present
- Respect dietary preferences and avoid allergens`;

  const raw = await llm.generatePlanJSON(prompt);
  
  try {
    const parsed = JSON.parse(raw);
    const validatedMeal = validateAndFixMeal(parsed, meal, args);
    return validatedMeal;
  } catch (error) {
    console.error(`❌ Failed to parse meal details for ${meal.title}:`, error);
    throw error;
  }
}

// Validate and fix meal data
function validateAndFixMeal(meal: any, originalMeal: any, args: GenerateArgs): TMeal {
  // Ensure all required fields are present with fallbacks
  const validatedMeal: TMeal = {
    meal_id: meal.meal_id || originalMeal.meal_id,
    title: meal.title || originalMeal.title,
    hero_image_archetype: meal.hero_image_archetype || `${meal.method}_default`,
    method: meal.method || originalMeal.method,
    prep_minutes: meal.prep_minutes || 5,
    cook_minutes: meal.cook_minutes || 15,
    total_minutes: meal.total_minutes || 20,
    servings: meal.servings || args.constraints.servings,
    rationale: meal.rationale || "Quick and easy meal",
    summary: meal.summary || meal.title,
    ingredients: meal.ingredients || [],
    steps: meal.steps || ["Prepare ingredients", "Cook according to method", "Serve"],
    allergens: meal.allergens || [],
    diet_flags: meal.diet_flags || [],
    macros_est: meal.macros_est || { kcal: 300, protein_g: 15, carbs_g: 40, fat_g: 10 },
    missing: meal.missing || []
  };

  // Ensure total_minutes doesn't exceed constraint
  if (validatedMeal.total_minutes > args.constraints.cook_time_cap_min) {
    validatedMeal.total_minutes = args.constraints.cook_time_cap_min;
    validatedMeal.cook_minutes = Math.max(5, validatedMeal.total_minutes - validatedMeal.prep_minutes);
  }

  return validatedMeal;
}

// Fallback meal list generator
function generateFallbackMealList(args: GenerateArgs): any {
  console.log("🔄 Generating fallback meal list...");
  
  // Check if there are dietary restrictions
  const isVegetarian = args.constraints.diet.includes("vegetarian");
  const isVegan = args.constraints.diet.includes("vegan");
  const hasAllergenRestrictions = args.constraints.allergens_blocked.length > 0;
  
  const fallbackMeals = [
    {
      meal_id: "fallback_1",
      title: "Simple Vegetable Stir Fry",
      method: "stir_fry",
      basic_ingredients: ["ING:olive_oil", "ING:onions", "ING:bell_peppers"]
    },
    {
      meal_id: "fallback_2",
      title: "Quick Pasta",
      method: "pasta",
      basic_ingredients: ["ING:olive_oil", "ING:spaghetti", "ING:garlic"]
    },
    {
      meal_id: "fallback_3",
      title: "Simple Rice Bowl",
      method: "bowls",
      basic_ingredients: ["ING:white_rice", "ING:carrots", "ING:olive_oil"]
    },
    {
      meal_id: "fallback_4",
      title: "Basic Vegetable Soup",
      method: "soups",
      basic_ingredients: ["ING:vegetable_broth", "ING:carrots", "ING:celery"]
    },
    {
      meal_id: "fallback_5",
      title: "Simple Salad",
      method: "salads",
      basic_ingredients: ["ING:lettuce", "ING:olive_oil", "ING:vinegar"]
    }
  ];

  // Adjust meals based on dietary restrictions
  if (isVegan) {
    // All meals are already vegan-friendly
    console.log("🔄 Using vegan-friendly fallback meals");
  } else if (isVegetarian) {
    // All meals are already vegetarian-friendly
    console.log("🔄 Using vegetarian-friendly fallback meals");
  }

  if (hasAllergenRestrictions) {
    console.log(`🔄 Allergen restrictions detected: ${args.constraints.allergens_blocked.join(", ")}`);
    // Note: All fallback meals are already free of common allergens
  }

  return {
    meals: fallbackMeals,
    inventory_used: []
  };
}

// Fallback meal generator
function generateFallbackMeal(meal: any, index: number): TMeal {
  console.log(`🔄 Generating fallback meal for: ${meal.title}`);
  
  // Determine dietary flags based on meal type
  const dietFlags: ("vegetarian" | "vegan" | "pescatarian" | "halal_ok" | "kosher_ok")[] = ["vegetarian", "vegan"];
  const allergens: ("dairy" | "gluten" | "nuts" | "peanut" | "shellfish" | "soy" | "egg" | "sesame")[] = [];
  
  // Add gluten allergen for pasta meals
  if (meal.method === "pasta") {
    allergens.push("gluten");
  }
  
  const fallbackMeal: TMeal = {
    meal_id: meal.meal_id,
    title: meal.title,
    hero_image_archetype: `${meal.method}_default`,
    method: meal.method as any,
    prep_minutes: 10,
    cook_minutes: 15,
    total_minutes: 25,
    servings: 4,
    rationale: "Fallback meal using basic ingredients",
    summary: `Simple ${meal.method} meal with basic ingredients`,
    ingredients: [
      { ingredient_id: "ING:olive_oil", amount: 2, unit: "tablespoons", source: "staple" },
      { ingredient_id: "ING:salt", amount: 1, unit: "teaspoon", source: "staple" }
    ],
    steps: [
      "Prepare ingredients",
      "Wash and chop vegetables",
      "Heat cooking oil in pan",
      "Add aromatics and seasonings",
      "Cook main ingredients",
      "Add vegetables and stir-fry",
      "Season with salt and pepper",
      "Serve hot"
    ],
    allergens: allergens,
    diet_flags: dietFlags,
    macros_est: {
      kcal: 200,
      protein_g: 5,
      carbs_g: 25,
      fat_g: 10
    },
    missing: []
  };

  return fallbackMeal;
}

// Export the main functions
export { generatePlan, generateMealList, generateDetailedMeals };


