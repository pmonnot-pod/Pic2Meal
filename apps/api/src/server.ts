// Fastify API server: stubs for detect and auth, planner integration with a demo LLM,
// and in-memory storage to drive the web app without DB wiring yet.
import Fastify from "fastify";
import jwt from "@fastify/jwt";
import { PrismaClient } from "@prisma/client";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import dotenv from "dotenv";

// Load environment variables from .env file
dotenv.config();

const app = Fastify({ logger: true });
// Explicit CORS to avoid any preflight hiccups in dev
app.register(cors, { 
  origin: true, 
  methods: ["GET","POST","PATCH","DELETE","OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}); // allow Next.js dev origin
app.register(multipart, { 
  limits: { 
    fileSize: 10 * 1024 * 1024,
    files: 3 // Allow up to 3 files
  },
  attachFieldsToBody: true,
  addToBody: true
}); 
app.register(jwt, { secret: process.env.JWT_SECRET || "dev_secret" }); // auth stub for now

const prisma = new PrismaClient();
const memory: { latest?: any; mealsById: Record<string, any>; completedByMealId: Record<string, boolean> } = { mealsById: {}, completedByMealId: {} }; // ephemeral storage
const extraProjects: any[] = []; // additional project summaries (duplicates)
const archivedProjects: any[] = []; // archived project summaries

// User profile storage (in-memory for now, will move to DB later)
const userProfiles: Record<string, any> = {
  "user-id": { // Default user profile
    cook_time_cap_min: 30,
    servings: 4,
    diet: [],
    allergens_blocked: [],
    email: "stub@example.com"
  }
};

// Seed a demo plan in memory so UI can be reviewed without calling /v1/projects
function seedDemo() {
  console.log("🌱 Seeding demo data...");
  
  const demoMeals = [
    { id: "m_1", title: "Sheet-Pan Chicken & Broccoli", hero: "sheet_pan_chicken_v1", method: "sheet_pan" },
    { id: "m_2", title: "Veggie Stir-Fry", hero: "stir_fry_veg_v1", method: "stir_fry" },
    { id: "m_3", title: "Quick Pasta Rosso", hero: "pasta_red_sauce_v1", method: "pasta" },
    { id: "m_4", title: "Chicken Tacos", hero: "tacos_chicken_v1", method: "tacos_wraps" },
    { id: "m_5", title: "Egg Fried Rice", hero: "egg_fried_rice_v1", method: "stir_fry" },
  ];
  
  const summary = {
    project: { 
      id: "prj_demo", 
      title: "Week of 2025-08-11", 
      week_start: "2025-08-11", 
      meals_count: demoMeals.length, 
      created_at: new Date().toISOString(), 
      constraints: { cook_time_cap_min: 30, servings: 4, diet: [], allergens_blocked: [] }, 
      rationale: "Uses on-hand staples; ≤30m dinners; kid-friendly." 
    },
    meals: demoMeals.map((m, idx) => ({ 
      id: m.id, 
      seq: idx+1, 
      title: m.title, 
      hero_image_archetype: m.hero, 
      total_minutes: 28, 
      servings: 4, 
      kcal: 520, 
      protein_g: 35,
      summary: "Quick and easy dinner using available ingredients",
      completed: false // Add completion status
    }))
  };
  
  // Set the demo data in memory
  memory.latest = summary;
  
  // Also populate individual meal details
  for (const m of demoMeals) {
    memory.mealsById[m.id] = {
      meal_id: m.id,
      title: m.title,
      hero_image_archetype: m.hero,
      method: m.method,
      prep_minutes: 8,
      cook_minutes: 20,
      total_minutes: 28,
      servings: 4,
      completed: false, // Add completion status
      rationale: "Uses staples; ≤30m.",
      summary: "Quick and easy sheet pan dinner with protein and vegetables",
      ingredients: [
        { ingredient_id: "ING:olive_oil", amount: 2, unit: "tbsp", source: "staple" },
        { ingredient_id: "ING:salt", amount: 1, unit: "tsp", source: "staple" }
      ],
      steps: ["Heat pan/oven","Cook components","Serve"],
      allergens: [],
      diet_flags: [],
      macros_est: { kcal: 520, protein_g: 35, carbs_g: 40, fat_g: 22 },
      missing: []
    };
    memory.completedByMealId[m.id] = false;
  }
  
  console.log("✅ Demo data seeded successfully:", {
    projectId: memory.latest?.project?.id,
    mealsCount: memory.latest?.meals?.length,
    totalMealsInMemory: Object.keys(memory.mealsById).length
  });
}

// Call seedDemo immediately when the module loads
seedDemo();

// Health check for readiness/liveness probes
app.get("/v1/health", async () => ({ ok: true }));

// Simple test endpoint for debugging
app.post("/v1/test", async (req, reply) => {
  console.log('🧪 Test endpoint called');
  console.log('🔍 Request headers:', req.headers);
  console.log('🔍 Request method:', req.method);
  console.log('🔍 Request url:', req.url);
  return reply.send({ message: "Test endpoint working", timestamp: new Date().toISOString() });
});

// Test meal generation endpoint for debugging
app.post("/v1/test/meal-generation", async (req, reply) => {
  console.log('🧪 Test meal generation endpoint called');
  
  try {
    // Test with minimal data
    const testData = {
      constraints: {
        cook_time_cap_min: 30,
        servings: 4,
        diet: [],
        allergens_blocked: []
      },
      detected: [
        {
          ingredient_id: "ING:chicken",
          confidence: 0.9,
          source_category: "fridge" as const,
          display_name: "Chicken",
          quantity_estimate: "500g",
          freshness_indicator: "fresh" as const
        }
      ],
      staples_assumed: ["ING:olive_oil", "ING:salt", "ING:black_pepper"],
      method_whitelist: ["stir_fry", "sheet_pan"]
    };

    console.log('🧪 Test data:', testData);

    // Import and test the planner
    const { generatePlan } = await import("@ftm/planner");
    const { OpenAIMealLLM } = await import("./meal-llm");

    const llm = new OpenAIMealLLM(process.env.OPENAI_API_KEY || "dummy-key");
    
    console.log('🧪 Testing meal generation...');
    console.log('🧪 Using LLM provider:', llm.constructor.name);
    
    const startTime = Date.now();
    const plan = await generatePlan(testData, llm);
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    console.log('✅ Test meal generation successful');
    console.log('🧪 Test results:', {
      planId: plan.plan_id,
      mealsCount: plan.meals.length,
      totalTime: plan.meals.reduce((sum: number, meal: any) => sum + meal.total_minutes, 0),
      generationDuration: `${duration}ms`
    });
    
    return reply.send({
      message: "Test meal generation successful",
      plan: plan,
      timestamp: new Date().toISOString(),
      generation_time_ms: duration
    });

  } catch (error) {
    console.error('❌ Test meal generation failed:', error);
    return reply.code(500).send({
      error: {
        code: "TEST_FAILED",
        message: "Test meal generation failed",
        details: error instanceof Error ? error.message : "Unknown error"
      }
    });
  }
});

// Minimal auth stub (no password check). Replace with real flow later.
app.post("/v1/auth/login", async (req, reply) => {
  // Ensure default user exists
  await prisma.user.upsert({
    where: { email: "stub@example.com" },
    update: {},
    create: { email: "stub@example.com" }
  });
  const user = await prisma.user.findUnique({ where: { email: "stub@example.com" } });
  const token = app.jwt.sign({ sub: user?.id || "user-id" }, { expiresIn: "15m" });
  return reply.send({ tokens: { access: token, refresh: "stub" }, user: { id: user?.id || "user-id", email: "stub@example.com" }});
});

// Individual file upload endpoints for each category
app.post("/v1/capture/fridge", async (req, reply) => {
  return await processSingleImage(req, reply, "fridge");
});

app.post("/v1/capture/pantry", async (req, reply) => {
  return await processSingleImage(req, reply, "pantry");
});

app.post("/v1/capture/freezer", async (req, reply) => {
  return await processSingleImage(req, reply, "freezer");
});

// Combined endpoint that processes all uploaded images
app.post("/v1/capture/detect", async (req, reply) => {
  try {
    console.log('📸 Starting combined image detection...');
    
    // Get files from the request body (multipart plugin makes them available here)
    const files = req.body;
    console.log('📁 Request body keys:', Object.keys(files || {}));
    
    if (!files || Object.keys(files).length === 0) {
      return reply.code(400).send({ 
        error: { code: "BAD_REQUEST", message: "No image files provided" } 
      });
    }

    // Process each file individually
    const allDetectedItems = [];
    const processedCategories = [];

    for (const [fieldName, fileData] of Object.entries(files)) {
      const category = fieldName as "fridge" | "pantry" | "freezer";
      
      if (!["fridge", "pantry", "freezer"].includes(category)) {
        console.warn(`⚠️ Skipping invalid category: ${category}`);
        continue;
      }
      
      if (!fileData || !Array.isArray(fileData) || fileData.length === 0) {
        console.warn(`⚠️ No file data for ${category}`);
        continue;
      }
      
      const file = fileData[0]; // Take the first file if multiple
      console.log(`🔍 Processing ${category} file: ${file.filename} (${Math.round(file.data.length / 1024)}KB)`);
      
      const buffer = file.data; // The data is already available as a Buffer
      
      // Initialize OpenAI Vision provider
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        console.error('❌ OPENAI_API_KEY environment variable not set');
        return reply.code(500).send({ 
          error: { 
            code: "INTERNAL_ERROR", 
            message: "OpenAI API key not configured. Please set OPENAI_API_KEY environment variable.",
            details: "Copy env.template to .env and add your OpenAI API key"
          } 
        });
      }

      const { OpenAIVisionProvider } = await import("./vision");
      const visionProvider = new OpenAIVisionProvider(apiKey);
      
      console.log(`🔍 Sending ${category} image to OpenAI Vision API (${Math.round(buffer.length / 1024)}KB)`);
      
      // Detect ingredients from the image
      const detectedItems = await visionProvider.detectFromBuffer(buffer, category);
      
      console.log(`📊 OpenAI Vision API returned ${detectedItems.length} items for ${category}`);
      
      // Filter by confidence threshold and sort by confidence
      const confThreshold = 0.50;
      const filteredItems = detectedItems
        .filter((item: any) => item.confidence >= confThreshold)
        .sort((a: any, b: any) => b.confidence - a.confidence);
      
      console.log(`🔍 After confidence filtering (${confThreshold}): ${filteredItems.length} items remain for ${category}`);
      
      // Add detected items to the collection
      allDetectedItems.push(...filteredItems);
      processedCategories.push(category);
    }

    if (allDetectedItems.length === 0) {
      console.warn('⚠️ No ingredients detected from user-captured images');
      return reply.send({
        detected: [],
        grouped_by_freshness: { fresh: [], frozen: [], canned: [], dried: [], unknown: [] },
        summary: {
          total_items: 0,
          average_confidence: 0,
          confidence_threshold: 0.50,
          categories_processed: processedCategories,
          message: "No ingredients detected from your photos. Try taking clearer photos or including more food items."
        },
              staples_assumed: [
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
        "ING:cumin", "ING:coriander", "ING:cardamom", "ING:cinnamon", "ING:nutmeg", "ING:allspice", "ING:cloves", 
        "ING:ginger", "ING:turmeric", "ING:curry_powder", "ING:garam_masala", "ING:five_spice", 
        "ING:smoked_paprika", "ING:regular_paprika",
        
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
      ],
        conf_threshold: 0.50
      });
    }

    // Group all detected items by freshness
    const groupedItems = {
      fresh: allDetectedItems.filter((item: any) => item.freshness_indicator === 'fresh'),
      frozen: allDetectedItems.filter((item: any) => item.freshness_indicator === 'frozen'),
      canned: allDetectedItems.filter((item: any) => item.freshness_indicator === 'canned'),
      dried: allDetectedItems.filter((item: any) => item.freshness_indicator === 'dried'),
      unknown: allDetectedItems.filter((item: any) => item.freshness_indicator === 'unknown')
    };
    
    // Calculate summary statistics
    const totalItems = allDetectedItems.length;
    const avgConfidence = totalItems > 0 
      ? allDetectedItems.reduce((sum: number, item: any) => sum + item.confidence, 0) / totalItems 
      : 0;
    
    const response = {
      detected: allDetectedItems,
      grouped_by_freshness: groupedItems,
      summary: {
        total_items: totalItems,
        average_confidence: Math.round(avgConfidence * 100) / 100,
        confidence_threshold: 0.50,
        categories_processed: processedCategories,
        message: `Successfully detected ${totalItems} ingredients from ${processedCategories.length} user-captured photos`
      },
      staples_assumed: [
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
        "ING:cumin", "ING:coriander", "ING:cardamom", "ING:cinnamon", "ING:nutmeg", "ING:allspice", "ING:cloves", 
        "ING:ginger", "ING:turmeric", "ING:curry_powder", "ING:garam_masala", "ING:five_spice", 
        "ING:smoked_paprika", "ING:regular_paprika",
        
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
      ],
      conf_threshold: 0.50
    };
    
    console.log(`📤 Sending response to client: ${totalItems} detected items from ${processedCategories.length} user-captured photos, ${Math.round(avgConfidence * 100)}% avg confidence`);
    console.log(`🎯 Categories processed: ${processedCategories.join(', ')}`);
    
    return reply.send(response);
  } catch (error) {
    console.error('❌ Error in detect endpoint:', error);
    return reply.code(500).send({ 
      error: { 
        code: "INTERNAL_ERROR", 
        message: "Failed to process user-captured images",
        details: error instanceof Error ? error.message : "Unknown error occurred"
      } 
    });
  }
});

// Helper function to process a single image
async function processSingleImage(req: any, reply: any, category: "fridge" | "pantry" | "freezer") {
  try {
    console.log(`📸 Processing single ${category} image...`);
    
    // Get the file from the request body (multipart plugin makes it available here)
    const files = req.body;
    console.log(`📁 Request body keys for ${category}:`, Object.keys(files || {}));
    
    if (!files || !files[category] || !Array.isArray(files[category]) || files[category].length === 0) {
      return reply.code(400).send({ 
        error: { code: "BAD_REQUEST", message: `No ${category} image provided` } 
      });
    }

    const file = files[category][0]; // Take the first file if multiple
    console.log(`🔍 Processing ${category} file: ${file.filename} (${Math.round(file.data.length / 1024)}KB)`);
    
    const buffer = file.data; // The data is already available as a Buffer
    
    // Initialize OpenAI Vision provider
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      console.error('❌ OPENAI_API_KEY environment variable not set');
      return reply.code(500).send({ 
        error: { 
          code: "INTERNAL_ERROR", 
          message: "OpenAI API key not configured. Please set OPENAI_API_KEY environment variable.",
          details: "Copy env.template to .env and add your OpenAI API key"
        } 
      });
    }

    const { OpenAIVisionProvider } = await import("./vision");
    const visionProvider = new OpenAIVisionProvider(apiKey);
    
    console.log(`🔍 Sending ${category} image to OpenAI Vision API (${Math.round(buffer.length / 1024)}KB)`);
    
    // Detect ingredients from the image
    const detectedItems = await visionProvider.detectFromBuffer(buffer, category);
    
    console.log(`📊 OpenAI Vision API returned ${detectedItems.length} items for ${category}`);
    
    // Filter by confidence threshold and sort by confidence
    const confThreshold = 0.50;
    const filteredItems = detectedItems
      .filter((item: any) => item.confidence >= confThreshold)
      .sort((a: any, b: any) => b.confidence - a.confidence);
    
    console.log(`🔍 After confidence filtering (${confThreshold}): ${filteredItems.length} items remain for ${category}`);
    
    // Group items by freshness
    const groupedItems = {
      fresh: filteredItems.filter((item: any) => item.freshness_indicator === 'fresh'),
      frozen: filteredItems.filter((item: any) => item.freshness_indicator === 'frozen'),
      canned: filteredItems.filter((item: any) => item.freshness_indicator === 'canned'),
      dried: filteredItems.filter((item: any) => item.freshness_indicator === 'dried'),
      unknown: filteredItems.filter((item: any) => item.freshness_indicator === 'unknown')
    };
    
    const response = {
      detected: filteredItems,
      grouped_by_freshness: groupedItems,
      summary: {
        total_items: filteredItems.length,
        average_confidence: filteredItems.length > 0 
          ? Math.round(filteredItems.reduce((sum: number, item: any) => sum + item.confidence, 0) / filteredItems.length * 100) / 100
          : 0,
        confidence_threshold: 0.50,
        categories_processed: [category],
        message: `Successfully detected ${filteredItems.length} ingredients from ${category} photo`
      },
      staples_assumed: [
        "ING:salt","ING:black_pepper","ING:olive_oil","ING:vinegar","ING:soy_sauce_or_tamari",
        "ING:flour_or_gf_alt","ING:sugar","ING:baking_powder","ING:baking_soda","ING:cornstarch",
        "ING:mustard","ING:bouillon","ING:garlic_powder","ING:oregano","ING:cumin","ING:paprika","ING:red_pepper_flakes"
      ],
      conf_threshold: 0.50
    };
    
    console.log(`📤 Sending ${category} response: ${filteredItems.length} detected items`);
    
    return reply.send(response);
  } catch (error) {
    console.error(`❌ Error processing ${category} image:`, error);
    return reply.code(500).send({ 
      error: { 
        code: "INTERNAL_ERROR", 
        message: `Failed to process ${category} image`,
        details: error instanceof Error ? error.message : "Unknown error occurred"
      } 
    });
  }
}

// Enhanced meal plan generation using the planner package
app.post("/v1/projects", async (req, reply) => {
  const startTime = Date.now();
  const body = req.body as any;
  
  console.log("🚀 Starting meal plan generation...");
  console.log("📊 Request details:", {
    detectedCount: body.detected?.length || 0,
    staplesCount: body.staples_assumed?.length || 0,
    constraints: body.constraints,
    methodWhitelist: body.method_whitelist
  });

  try {
    // Validate required fields
    if (!body.constraints || !body.detected) {
      console.error("❌ Missing required fields");
      return reply.code(400).send({
        error: {
          code: "BAD_REQUEST",
          message: "Missing required fields: constraints and detected ingredients"
        }
      });
    }

    console.log("📦 Importing planner packages...");
    
    // Initialize the enhanced meal planner
    const { generatePlan } = await import("@ftm/planner");
    const { OpenAIMealLLM } = await import("./meal-llm");

    console.log("🔑 Checking OpenAI API key...");
    
    // Get OpenAI API key
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      console.warn("⚠️ OPENAI_API_KEY not set, using fallback meal generation");
    } else {
      console.log("✅ OpenAI API key found");
    }

    console.log("🤖 Creating LLM provider...");
    
    // Create LLM provider - force fallback mode if no API key
    const llm = new OpenAIMealLLM(apiKey || "dummy-key");

    console.log("🚀 Calling generatePlan...");
    console.log("📋 Input data for planner:", {
      constraints: body.constraints,
      detectedIngredients: body.detected.map((d: any) => d.ingredient_id),
      staplesAssumed: body.staples_assumed,
      methodWhitelist: body.method_whitelist
    });
    
    // Generate meal plan using enhanced planner
    const plan = await generatePlan({
      constraints: body.constraints,
      detected: body.detected,
      staples_assumed: body.staples_assumed || [],
      method_whitelist: body.method_whitelist || ["stir_fry", "sheet_pan", "tacos_wraps", "bowls", "pasta", "soups", "salads", "egg_based"]
    }, llm);

    const endTime = Date.now();
    const duration = endTime - startTime;
    
    console.log("✅ Meal plan generated successfully:", {
      planId: plan.plan_id,
      mealsCount: plan.meals.length,
      totalTime: plan.meals.reduce((sum: number, meal: any) => sum + meal.total_minutes, 0),
      generationDuration: `${duration}ms`
    });

    // Log meal details for debugging
    console.log("🍽️ Generated meals:");
    plan.meals.forEach((meal: any, index: number) => {
      console.log(`  ${index + 1}. ${meal.title} (${meal.method}) - ${meal.total_minutes}min`);
      console.log(`     - Ingredients: ${meal.ingredients?.length || 0}`);
      console.log(`     - Steps: ${meal.steps?.length || 0}`);
      console.log(`     - Missing: ${meal.missing?.length || 0}`);
    });

    // Store the generated plan in memory
    // Compute a unique title; append counter if same-day duplicate exists
    const baseTitle = `Meal Plan - ${new Date().toLocaleDateString()}`;
    const existingSameDay = await prisma.project.findMany({
      where: { title: { startsWith: baseTitle } },
      orderBy: { createdAt: "desc" }
    });
    let title = baseTitle;
    if (existingSameDay.length > 0) {
      const nextIndex = existingSameDay.length + 1;
      title = `${baseTitle} (#${nextIndex})`;
    }

    console.log("💾 Persisting plan to database...");

    // Persist project and meals
    const dbProject = await prisma.project.create({
      data: {
        user: { connectOrCreate: { where: { email: "stub@example.com" }, create: { email: "stub@example.com" } } },
        title,
        weekStart: new Date(plan.week_start ?? Date.now()),
        constraints: JSON.stringify(plan.constraints),
        staples: JSON.stringify(plan.staples_assumed ?? []),
        inventoryUsed: JSON.stringify(plan.inventory_used ?? []),
        planJson: JSON.stringify(plan),
        mealsCount: plan.meals.length,
        meals: {
          create: plan.meals.map((meal: any, index: number) => ({
            seq: index + 1,
            title: meal.title,
            heroKey: meal.hero_image_archetype,
            method: meal.method,
            prepMinutes: meal.prep_minutes,
            cookMinutes: meal.cook_minutes,
            totalMinutes: meal.total_minutes,
            servings: meal.servings,
            kcal: meal.macros_est.kcal,
            proteinG: meal.macros_est.protein_g,
            carbsG: meal.macros_est.carbs_g,
            fatG: meal.macros_est.fat_g,
            rationale: meal.rationale,
            steps: JSON.stringify(meal.steps ?? []),
            allergens: JSON.stringify(meal.allergens ?? []),
            dietFlags: JSON.stringify(meal.diet_flags ?? []),
            rawMealJson: JSON.stringify(meal),
            ingredients: {
              create: (meal.ingredients ?? []).map((ing: any) => ({
                ingredientId: ing.ingredient_id,
                amount: ing.amount,
                unit: ing.unit,
                source: ing.source,
                displayName: (ing.display_name || ing.ingredient_id || "")
                  .replace(/^ING:/, "")
                  .replace(/_/g, " "),
              })),
            }
          }))
        }
      }
    });

    // Maintain memory cache for latest while we wire full persistence
    memory.latest = {
      project: {
        id: dbProject.id,
        title: dbProject.title,
        week_start: dbProject.weekStart?.toISOString(),
      constraints: JSON.parse(dbProject.constraints),
      staples: JSON.parse(dbProject.staples),
      inventory_used: JSON.parse(dbProject.inventoryUsed),
      plan_json: JSON.parse(dbProject.planJson),
        meals_count: dbProject.mealsCount,
        created_at: dbProject.createdAt.toISOString()
      },
      meals: plan.meals.map((meal: any, index: number) => ({
        id: meal.meal_id,
        seq: index + 1,
        title: meal.title,
        hero: meal.hero_image_archetype,
        method: meal.method,
        prep_minutes: meal.prep_minutes,
        cook_minutes: meal.cook_minutes,
        total_minutes: meal.total_minutes,
        servings: meal.servings,
        kcal: meal.macros_est.kcal,
        protein_g: meal.macros_est.protein_g,
        carbs_g: meal.macros_est.carbs_g,
        fat_g: meal.macros_est.fat_g,
        rationale: meal.rationale,
        summary: meal.summary,
        steps: meal.steps,
        allergens: meal.allergens,
        diet_flags: meal.diet_flags,
        raw_meal_json: meal
      }))
    };

    console.log("✅ Plan persisted successfully", { projectId: dbProject.id });

    return reply.send({
      message: "Meal plan generated successfully!",
      project_id: dbProject.id,
      plan: plan,
      meals_count: plan.meals.length,
      generation_time_ms: duration
    });

  } catch (error) {
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    console.error("❌ Error generating meal plan:", error);
    console.error("🔍 Error details:", {
      message: error instanceof Error ? error.message : "Unknown error",
      name: error instanceof Error ? error.name : "Unknown",
      stack: error instanceof Error ? error.stack : undefined,
      duration: `${duration}ms`
    });

    // Check if it's a validation error
    if (error instanceof Error && error.message.includes("VALIDATION_FAILED")) {
      return reply.code(422).send({
        error: {
          code: "VALIDATION_FAILED",
          message: "Generated meal plan failed validation",
          details: error.message,
          suggestion: "Try adjusting your constraints or detected ingredients"
        }
      });
    }

    return reply.code(500).send({
      error: {
        code: "MEAL_GENERATION_FAILED",
        message: "Failed to generate meal plan",
        details: error instanceof Error ? error.message : "Unknown error occurred",
        duration: `${duration}ms`
      }
    });
  }
});

// Latest Plan summary used by the web app home page
app.get("/v1/projects/latest", async (req, reply) => {
  const latest = await prisma.project.findFirst({ orderBy: { createdAt: "desc" }, include: { meals: { orderBy: { seq: "asc" } } } });
  if (!latest) {
    return reply.send({ project: null, meals: [] });
  }
  return reply.send({
    project: {
      id: latest.id,
      title: latest.title,
      week_start: latest.weekStart?.toISOString(),
      meals_count: latest.mealsCount,
      created_at: latest.createdAt.toISOString(),
      constraints: JSON.parse(latest.constraints)
    },
    meals: latest.meals.map((m: any) => ({
      id: m.id,
      title: m.title,
      hero_image_archetype: m.heroKey,
      method: m.method,
      prep_minutes: m.prepMinutes,
      cook_minutes: m.cookMinutes,
      total_minutes: m.totalMinutes,
      servings: m.servings,
      kcal: m.kcal,
      protein_g: m.proteinG,
      carbs_g: m.carbsG,
      fat_g: m.fatG,
      completed: !!memory.completedByMealId[m.id],
      rationale: m.rationale,
      summary: m.rationale,
    }))
  });
});

// List Projects (supports ?archived=true)
app.get("/v1/projects", async (req, reply) => {
  app.log.info("GET /v1/projects called");
  const q: any = (req as any).query || {};
  const showArchived = String(q.archived ?? "false") === "true";

  // Pull from DB
  const projects = await prisma.project.findMany({
    where: { archivedAt: showArchived ? { not: null } : null },
    orderBy: { createdAt: "desc" }
  });

  const items = projects.map((p: any) => ({
    id: p.id,
    title: p.title,
    week_start: p.weekStart?.toISOString(),
    constraints: JSON.parse(p.constraints),
    meals_count: p.mealsCount,
    created_at: p.createdAt.toISOString()
  }));

  app.log.info({ count: items.length }, "GET /v1/projects returning items");
  return reply.send({ items, next_cursor: null });
});

// Rename or archive/unarchive a Project (demo: only single in-memory project)
app.patch("/v1/projects/:id", async (req, reply) => {
  const { id } = (req.params as any);
  const body = (req.body as any) || {};

  // Handle archived field changes
  if (typeof body.archived === "boolean") {
    const updated = await prisma.project.update({
      where: { id },
      data: { archivedAt: body.archived ? new Date() : null }
    }).catch(() => null);
    if (!updated) return reply.code(404).send({ error: { code: "NOT_FOUND", message: "project not found" } });
    return reply.send({ ok: true });
  }

  // Handle title changes
  if (typeof body.title === "string" && body.title.trim().length > 0) {
    const updated = await prisma.project.update({
      where: { id },
      data: { title: body.title.trim() }
    }).catch(() => null);
    if (!updated) return reply.code(404).send({ error: { code: "NOT_FOUND", message: "project not found" } });
    return reply.send({ project: { id: updated.id, title: updated.title } });
  }

  return reply.code(400).send({ error: { code: "BAD_REQUEST", message: "No valid fields to update" } });
});

// Delete/Archive (alias)
app.delete("/v1/projects/:id", async (req, reply) => {
  const { id } = (req.params as any);
  if (memory.latest && id === memory.latest.project.id) {
    memory.latest = undefined;
    return reply.code(204).send();
  }
  const idx = extraProjects.findIndex(p=>p.id === id);
  if (idx === -1) return reply.code(404).send({ error: { code: "NOT_FOUND", message: "project not found" } });
  extraProjects.splice(idx,1);
  return reply.code(204).send();
});

// Get a specific Project overview by ID (demo: latest or a duplicated summary)
app.get("/v1/projects/:id", async (req, reply) => {
  const { id } = (req.params as any);
  const project = await prisma.project.findUnique({
    where: { id },
    include: { meals: { orderBy: { seq: "asc" } } }
  });
  if (!project) {
    return reply.code(404).send({ error: { code: "NOT_FOUND", message: "project not found" } });
  }
  const meals = project.meals.map((m: any) => ({
    id: m.id,
    title: m.title,
    hero_image_archetype: m.heroKey,
    method: m.method,
    prep_minutes: m.prepMinutes,
    cook_minutes: m.cookMinutes,
    total_minutes: m.totalMinutes,
    servings: m.servings,
    kcal: m.kcal,
    protein_g: m.proteinG,
    carbs_g: m.carbsG,
    fat_g: m.fatG,
    completed: !!memory.completedByMealId[m.id],
    rationale: m.rationale,
    summary: m.rationale,
  }));
  return reply.send({
    project: {
      id: project.id,
      title: project.title,
      week_start: project.weekStart?.toISOString(),
      meals_count: project.mealsCount,
      created_at: project.createdAt.toISOString(),
      constraints: JSON.parse(project.constraints)
    },
    meals
  });
});

// Meal Detail payload (Recipe / Ingredients / Macros)
app.get("/v1/projects/:id/meals/:mealId", async (req, reply) => {
  const { id, mealId } = (req.params as any);
  // Ensure meal belongs to project
  const meal = await prisma.planMeal.findFirst({ where: { id: mealId, projectId: id } });
  if (!meal) return reply.code(404).send({ error: { code: "NOT_FOUND", message: "meal not found" } });
  // Parse JSON-encoded fields stored as strings
  let steps: any = [];
  let allergens: any = [];
  let dietFlags: any = [];
  try { steps = JSON.parse(meal.steps || "[]"); } catch {}
  try { allergens = JSON.parse(meal.allergens || "[]"); } catch {}
  try { dietFlags = JSON.parse(meal.dietFlags || "[]"); } catch {}
  // Fetch ingredients for this meal
  const rows = await prisma.mealIngredient.findMany({ where: { planMealId: meal.id } });
  // Also pull project staples and detected inventory to reclassify if needed
  const project = await prisma.project.findUnique({ where: { id }, select: { staples: true, inventoryUsed: true } });
  const staplesList: string[] = project?.staples ? JSON.parse(project.staples) : [];
  const inventoryUsed: string[] = project?.inventoryUsed ? JSON.parse(project.inventoryUsed) : [];
  const grouped = { on_hand: [] as any[], staples: [] as any[], missing: [] as any[] };
  if (rows.length > 0) {
    for (const r of rows) {
      const item = {
        ingredient_id: r.ingredientId,
        amount: Number((r as any).amount),
        unit: r.unit,
        display_name: r.displayName,
      };
      // Reclassify using detected inventoryUsed and staples list to avoid mislabeling
      if (inventoryUsed.includes(r.ingredientId)) grouped.on_hand.push(item);
      else if (staplesList.includes(r.ingredientId)) grouped.staples.push(item);
      else grouped.missing.push(item);
    }
  } else {
    // Fallback to raw meal JSON for legacy records
    try {
      const raw = JSON.parse(meal.rawMealJson || "{}");
      const items = Array.isArray(raw.ingredients) ? raw.ingredients : [];
      for (const ing of items) {
        const item = {
          ingredient_id: ing.ingredient_id,
          amount: ing.amount,
          unit: ing.unit,
          display_name: (ing.display_name || ing.ingredient_id || "").replace(/^ING:/, "").replace(/_/g, " "),
        };
        // Reclassify based on detected inventory/staples for accuracy
        if (inventoryUsed.includes(ing.ingredient_id)) grouped.on_hand.push(item);
        else if (staplesList.includes(ing.ingredient_id)) grouped.staples.push(item);
        else grouped.missing.push(item);
      }
    } catch {}
  }
  return reply.send({
    meal: {
      id: meal.id,
      title: meal.title,
      hero_image_archetype: meal.heroKey,
      method: meal.method,
      prep_minutes: meal.prepMinutes,
      cook_minutes: meal.cookMinutes,
      total_minutes: meal.totalMinutes,
      servings: meal.servings,
      completed: !!memory.completedByMealId[meal.id],
      rationale: meal.rationale,
      steps,
      allergens,
      diet_flags: dietFlags,
      macros: { kcal: meal.kcal, protein_g: meal.proteinG, carbs_g: meal.carbsG, fat_g: meal.fatG }
    },
    ingredients: grouped
  });
});

// Mark meal as completed/incomplete
app.patch("/v1/projects/:id/meals/:mealId", async (req, reply) => {
  const { id, mealId } = (req.params as any);
  const body = (req.body as any) || {};
  
  // Ensure the meal exists for this project (DB check)
  const exists = await prisma.planMeal.findFirst({ where: { id: mealId, projectId: id } });
  if (!exists) {
    return reply.code(404).send({ error: { code: "NOT_FOUND", message: "meal not found" } });
  }

  // Update completion status
  if (typeof body.completed === "boolean") {
    memory.completedByMealId[mealId] = body.completed;
    
    return reply.send({ 
      meal: { 
        id: mealId, 
        completed: memory.completedByMealId[mealId] 
      } 
    });
  }
  
  return reply.code(400).send({ error: { code: "BAD_REQUEST", message: "completed field is required and must be boolean" } });
});

// Duplicate a Project (demo: create a new summary with new id and timestamp)
app.post("/v1/projects/:id/duplicate", async (req, reply) => {
  const { id } = (req.params as any);
  const source = await prisma.project.findUnique({ where: { id }, include: { meals: true } });
  if (!source) return reply.code(404).send({ error: { code: "NOT_FOUND", message: "project not found" } });
  const copy = await prisma.project.create({
    data: {
      user: { connect: { id: source.userId } },
      title: `${source.title} (copy)`,
      weekStart: source.weekStart,
      constraints: source.constraints,
      staples: source.staples,
      inventoryUsed: source.inventoryUsed,
      planJson: source.planJson,
      mealsCount: source.mealsCount,
      meals: {
            create: source.meals.map((m: any) => ({
          seq: m.seq,
          title: m.title,
          heroKey: m.heroKey,
          method: m.method,
          prepMinutes: m.prepMinutes,
          cookMinutes: m.cookMinutes,
          totalMinutes: m.totalMinutes,
          servings: m.servings,
          kcal: m.kcal,
          proteinG: m.proteinG,
          carbsG: m.carbsG,
          fatG: m.fatG,
          rationale: m.rationale,
          steps: m.steps,
          allergens: m.allergens,
          dietFlags: m.dietFlags,
          rawMealJson: m.rawMealJson
        }))
      }
    }
  });
  return reply.code(201).send({ project: { id: copy.id } });
});

// Profile endpoints
app.get("/v1/profile", async (req, reply) => {
  app.log.info("GET /v1/profile called");
  // TODO: Extract user ID from JWT token when auth is implemented
  const userId = "user-id"; // For now, use default user
  const profile = userProfiles[userId];
  if (!profile) {
    return reply.code(404).send({ error: { code: "NOT_FOUND", message: "profile not found" } });
  }
  app.log.info({ email: profile.email }, "GET /v1/profile returning");
  return reply.send(profile);
});

app.patch("/v1/profile", async (req, reply) => {
  // TODO: Extract user ID from JWT token when auth is implemented
  const userId = "user-id"; // For now, use default user
  const body = req.body as any;
  
  // Update profile with provided fields
      if (userProfiles[userId]) {
      if (body.cook_time_cap_min !== undefined) userProfiles[userId].cook_time_cap_min = body.cook_time_cap_min;
      if (body.servings !== undefined) userProfiles[userId].servings = body.servings;
      if (body.diet !== undefined) userProfiles[userId].diet = body.diet;
      if (body.allergens_blocked !== undefined) userProfiles[userId].allergens_blocked = body.allergens_blocked;
    }
  
  return reply.send(userProfiles[userId]);
});

// Start the HTTP server
app.listen({ port: Number(process.env.API_PORT ?? 4000) });


