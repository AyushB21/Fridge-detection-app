const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

// Text-out (vision-capable) Gemini models. The choice is validated against the
// user's key before use, so any model their account can't access surfaces an error.
export const MODELS = [
  { value: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash Lite — fast & high quota (recommended)' },
  { value: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash' },
  { value: 'gemini-3-flash', label: 'Gemini 3 Flash' },
  { value: 'gemini-3.1-pro', label: 'Gemini 3.1 Pro' },
  { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
  { value: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash Lite' },
  { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
  { value: 'gemini-2.0-flash', label: 'Gemini 2 Flash' },
  { value: 'gemini-2.0-flash-lite', label: 'Gemini 2 Flash Lite' },
];

export const DEFAULT_MODEL = 'gemini-3.1-flash-lite';

/** Validate an API key + model with a tiny generation call. */
export async function validateGeminiKey(key, model = 'gemini-3.1-flash-lite') {
  try {
    const res = await fetch(`${BASE}/${model}:generateContent?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: 'Respond only with the word OK.' }] }] }),
    });
    if (res.ok) return { success: true };
    let message = `API error: ${res.status} ${res.statusText}`;
    try {
      const j = await res.json();
      if (j?.error?.message) message = j.error.message;
    } catch { /* ignore */ }
    return { success: false, message };
  } catch (err) {
    return { success: false, message: `Network error (possible CORS block or internet issue): ${err.message}` };
  }
}

function extractRawBase64(dataUrl) {
  const parts = dataUrl.split(',');
  return parts[1] || parts[0];
}

function getMimeType(dataUrl) {
  const match = dataUrl.match(/data:(.*?);base64/);
  return match ? match[1] : 'image/jpeg';
}

function buildPreferenceText(prefs) {
  const dietText =
    prefs.diet === 'veg'
      ? 'Vegetarian only (no meat, no fish, no eggs)'
      : prefs.diet === 'non-veg'
        ? 'Non-Vegetarian (can include meat, fish, eggs)'
        : 'Any (no restriction)';

  const cuisineText =
    prefs.cuisine === 'indian'
      ? 'Indian cuisine only — an authentic, popular Indian dish.'
      : prefs.cuisine === 'continental'
        ? 'Continental cuisine, but you may give it a subtle Indian twist if it suits the ingredients.'
        : 'Any cuisine — but STRONGLY PREFER a popular, authentic Indian dish (e.g. bhurji, poha, chilla, upma, sabzi, dal, raita-based bowls) whenever the available ingredients allow.';

  const healthyText = prefs.healthy
    ? 'ON — The dish MUST be HIGH-PROTEIN, wholesome and well-balanced. Maximize protein using ingredients such as paneer, eggs, dals/lentils, chickpeas, rajma, tofu, curd/yogurt, sprouts, soya, nuts, or lean chicken/fish. Prefer lighter cooking (minimal oil, no deep-frying; favor sauté, steam, boil, or grill). ALWAYS populate the "nutrition" field with realistic per-serving estimates.'
    : 'OFF — Populate "nutrition" with best-effort estimates but no special dietary constraint.';

  return { dietText, cuisineText, healthyText };
}

const SCHEMA = `{
  "detected_items": ["item1", "item2"],
  "dishes": [
    {
      "title": "Dish Name",
      "description": "One-line description of this 10-minute dish",
      "cuisine": "Indian / Continental / etc.",
      "prep_time": "3 mins",
      "cook_time": "7 mins",
      "ingredients": ["1 cup ingredient name", "2 units ingredient name"],
      "steps": ["Step 1 description", "Step 2 description"],
      "nutrition": {
        "protein": "e.g. 24 g",
        "calories": "e.g. 320 kcal",
        "carbs": "e.g. 30 g",
        "health_note": "One short sentence on why this dish is healthy / how to make it healthier."
      },
      "morning_drink": {
        "title": "Drink Name",
        "ingredients": ["Ingredient 1", "Ingredient 2"],
        "steps": ["Step 1", "Step 2"]
      }
    }
  ]
}`;

/**
 * Fetch candidate dishes from Gemini.
 * Pass `imageDataUrl` for the initial scan, or `revisedIngredients` (array) to
 * regenerate from a corrected ingredient list.
 */
export async function fetchDishes({ apiKey, model, prefs, imageDataUrl = null, revisedIngredients = null }) {
  const url = `${BASE}/${model}:generateContent?key=${apiKey}`;
  const { dietText, cuisineText, healthyText } = buildPreferenceText(prefs);
  const drink = prefs.morningDrink ? 'YES' : 'NO';

  let parts;
  if (revisedIngredients) {
    const promptText = `You are a professional chef. The user has corrected the available ingredients in their fridge.

    Revised Available Ingredients: ${revisedIngredients.join(', ')}
    Cuisine Preference: ${cuisineText}
    Taste/Spice Profile: ${prefs.spice}
    Diet Preference: ${dietText}
    Healthy Mode: ${healthyText}
    Include Morning Drink (e.g. smoothie/juice): ${drink}

    Using these, suggest 3 to 5 DIFFERENT delicious dishes that can each be prepared in exactly 10 minutes or less (quick recipes) using only the available ingredients (you can assume basic pantry staples like oil, salt, water, basic spices are available). Fill in EVERY field for each dish.
    If Include Morning Drink is YES, include a quick pairing morning_drink for each dish. If NO, set each dish's morning_drink to null.

    Respond ONLY with a JSON object in this exact schema (no markdown formatting, no backticks, no wrap text, just pure JSON):
    ${SCHEMA}`;
    parts = [{ text: promptText }];
  } else {
    const promptText = `You are a professional chef. Analyze this image of a refrigerator interior and list the food items detected.

    Cuisine Preference: ${cuisineText}
    Taste/Spice Profile: ${prefs.spice}
    Diet Preference: ${dietText}
    Healthy Mode: ${healthyText}
    Include Morning Drink (smoothie/shake/juice): ${drink}

    Based on the detected items, suggest 3 to 5 DIFFERENT delicious dishes that can each be prepared in exactly 10 minutes or less (quick recipes) using the available ingredients (you can assume basic pantry staples like oil, salt, water, basic spices are available). Fill in EVERY field for each dish.

    If Include Morning Drink is YES, include a quick healthy morning_drink (like a smoothie or juice) for each dish. If NO, set each dish's morning_drink to null.

    Respond ONLY with a JSON object in this exact schema (no markdown formatting, no backticks, no wrap text, just pure JSON):
    ${SCHEMA}`;
    parts = [
      { text: promptText },
      { inlineData: { mimeType: getMimeType(imageDataUrl), data: extractRawBase64(imageDataUrl) } },
    ];
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: 'application/json' } }),
  });
  if (!res.ok) throw new Error(`API error: ${res.status} ${res.statusText}`);

  const result = await res.json();
  const rawText = result.candidates[0].content.parts[0].text;
  const clean = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
  return JSON.parse(clean);
}

/**
 * "Make Your Own Meal" — the user types a dish they want; Gemini returns a few
 * variations with full ingredient lists, timings, steps and nutrition.
 */
export async function fetchDishesByName({ apiKey, model, dishName, prefs }) {
  const url = `${BASE}/${model}:generateContent?key=${apiKey}`;
  const { dietText, cuisineText, healthyText } = buildPreferenceText(prefs);
  const drink = prefs.morningDrink ? 'YES' : 'NO';

  const promptText = `You are a professional chef. The user wants to make this dish: "${dishName}".

  Cuisine Preference: ${cuisineText}
  Taste/Spice Profile: ${prefs.spice}
  Diet Preference: ${dietText}
  Healthy Mode: ${healthyText}
  Include Morning Drink: ${drink}

  Provide 2 to 3 variations of this dish that a home cook can make (for example: a classic version, a quick 10-minute version, and a healthier version). For EACH variation fill in EVERY field: a full ingredient list WITH quantities, prep_time, cook_time, clear step-by-step instructions, and realistic nutrition. Respect the diet preference; if the requested dish conflicts with it, adapt the recipe accordingly.
  Set "detected_items" to the key ingredients the user needs to buy/have for this dish (a shopping list).
  If Include Morning Drink is YES include a pairing morning_drink for each variation; otherwise set it to null.

  Respond ONLY with a JSON object in this exact schema (no markdown formatting, no backticks, no wrap text, just pure JSON):
  ${SCHEMA}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }], generationConfig: { responseMimeType: 'application/json' } }),
  });
  if (!res.ok) throw new Error(`API error: ${res.status} ${res.statusText}`);

  const result = await res.json();
  const rawText = result.candidates[0].content.parts[0].text;
  return JSON.parse(rawText.replace(/```json/g, '').replace(/```/g, '').trim());
}

/** Ask Gemini to expand brief steps into detailed, timed instructions. */
export async function elaborateSteps({ apiKey, model, title, steps }) {
  const url = `${BASE}/${model}:generateContent?key=${apiKey}`;
  const promptText = `You are a professional chef. The user is cooking "${title}". They need MORE DETAILED step-by-step instructions.

  Here are the current brief steps:
  ${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}

  Please elaborate each step with more detail: specific temperatures, exact timing, visual cues to look for, and helpful tips. Keep the same number of steps but make each one 2-3 sentences long.

  Respond ONLY with a JSON object (no markdown, no backticks):
  { "detailed_steps": ["Detailed step 1...", "Detailed step 2..."] }`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }], generationConfig: { responseMimeType: 'application/json' } }),
  });
  if (!res.ok) throw new Error('API error');

  const result = await res.json();
  const rawText = result.candidates[0].content.parts[0].text;
  const parsed = JSON.parse(rawText.replace(/```json/g, '').replace(/```/g, '').trim());
  return parsed.detailed_steps || [];
}

/** Normalize a Gemini response into an array of dish objects. */
export function normalizeDishes(data) {
  if (Array.isArray(data?.dishes) && data.dishes.length) return data.dishes;
  if (data?.recipe) {
    return [{ ...data.recipe, nutrition: data.nutrition, morning_drink: data.morning_drink }];
  }
  return [];
}
