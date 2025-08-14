// Voice-over planner: converts meal data into structured outlines
import { z } from "zod";
import type { ScriptOutline, MealStep } from "./voiceover-types";
import OpenAI from "openai";

// Zod schema for validation
export const outlineSchema = z.object({
  mealId: z.string(),
  title: z.string(),
  introBullets: z.array(z.string()).max(3),
  miseEnPlace: z.array(z.string()),
  steps: z.array(z.object({
    index: z.number(),
    action: z.string(),
    details: z.string().optional(),
    estimatedSeconds: z.number().optional(),
    timerType: z.enum(["active", "rest"]).optional(),
    safetyNote: z.string().optional(),
    soundCue: z.enum(["ding", "beep", "none"]).optional()
  })),
  tips: z.array(z.string()).optional(),
  outro: z.string().optional()
});

export type OutlineSchema = z.infer<typeof outlineSchema>;

// System prompt for the planner (freeform narrative-first, toned-down)
const PLANNER_SYSTEM_PROMPT = `You are a culinary narrator. Write a cohesive, freeform cooking narrative that guides the listener through making the meal. The voice should be neutral-warm, clear, and not overly flowery.

RULES
- Output ONLY valid JSON (no markdown, no commentary, no trailing commas).
- All strings are plain text (no SSML).
- Ground the story in the provided meal details and ingredients. Do not invent facts.
- Keep the language clear, active, and approachable (grade 6–8 reading level).
- Use safety tips only when relevant.
- Narrative length target: 140–220 words.

TONE AND STRUCTURE
- First, explicitly name the meal and highlight the 3–6 key ingredients in one concise sentence.
- Then provide a brief overview of the cooking approach in 3–5 sentences (what you’ll do and why), without enumerating steps.
- Keep adjectives purposeful; avoid metaphors and excessive sensory language.
- If a safety consideration applies, include one short safety note.

OUTPUT JSON SCHEMA
{
  "mealId": "string",
  "title": "string",
  "narrative": "string",

  // Optional structured fields for compatibility with existing clients:
  "introBullets": ["string", "string", "string"],
  "miseEnPlace": ["string", "string"],
  "steps": [
    {
      "index": 1,
      "action": "string",
      "details": "string(optional)",
      "estimatedSeconds": 120,
      "timerType": "active" | "rest",
      "safetyNote": "string(optional)",
      "soundCue": "ding" | "beep" | "none"
    }
  ],
  "tips": ["string"],
  "outro": "string"
}

STYLE INPUT (optional)
If a "NARRATIVE STYLE INPUT" is provided, use it to shape tone, pacing, and perspective.
Examples: "first-person chef’s journey", "calm, reflective", "fun, kid-friendly", "energetic quick-hit".

CONSISTENCY
- Keep steps ≤ 12 when provided.
- Deduplicate ingredient names.
- No brand names or subjective health claims.
`;

// Example outline for reference
const EXAMPLE_OUTLINE = {
  mealId: "example",
  title: "Quick Pasta",
  introBullets: ["Ready in 20 minutes", "Uses pantry staples", "Family favorite"],
  miseEnPlace: ["pasta", "olive oil", "garlic", "salt", "pepper"],
  steps: [
    {
      index: 1,
      action: "Bring a large pot of water to boil",
      details: "Add a generous pinch of salt",
      estimatedSeconds: 300,
      timerType: "rest",
      soundCue: "ding"
    },
    {
      index: 2,
      action: "Cook pasta according to package directions",
      estimatedSeconds: 600,
      timerType: "rest",
      soundCue: "ding"
    }
  ],
  tips: ["Reserve 1 cup of pasta water for sauce", "Test pasta 2 minutes before package time"],
  outro: "Enjoy your delicious pasta!"
};

export async function planOutline(meal: any, ingredients?: any, narrativeGuide?: string): Promise<ScriptOutline> {
  try {
    // Create the planning prompt
    const planningPrompt = `${PLANNER_SYSTEM_PROMPT}

EXAMPLE:
${JSON.stringify(EXAMPLE_OUTLINE, null, 2)}

MEAL DATA:
Title: ${meal.title}
Prep Time: ${meal.prep_minutes} minutes
Cook Time: ${meal.cook_minutes} minutes
Total Time: ${meal.total_minutes} minutes
Servings: ${meal.servings}
Method: ${meal.method}
${meal.rationale ? `Rationale: ${meal.rationale}` : ''}

Steps: ${meal.steps.map((step: string, i: number) => `${i + 1}. ${step}`).join('\n')}

${ingredients ? `\nINGREDIENTS:\nOn hand: ${(ingredients.on_hand||[]).map((i:any)=>i.display_name).join(', ')}\nStaples: ${(ingredients.staples||[]).map((i:any)=>i.display_name).join(', ')}\nMissing: ${(ingredients.missing||[]).map((i:any)=>i.display_name).join(', ')}` : ''}

${narrativeGuide ? `\nNARRATIVE STYLE INPUT:\n${narrativeGuide}` : ''}
\nNARRATIVE LENGTH TARGET: 150–280 words. Provide a cohesive blended overview without enumerating every step.

NOW OUTPUT
Return ONLY the JSON object described in the schema.`;

    const apiKey = process.env.OPENAI_API_KEY || process.env.NEXT_PUBLIC_OPENAI_API_KEY;
    if (!apiKey) {
      console.warn('[voiceover-planner] OPENAI_API_KEY not set; using fallback outline');
      return createFallbackOutline(meal, ingredients);
    }

    const client = new OpenAI({ apiKey });
    console.log('[voiceover-planner] Calling OpenAI for narrative (title=%s)', meal?.title);
    const resp = await client.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.9,
      max_tokens: 1800,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: PLANNER_SYSTEM_PROMPT },
        { role: "user", content: planningPrompt },
      ],
    });

    const content = resp.choices[0]?.message?.content || "";
    let json: any;
    try {
      json = JSON.parse(content);
    } catch (e) {
      console.warn('[voiceover-planner] OpenAI response was not valid JSON; using fallback');
      return createFallbackOutline(meal, ingredients);
    }

    const outline: ScriptOutline = {
      mealId: meal.id || 'unknown',
      title: json.title || meal.title || 'Delicious Meal',
      introBullets: Array.isArray(json.introBullets) ? json.introBullets : [],
      miseEnPlace: Array.isArray(json.miseEnPlace) ? json.miseEnPlace : [],
      steps: Array.isArray(json.steps) ? json.steps : [],
      tips: Array.isArray(json.tips) ? json.tips : [],
      outro: typeof json.outro === 'string' ? json.outro : undefined,
      narrative: typeof json.narrative === 'string' ? json.narrative : undefined,
    };

    if (!outline.title || (!outline.narrative && (!outline.steps || outline.steps.length === 0))) {
      console.warn('[voiceover-planner] Outline missing narrative/steps; using fallback');
      return createFallbackOutline(meal, ingredients);
    }
    console.log('[voiceover-planner] Generated narrative length=%s chars', outline.narrative?.length ?? 0);
    return outline;
    
  } catch (error) {
    console.error('Error planning outline:', error);
    // Return fallback outline if planning fails
    return createFallbackOutline(meal, ingredients);
  }
}

// Fallback outline generator for reliability
function createFallbackOutline(meal: any, ingredients?: any): ScriptOutline {
  // Ensure we have valid data with defaults
  const title = meal.title || 'Delicious Meal';
  const totalMinutes = meal.total_minutes || 30;
  const servings = meal.servings || 4;
  const method = meal.method || 'cooking';
  const steps = Array.isArray(meal.steps) ? meal.steps : ['Prepare ingredients', 'Cook according to recipe', 'Serve and enjoy'];
  
  const stepsData: MealStep[] = steps.map((step: string, index: number) => ({
    index: index + 1,
    action: step,
    estimatedSeconds: Math.ceil((totalMinutes * 60) / steps.length),
    timerType: "active" as const,
    soundCue: "ding" as const
  }));

  // Build a concise mise en place list from provided ingredients if available
  const ingredientNames: string[] = [];
  try {
    const add = (arr: any[]|undefined) => {
      (arr || []).forEach((i:any) => {
        if (i && i.display_name && !ingredientNames.includes(i.display_name)) ingredientNames.push(i.display_name);
      });
    };
    if (ingredients) {
      add(ingredients.on_hand);
      add(ingredients.staples);
      add(ingredients.missing);
    }
  } catch {}

  const mise = ingredientNames.length > 0 ? ingredientNames : ["ingredients", "cooking tools", "prep area"];

  return {
    mealId: meal.id || 'unknown',
    title,
    introBullets: [
      `Ready in ${totalMinutes} minutes`,
      `Serves ${servings} people`,
      `Uses ${method} cooking method`
    ],
    miseEnPlace: mise,
    steps: stepsData,
    tips: ["Read through all steps before starting", "Have ingredients ready"],
    outro: `Enjoy your delicious ${title}!`
  };
}
