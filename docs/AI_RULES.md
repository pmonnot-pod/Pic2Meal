# Cursor rules for Fridge→Recipes
- **Single source of truth**: Follow `packages/contracts` Zod schemas. All API payloads and UI props must conform.
- **No substitutions in v1**: Do not add substitution fields or logic.
- **Units**: Only `g, ml, tsp, tbsp, cup, ea`.
- **Meals**: 3–8 steps, total_minutes ≤ 30, ≤12 ingredients.
- **Navigation**: Tabs = Latest Plan, All Plans, Capture, Profile.
- **Meal Detail**: Tabs are Recipe / Ingredients / Macros. No weekly missing.
- **Performance**: Keep plan generation under 30s p95 (post-upload). Avoid long loops.
- When editing shared types, update web, api, planner accordingly in the same PR.


