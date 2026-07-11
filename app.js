/**
 * Ten-Minute Fridge Chef
 * Core Application Logic & Gemini API Client
 */

// State Management
const state = {
  apiKey: localStorage.getItem('fridge_chef_gemini_key') || '',
  model: localStorage.getItem('fridge_chef_gemini_model') || 'gemini-3.1-flash-lite',
  currentImageBase64: '', // stores jpeg mime base64 data
  detectedIngredients: [],
  cuisine: 'any',
  spiceLevel: 'mild',
  dietPreference: 'any',
  includeMorningDrink: false,
  healthyMode: false,
  timerInterval: null,
  timerSecondsRemaining: 600, // 10 minutes default
  timerTotalSeconds: 600,
  timerIsRunning: false,
  stream: null, // camera media stream
  lastRecipeTitle: '', // for the "Elaborate Steps" feature
  dishOptions: [], // candidate dishes shown in the picker popup
  pendingAfterKey: 'dashboard', // where to go after the API key is saved
  recipeReady: false // whether a recipe has been rendered this session
};

// SVG Timer Progress Ring Constant (radius 85)
const TIMER_CIRCUMFERENCE = 2 * Math.PI * 85;

// DOM Elements
const elements = {
  screens: {
    apiKey: document.getElementById('screen-api-key'),
    landing: document.getElementById('screen-landing'),
    dashboard: document.getElementById('screen-dashboard'),
    loading: document.getElementById('screen-loading'),
    recipe: document.getElementById('screen-recipe')
  },
  header: {
    btnChangeKey: document.getElementById('btn-change-key')
  },
  apiKeyScreen: {
    form: document.getElementById('api-key-form'),
    input: document.getElementById('input-api-key'),
    selectModel: document.getElementById('select-model'),
    toggleVisibility: document.getElementById('btn-toggle-key-visibility'),
    error: document.getElementById('api-key-error')
  },
  dashboardScreen: {
    tabUpload: document.getElementById('tab-upload'),
    tabCamera: document.getElementById('tab-camera'),
    containerUpload: document.getElementById('container-upload'),
    containerCamera: document.getElementById('container-camera'),
    dropzone: document.getElementById('dropzone'),
    fileInput: document.getElementById('file-input'),
    cameraStream: document.getElementById('camera-stream'),
    btnStartCamera: document.getElementById('btn-start-camera'),
    btnCapture: document.getElementById('btn-capture'),
    containerPreview: document.getElementById('container-preview'),
    imagePreview: document.getElementById('image-preview'),
    btnRemovePhoto: document.getElementById('btn-remove-photo'),
    cuisineSelector: document.getElementById('cuisine-selector'),
    spiceSelector: document.getElementById('spice-selector'),
    dietSelector: document.getElementById('diet-selector'),
    toggleMorningDrink: document.getElementById('toggle-morning-drink'),
    toggleHealthyMode: document.getElementById('toggle-healthy-mode'),
    validationWarning: document.getElementById('validation-warning'),
    btnCook: document.getElementById('btn-cook')
  },
  loadingScreen: {
    status: document.getElementById('loading-status')
  },
  dishModal: {
    overlay: document.getElementById('dish-modal'),
    list: document.getElementById('dish-options-list'),
    btnClose: document.getElementById('btn-close-modal')
  },
  recipeScreen: {
    countdownText: document.getElementById('countdown-text'),
    timerProgress: document.getElementById('timer-progress'),
    btnTimerToggle: document.getElementById('btn-timer-toggle'),
    btnTimerReset: document.getElementById('btn-timer-reset'),
    detectedChips: document.getElementById('detected-chips-container'),
    btnEditIngredients: document.getElementById('btn-edit-ingredients'),
    editIngredientsArea: document.getElementById('edit-ingredients-area'),
    inputNewIngredient: document.getElementById('input-new-ingredient'),
    btnAddIngredient: document.getElementById('btn-add-ingredient'),
    btnSaveIngredients: document.getElementById('btn-save-ingredients'),
    recipeTitle: document.getElementById('recipe-title'),
    recipeDesc: document.getElementById('recipe-description'),
    timePrep: document.getElementById('time-prep'),
    timeCook: document.getElementById('time-cook'),
    recipeIngredients: document.getElementById('recipe-ingredients-list'),
    recipeSteps: document.getElementById('recipe-steps-list'),
    badgeDiet: document.getElementById('badge-diet'),
    badgeHealth: document.getElementById('badge-health'),
    sectionNutrition: document.getElementById('section-nutrition'),
    nutritionGrid: document.getElementById('nutrition-grid'),
    healthNoteText: document.getElementById('health-note-text'),
    btnElaborateSteps: document.getElementById('btn-elaborate-steps'),
    cardMorningDrink: document.getElementById('card-morning-drink'),
    drinkTitle: document.getElementById('drink-title'),
    drinkIngredients: document.getElementById('drink-ingredients-list'),
    drinkSteps: document.getElementById('drink-steps-list'),
    btnStartOver: document.getElementById('btn-start-over'),
    btnChangePrefs: document.getElementById('btn-change-prefs'),
    audioAlert: document.getElementById('audio-timer-alert')
  }
};

/* ==========================================================================
   Screen Navigation & Initial Setup
   ========================================================================== */
// Hash <-> screen maps for browser history (loading is transient, no hash).
const SCREEN_HASH = { landing: '#home', apiKey: '#setup', dashboard: '#scan', recipe: '#recipe' };
const HASH_SCREEN = { '#home': 'landing', '#setup': 'apiKey', '#scan': 'dashboard', '#recipe': 'recipe' };

function showScreen(screenId, updateHistory = true) {
  // Hide all screens
  Object.values(elements.screens).forEach(screen => {
    screen.classList.remove('active');
  });
  // Show target screen
  elements.screens[screenId].classList.add('active');

  // Stop camera stream if we transition away from dashboard
  if (screenId !== 'dashboard') {
    stopCameraStream();
  }

  // Keep the URL hash / browser history in sync for navigable screens.
  if (updateHistory) {
    const hash = SCREEN_HASH[screenId];
    if (hash) {
      const entry = { screenId };
      if (location.hash !== hash) {
        history.pushState(entry, '', hash);
      } else {
        history.replaceState(entry, '', hash);
      }
    }
  }
}

function getActiveScreenId() {
  return Object.keys(elements.screens).find(k => elements.screens[k].classList.contains('active'));
}

// Central navigation helper with API-key gating.
function navTo(screenId) {
  if (screenId === 'dashboard' && !state.apiKey) {
    state.pendingAfterKey = 'dashboard';
    screenId = 'apiKey';
  }
  hideDishModal();
  showScreen(screenId);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Browser Back / Forward support
window.addEventListener('popstate', (e) => {
  let screenId = (e.state && e.state.screenId) || HASH_SCREEN[location.hash] || 'landing';
  // Gate screens that aren't valid in the current state.
  if (screenId === 'dashboard' && !state.apiKey) screenId = 'landing';
  if (screenId === 'apiKey' && state.apiKey && getActiveScreenId() !== 'apiKey') {
    // allow, user may want to change key
  }
  if (screenId === 'recipe' && !state.recipeReady) screenId = state.apiKey ? 'dashboard' : 'landing';
  hideDishModal();
  showScreen(screenId, false);
});

// Initial Navigation Routing — Landing is always the entry point.
function initApp() {
  if (state.apiKey) {
    elements.apiKeyScreen.input.value = state.apiKey;
  }
  // Reflect the saved model choice in the selector.
  if (elements.apiKeyScreen.selectModel) {
    elements.apiKeyScreen.selectModel.value = state.model;
  }
  let target = HASH_SCREEN[location.hash] || 'landing';
  if (target === 'dashboard' && !state.apiKey) target = 'landing';
  if (target === 'recipe') target = state.apiKey ? 'landing' : 'landing'; // no recipe on fresh load
  showScreen(target);
}

// Landing page -> Scanner (asks for the API key first if we don't have one yet)
['btn-start-scanning', 'btn-start-scanning-2'].forEach(id => {
  const btn = document.getElementById(id);
  if (btn) {
    btn.addEventListener('click', () => navTo('dashboard'));
  }
});

// Clickable logo = home, plus any [data-nav] back buttons.
const btnHome = document.getElementById('btn-home');
if (btnHome) {
  btnHome.addEventListener('click', () => navTo('landing'));
  btnHome.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navTo('landing'); }
  });
}
document.querySelectorAll('[data-nav]').forEach(btn => {
  btn.addEventListener('click', () => navTo(btn.dataset.nav));
});

// Event Listeners for API Key Management
elements.header.btnChangeKey.addEventListener('click', () => {
  const current = getActiveScreenId();
  state.pendingAfterKey = (current && current !== 'apiKey') ? current : 'dashboard';
  showScreen('apiKey');
});

elements.apiKeyScreen.toggleVisibility.addEventListener('click', () => {
  const isPassword = elements.apiKeyScreen.input.type === 'password';
  elements.apiKeyScreen.input.type = isPassword ? 'text' : 'password';
  elements.apiKeyScreen.toggleVisibility.querySelector('i').className = isPassword ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
});

elements.apiKeyScreen.form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const key = elements.apiKeyScreen.input.value.trim();
  if (!key) return;
  const model = elements.apiKeyScreen.selectModel ? elements.apiKeyScreen.selectModel.value : state.model;

  elements.apiKeyScreen.error.classList.add('hidden');
  elements.apiKeyScreen.form.querySelector('button[type="submit"] span').innerText = 'Validating API Key...';
  elements.apiKeyScreen.form.querySelector('button[type="submit"] i').className = 'fa-solid fa-circle-notch fa-spin';

  const validation = await validateGeminiKey(key, model);

  if (validation.success) {
    state.apiKey = key;
    state.model = model;
    localStorage.setItem('fridge_chef_gemini_key', key);
    localStorage.setItem('fridge_chef_gemini_model', model);
    showScreen(state.pendingAfterKey || 'dashboard');
    state.pendingAfterKey = 'dashboard';
  } else {
    elements.apiKeyScreen.error.querySelector('span').innerText = `Validation failed: ${validation.message}`;
    elements.apiKeyScreen.error.classList.remove('hidden');
  }

  // Restore button state
  elements.apiKeyScreen.form.querySelector('button[type="submit"] span').innerText = 'Save & Get Cooking';
  elements.apiKeyScreen.form.querySelector('button[type="submit"] i').className = 'fa-solid fa-chevron-right';
});

// Test key with a fast, cheap content generation call
async function validateGeminiKey(key, model = 'gemini-3.1-flash-lite') {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: "Respond only with the word OK." }] }]
      })
    });
    
    if (response.ok) {
      return { success: true };
    } else {
      let errMsg = `API error: ${response.status} ${response.statusText}`;
      try {
        const errJson = await response.json();
        if (errJson && errJson.error && errJson.error.message) {
          errMsg = errJson.error.message;
        }
      } catch (e) {}
      return { success: false, message: errMsg };
    }
  } catch (err) {
    console.error("Gemini API key validation failed:", err);
    return { success: false, message: `Network error (possible CORS block or internet issue): ${err.message}` };
  }
}

/* ==========================================================================
   Dashboard Capture & Image Input
   ========================================================================== */
// Tabs Toggle
elements.dashboardScreen.tabUpload.addEventListener('click', () => {
  elements.dashboardScreen.tabUpload.classList.add('active');
  elements.dashboardScreen.tabCamera.classList.remove('active');
  elements.dashboardScreen.containerUpload.classList.add('active');
  elements.dashboardScreen.containerCamera.classList.remove('active');
  stopCameraStream();
});

elements.dashboardScreen.tabCamera.addEventListener('click', () => {
  elements.dashboardScreen.tabCamera.classList.add('active');
  elements.dashboardScreen.tabUpload.classList.remove('active');
  elements.dashboardScreen.containerCamera.classList.add('active');
  elements.dashboardScreen.containerUpload.classList.remove('active');
});

// File Upload Drag and Drop
const dropzone = elements.dashboardScreen.dropzone;
dropzone.addEventListener('click', () => elements.dashboardScreen.fileInput.click());

dropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropzone.classList.add('dragover');
});

dropzone.addEventListener('dragleave', () => {
  dropzone.classList.remove('dragover');
});

dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('dragover');
  if (e.dataTransfer.files.length) {
    handleSelectedFile(e.dataTransfer.files[0]);
  }
});

elements.dashboardScreen.fileInput.addEventListener('change', (e) => {
  if (e.target.files.length) {
    handleSelectedFile(e.target.files[0]);
  }
});

function handleSelectedFile(file) {
  if (!file.type.startsWith('image/')) {
    alert("Please select a valid image file.");
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    state.currentImageBase64 = e.target.result;
    displayPreview(e.target.result);
  };
  reader.readAsDataURL(file);
}

function displayPreview(src) {
  elements.dashboardScreen.imagePreview.src = src;
  elements.dashboardScreen.containerPreview.classList.remove('hidden');
  elements.dashboardScreen.containerUpload.classList.remove('active');
  elements.dashboardScreen.containerCamera.classList.remove('active');
  elements.dashboardScreen.tabUpload.parentElement.style.display = 'none'; // hide tabs while preview active
  stopCameraStream();
}

elements.dashboardScreen.btnRemovePhoto.addEventListener('click', () => {
  state.currentImageBase64 = '';
  elements.dashboardScreen.imagePreview.src = '';
  elements.dashboardScreen.containerPreview.classList.add('hidden');
  elements.dashboardScreen.tabUpload.parentElement.style.display = 'flex'; // show tabs back
  
  // Return to active tab
  if (elements.dashboardScreen.tabUpload.classList.contains('active')) {
    elements.dashboardScreen.containerUpload.classList.add('active');
  } else {
    elements.dashboardScreen.containerCamera.classList.add('active');
  }
});

// Camera Functionality
elements.dashboardScreen.btnStartCamera.addEventListener('click', async () => {
  try {
    const video = elements.dashboardScreen.cameraStream;
    const mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
      audio: false
    });
    state.stream = mediaStream;
    video.srcObject = mediaStream;
    video.parentElement.querySelector('.camera-placeholder').style.display = 'none';
    elements.dashboardScreen.btnStartCamera.classList.add('hidden');
    elements.dashboardScreen.btnCapture.classList.remove('hidden');
  } catch (err) {
    console.error("Camera access error:", err);
    alert("Unable to access camera. Please upload an image instead.");
  }
});

elements.dashboardScreen.btnCapture.addEventListener('click', () => {
  const video = elements.dashboardScreen.cameraStream;
  if (!state.stream) return;

  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth || 640;
  canvas.height = video.videoHeight || 480;
  
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  
  const dataUrl = canvas.toDataURL('image/jpeg');
  state.currentImageBase64 = dataUrl;
  displayPreview(dataUrl);
});

function stopCameraStream() {
  if (state.stream) {
    state.stream.getTracks().forEach(track => track.stop());
    state.stream = null;
  }
  elements.dashboardScreen.cameraStream.srcObject = null;
  elements.dashboardScreen.cameraStream.parentElement.querySelector('.camera-placeholder').style.display = 'flex';
  elements.dashboardScreen.btnStartCamera.classList.remove('hidden');
  elements.dashboardScreen.btnCapture.classList.add('hidden');
}

/* ==========================================================================
   Taste Preferences Selection
   ========================================================================== */
function setupPillSelectors() {
  // Cuisine selector
  elements.dashboardScreen.cuisineSelector.addEventListener('click', (e) => {
    const option = e.target.closest('.pill-option');
    if (!option) return;
    elements.dashboardScreen.cuisineSelector.querySelectorAll('.pill-option').forEach(btn => btn.classList.remove('active'));
    option.classList.add('active');
    state.cuisine = option.dataset.value;
  });

  // Spice Selector
  elements.dashboardScreen.spiceSelector.addEventListener('click', (e) => {
    const option = e.target.closest('.pill-option');
    if (!option) return;
    elements.dashboardScreen.spiceSelector.querySelectorAll('.pill-option').forEach(btn => btn.classList.remove('active'));
    option.classList.add('active');
    state.spiceLevel = option.dataset.value;
  });

  // Diet Preference Selector
  elements.dashboardScreen.dietSelector.addEventListener('click', (e) => {
    const option = e.target.closest('.pill-option');
    if (!option) return;
    elements.dashboardScreen.dietSelector.querySelectorAll('.pill-option').forEach(btn => btn.classList.remove('active'));
    option.classList.add('active');
    state.dietPreference = option.dataset.value;
  });

  // Morning drink toggle
  elements.dashboardScreen.toggleMorningDrink.addEventListener('change', (e) => {
    state.includeMorningDrink = e.target.checked;
  });

  // Healthy mode toggle
  elements.dashboardScreen.toggleHealthyMode.addEventListener('change', (e) => {
    state.healthyMode = e.target.checked;
  });
}

setupPillSelectors();

/* ==========================================================================
   Recipe Generation via Gemini API
   ========================================================================== */
elements.dashboardScreen.btnCook.addEventListener('click', async () => {
  if (!state.currentImageBase64) {
    elements.dashboardScreen.validationWarning.classList.remove('hidden');
    elements.dashboardScreen.validationWarning.scrollIntoView({ behavior: 'smooth' });
    return;
  }
  elements.dashboardScreen.validationWarning.classList.add('hidden');
  
  // Show Loading View
  showScreen('loading');
  updateLoadingStatus();

  try {
    const data = await fetchRecipeFromGemini();
    presentDishOptions(data);
  } catch (err) {
    console.error("Gemini API Recipe generation error:", err);
    alert("Chef ran into an issue finding recipe recommendations. Please check your image, or make sure your Gemini API key is valid.");
    showScreen('dashboard');
  }
});

// Periodic progress text updates on loading page
function updateLoadingStatus() {
  const messages = [
    "Analyzing refrigerator contents...",
    "Searching local ingredients...",
    "Filtering for 10-minute prep recipes...",
    "Tailoring to taste preferences...",
    "Perfecting cooking steps..."
  ];
  let index = 0;
  elements.loadingScreen.status.innerText = messages[0];
  
  const interval = setInterval(() => {
    if (!elements.screens.loading.classList.contains('active')) {
      clearInterval(interval);
      return;
    }
    index = (index + 1) % messages.length;
    elements.loadingScreen.status.innerText = messages[index];
  }, 3500);
}

// Convert data URL base64 representation to raw base64 string
function extractRawBase64(dataUrl) {
  const parts = dataUrl.split(',');
  return parts[1] || parts[0];
}

function getMimeType(dataUrl) {
  const match = dataUrl.match(/data:(.*?);base64/);
  return match ? match[1] : 'image/jpeg';
}

async function fetchRecipeFromGemini(revisedIngredients = null) {
  // Use the user-selected Gemini model for multimodal input and quick responses.
  const modelName = state.model;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${state.apiKey}`;

  let contentsPayload = [];

  // ---- Shared preference lines (reused by both prompt variants) ----
  const dietText = state.dietPreference === 'veg'
    ? 'Vegetarian only (no meat, no fish, no eggs)'
    : state.dietPreference === 'non-veg'
      ? 'Non-Vegetarian (can include meat, fish, eggs)'
      : 'Any (no restriction)';

  // Bias strongly toward Indian dishes, especially when cuisine is "Any".
  const cuisineText = state.cuisine === 'indian'
    ? 'Indian cuisine only — an authentic, popular Indian dish.'
    : state.cuisine === 'continental'
      ? 'Continental cuisine, but you may give it a subtle Indian twist if it suits the ingredients.'
      : 'Any cuisine — but STRONGLY PREFER a popular, authentic Indian dish (e.g. bhurji, poha, chilla, upma, sabzi, dal, raita-based bowls) whenever the available ingredients allow.';

  const healthyText = state.healthyMode
    ? `ON — The dish MUST be HIGH-PROTEIN, wholesome and well-balanced. Maximize protein using ingredients such as paneer, eggs, dals/lentils, chickpeas, rajma, tofu, curd/yogurt, sprouts, soya, nuts, or lean chicken/fish. Prefer lighter cooking (minimal oil, no deep-frying; favor sauté, steam, boil, or grill). ALWAYS populate the "nutrition" field with realistic per-serving estimates.`
    : 'OFF — Populate "nutrition" with best-effort estimates but no special dietary constraint.';

  // JSON schema shared by both prompts. Returns MULTIPLE candidate dishes so the
  // user can pick one from a popup before landing on the full recipe page.
  const schemaText = `{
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

  if (revisedIngredients) {
    // If the user modified the ingredients text list, run a text-only prompt to generate a new recipe.
    const promptText = `You are a professional chef. The user has corrected the available ingredients in their fridge.

    Revised Available Ingredients: ${revisedIngredients.join(', ')}
    Cuisine Preference: ${cuisineText}
    Taste/Spice Profile: ${state.spiceLevel}
    Diet Preference: ${dietText}
    Healthy Mode: ${healthyText}
    Include Morning Drink (e.g. smoothie/juice): ${state.includeMorningDrink ? "YES" : "NO"}

    Using these, suggest 3 to 5 DIFFERENT delicious dishes that can each be prepared in exactly 10 minutes or less (quick recipes) using only the available ingredients (you can assume basic pantry staples like oil, salt, water, basic spices are available). Fill in EVERY field for each dish.
    If Include Morning Drink is YES, include a quick pairing morning_drink for each dish. If NO, set each dish's morning_drink to null.

    Respond ONLY with a JSON object in this exact schema (no markdown formatting, no backticks, no wrap text, just pure JSON):
    ${schemaText}`;

    contentsPayload = [{ parts: [{ text: promptText }] }];
  } else {
    // Multimodal prompt (image + text)
    const promptText = `You are a professional chef. Analyze this image of a refrigerator interior and list the food items detected.

    Cuisine Preference: ${cuisineText}
    Taste/Spice Profile: ${state.spiceLevel}
    Diet Preference: ${dietText}
    Healthy Mode: ${healthyText}
    Include Morning Drink (smoothie/shake/juice): ${state.includeMorningDrink ? "YES" : "NO"}

    Based on the detected items, suggest 3 to 5 DIFFERENT delicious dishes that can each be prepared in exactly 10 minutes or less (quick recipes) using the available ingredients (you can assume basic pantry staples like oil, salt, water, basic spices are available). Fill in EVERY field for each dish.

    If Include Morning Drink is YES, include a quick healthy morning_drink (like a smoothie or juice) for each dish. If NO, set each dish's morning_drink to null.

    Respond ONLY with a JSON object in this exact schema (no markdown formatting, no backticks, no wrap text, just pure JSON):
    ${schemaText}`;

    const rawBase64 = extractRawBase64(state.currentImageBase64);
    const mimeType = getMimeType(state.currentImageBase64);

    contentsPayload = [{
      parts: [
        { text: promptText },
        { inlineData: { mimeType: mimeType, data: rawBase64 } }
      ]
    }];
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: contentsPayload,
      generationConfig: {
        responseMimeType: "application/json"
      }
    })
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }

  const result = await response.json();
  const rawText = result.candidates[0].content.parts[0].text;
  
  // Clean text from any accidental backticks or whitespace
  const cleanJsonText = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
  return JSON.parse(cleanJsonText);
}

/* ==========================================================================
   Dish Picker Popup — choose among several possible dishes
   ========================================================================== */
function presentDishOptions(data) {
  // Store detected ingredients (from image or revised list) for the sidebar.
  if (data.detected_items && data.detected_items.length) {
    state.detectedIngredients = data.detected_items;
  }

  // Normalize: support both the new "dishes" array and a legacy single "recipe".
  let dishes = Array.isArray(data.dishes) ? data.dishes : [];
  if (!dishes.length && data.recipe) {
    dishes = [Object.assign({}, data.recipe, {
      nutrition: data.nutrition,
      morning_drink: data.morning_drink
    })];
  }
  state.dishOptions = dishes;

  if (!dishes.length) {
    alert("Chef couldn't find any dishes for these ingredients. Try a different photo or edit the ingredients.");
    showScreen('dashboard');
    return;
  }

  // Build the option cards.
  const list = elements.dishModal.list;
  list.innerHTML = '';
  dishes.forEach((dish, index) => {
    const proteinTag = (state.healthyMode && dish.nutrition && dish.nutrition.protein)
      ? `<span class="dish-tag dish-tag-protein"><i class="fa-solid fa-dumbbell"></i> ${dish.nutrition.protein} protein</span>`
      : '';
    const cuisineTag = dish.cuisine
      ? `<span class="dish-tag"><i class="fa-solid fa-earth-asia"></i> ${dish.cuisine}</span>`
      : '';
    const totalTime = `${dish.prep_time || ''}${dish.prep_time && dish.cook_time ? ' + ' : ''}${dish.cook_time || ''}`.trim();

    const card = document.createElement('button');
    card.className = 'dish-option-card';
    card.dataset.index = index;
    card.innerHTML = `
      <div class="dish-option-head">
        <span class="dish-index">${index + 1}</span>
        <h3>${dish.title || 'Quick Dish'}</h3>
      </div>
      <p class="dish-option-desc">${dish.description || ''}</p>
      <div class="dish-option-tags">
        ${totalTime ? `<span class="dish-tag"><i class="fa-regular fa-clock"></i> ${totalTime}</span>` : ''}
        ${cuisineTag}
        ${proteinTag}
      </div>
      <span class="dish-option-cta">View recipe <i class="fa-solid fa-arrow-right"></i></span>
    `;
    list.appendChild(card);
  });

  showDishModal();
}

function showDishModal() {
  elements.dishModal.overlay.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function hideDishModal() {
  elements.dishModal.overlay.classList.add('hidden');
  document.body.style.overflow = '';
}

function selectDish(index) {
  const dish = state.dishOptions[index];
  if (!dish) return;

  const recipeData = {
    detected_items: state.detectedIngredients,
    recipe: dish,
    nutrition: dish.nutrition,
    morning_drink: dish.morning_drink
  };

  hideDishModal();
  renderRecipePage(recipeData);
  showScreen('recipe');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Dish picker event bindings
elements.dishModal.list.addEventListener('click', (e) => {
  const card = e.target.closest('.dish-option-card');
  if (card) selectDish(parseInt(card.dataset.index, 10));
});

elements.dishModal.btnClose.addEventListener('click', () => {
  hideDishModal();
  showScreen('dashboard');
});

elements.dishModal.overlay.addEventListener('click', (e) => {
  // Close when clicking the dimmed backdrop (but not the card itself).
  if (e.target === elements.dishModal.overlay) {
    hideDishModal();
    showScreen('dashboard');
  }
});

/* ==========================================================================
   Recipe Page Rendering
   ========================================================================== */
function renderRecipePage(data) {
  state.recipeReady = true;
  // Update state with detected ingredients
  if (data.detected_items && data.detected_items.length) {
    state.detectedIngredients = data.detected_items;
  }
  
  // Render ingredients chips in sidebar
  renderIngredientsChips();
  
  // Main Recipe Details
  const recipe = data.recipe;
  elements.recipeScreen.recipeTitle.innerText = recipe.title || 'Quick Dish';
  elements.recipeScreen.recipeDesc.innerText = recipe.description || '';
  elements.recipeScreen.timePrep.innerText = recipe.prep_time || '3 mins';
  elements.recipeScreen.timeCook.innerText = recipe.cook_time || '7 mins';

  // Parse total time for timer (usually 10 mins)
  // Default to 10 minutes, but match if the recipe suggests something else.
  state.timerSecondsRemaining = 600;
  state.timerTotalSeconds = 600;
  resetTimer();

  // Ingredients checklist
  elements.recipeScreen.recipeIngredients.innerHTML = '';
  recipe.ingredients.forEach(ingredient => {
    const li = document.createElement('li');
    li.innerText = ingredient;
    li.addEventListener('click', () => li.classList.toggle('checked'));
    elements.recipeScreen.recipeIngredients.appendChild(li);
  });

  // Steps list
  elements.recipeScreen.recipeSteps.innerHTML = '';
  recipe.steps.forEach(step => {
    const li = document.createElement('li');
    li.innerText = step;
    li.addEventListener('click', () => li.classList.toggle('completed'));
    elements.recipeScreen.recipeSteps.appendChild(li);
  });

  // Nutrition & Health section (shown for Healthy Mode or whenever nutrition data exists)
  renderNutrition(data.nutrition);

  // Diet Badge
  const badge = elements.recipeScreen.badgeDiet;
  if (state.dietPreference === 'veg') {
    badge.innerHTML = '<span class="diet-dot dot-veg"></span> Vegetarian';
    badge.className = 'badge badge-diet';
  } else if (state.dietPreference === 'non-veg') {
    badge.innerHTML = '<span class="diet-dot dot-nonveg"></span> Non-Vegetarian';
    badge.className = 'badge badge-diet nonveg';
  } else {
    badge.innerHTML = '<i class="fa-solid fa-bowl-food"></i> Any Diet';
    badge.className = 'badge badge-diet';
    badge.style.backgroundColor = 'var(--bg-cream-dark)';
    badge.style.color = 'var(--neutral-charcoal)';
  }

  // Track title for the "Elaborate Steps" feature
  state.lastRecipeTitle = recipe.title || 'quick recipe';

  // Reset elaborate button
  const elaborateBtn = elements.recipeScreen.btnElaborateSteps;
  elaborateBtn.innerHTML = '<i class="fa-solid fa-magnifying-glass-plus"></i> Elaborate Steps';
  elaborateBtn.disabled = false;

  // Optional Morning Drink Section
  if (state.includeMorningDrink && data.morning_drink && data.morning_drink.title) {
    const drink = data.morning_drink;
    elements.recipeScreen.drinkTitle.innerText = drink.title;
    elements.recipeScreen.cardMorningDrink.classList.remove('hidden');

    elements.recipeScreen.drinkIngredients.innerHTML = '';
    drink.ingredients.forEach(ing => {
      const li = document.createElement('li');
      li.innerText = ing;
      li.addEventListener('click', () => li.classList.toggle('checked'));
      elements.recipeScreen.drinkIngredients.appendChild(li);
    });

    elements.recipeScreen.drinkSteps.innerHTML = '';
    drink.steps.forEach(st => {
      const li = document.createElement('li');
      li.innerText = st;
      li.addEventListener('click', () => li.classList.toggle('completed'));
      elements.recipeScreen.drinkSteps.appendChild(li);
    });
  } else {
    elements.recipeScreen.cardMorningDrink.classList.add('hidden');
  }
}

/* ==========================================================================
   Nutrition & Health Rendering (Healthy Mode)
   ========================================================================== */
function renderNutrition(nutrition) {
  const badge = elements.recipeScreen.badgeHealth;
  const section = elements.recipeScreen.sectionNutrition;
  const grid = elements.recipeScreen.nutritionGrid;
  const note = elements.recipeScreen.healthNoteText;

  // Show the "High-Protein" badge only when the user opted into Healthy Mode.
  badge.classList.toggle('hidden', !state.healthyMode);

  if (!nutrition || (!nutrition.protein && !nutrition.calories && !nutrition.carbs && !nutrition.health_note)) {
    section.classList.add('hidden');
    return;
  }

  const stats = [
    { icon: 'fa-dumbbell', label: 'Protein', value: nutrition.protein, accent: 'protein' },
    { icon: 'fa-fire-flame-curved', label: 'Calories', value: nutrition.calories, accent: 'calories' },
    { icon: 'fa-wheat-awn', label: 'Carbs', value: nutrition.carbs, accent: 'carbs' }
  ].filter(s => s.value);

  grid.innerHTML = '';
  stats.forEach(s => {
    const tile = document.createElement('div');
    tile.className = `nutrition-tile nutrition-${s.accent}`;
    tile.innerHTML = `
      <i class="fa-solid ${s.icon}"></i>
      <div class="nutrition-value">${s.value}</div>
      <div class="nutrition-label">${s.label}</div>
    `;
    grid.appendChild(tile);
  });

  note.innerText = nutrition.health_note || '';
  note.classList.toggle('hidden', !nutrition.health_note);
  section.classList.remove('hidden');
}

/* ==========================================================================
   Elaborate Steps Feature
   ========================================================================== */
elements.recipeScreen.btnElaborateSteps.addEventListener('click', async () => {
  const btn = elements.recipeScreen.btnElaborateSteps;
  const stepsList = elements.recipeScreen.recipeSteps;

  // Get current steps
  const currentSteps = Array.from(stepsList.querySelectorAll('li')).map(li => li.innerText);
  if (!currentSteps.length) return;

  btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Elaborating...';
  btn.disabled = true;
  stepsList.classList.add('elaborate-loading');

  try {
    const modelName = state.model;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${state.apiKey}`;

    const promptText = `You are a professional chef. The user is cooking "${state.lastRecipeTitle}". They need MORE DETAILED step-by-step instructions.
    
    Here are the current brief steps:
    ${currentSteps.map((s, i) => `${i + 1}. ${s}`).join('\n')}
    
    Please elaborate each step with more detail: specific temperatures, exact timing, visual cues to look for, and helpful tips. Keep the same number of steps but make each one 2-3 sentences long.
    
    Respond ONLY with a JSON object (no markdown, no backticks):
    { "detailed_steps": ["Detailed step 1...", "Detailed step 2..."] }`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: { responseMimeType: 'application/json' }
      })
    });

    if (!response.ok) throw new Error('API error');

    const result = await response.json();
    const rawText = result.candidates[0].content.parts[0].text;
    const cleanJson = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);

    // Re-render steps with elaborated content
    stepsList.innerHTML = '';
    parsed.detailed_steps.forEach(step => {
      const li = document.createElement('li');
      li.innerText = step;
      li.addEventListener('click', () => li.classList.toggle('completed'));
      stepsList.appendChild(li);
    });

    btn.innerHTML = '<i class="fa-solid fa-check"></i> Steps Elaborated';
    btn.disabled = true;
  } catch (err) {
    console.error('Elaborate steps failed:', err);
    btn.innerHTML = '<i class="fa-solid fa-magnifying-glass-plus"></i> Elaborate Steps';
    btn.disabled = false;
    alert('Failed to elaborate steps. Please try again.');
  }

  stepsList.classList.remove('elaborate-loading');
});

// Rendering Sidebar Ingredient Chips
function renderIngredientsChips() {
  const container = elements.recipeScreen.detectedChips;
  container.innerHTML = '';

  state.detectedIngredients.forEach((item, index) => {
    const chip = document.createElement('div');
    chip.className = 'ingredient-chip';
    chip.innerHTML = `
      <span>${item}</span>
      <i class="fa-solid fa-circle-xmark remove-chip" data-index="${index}"></i>
    `;
    container.appendChild(chip);
  });
}

// Removing ingredients from list
elements.recipeScreen.detectedChips.addEventListener('click', (e) => {
  if (e.target.classList.contains('remove-chip')) {
    const index = parseInt(e.target.dataset.index);
    state.detectedIngredients.splice(index, 1);
    renderIngredientsChips();
  }
});

// Edit Ingredients Area Toggles
elements.recipeScreen.btnEditIngredients.addEventListener('click', () => {
  elements.recipeScreen.editIngredientsArea.classList.toggle('hidden');
});

elements.recipeScreen.btnAddIngredient.addEventListener('click', () => {
  const input = elements.recipeScreen.inputNewIngredient;
  const val = input.value.trim();
  if (val) {
    state.detectedIngredients.push(val);
    renderIngredientsChips();
    input.value = '';
  }
});

elements.recipeScreen.inputNewIngredient.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    elements.recipeScreen.btnAddIngredient.click();
  }
});

// Re-generate recipe based on adjusted ingredient list
elements.recipeScreen.btnSaveIngredients.addEventListener('click', async () => {
  elements.recipeScreen.editIngredientsArea.classList.add('hidden');
  
  showScreen('loading');
  elements.loadingScreen.status.innerText = "Re-crafting recipe with updated ingredients...";
  
  try {
    const updatedData = await fetchRecipeFromGemini(state.detectedIngredients);
    presentDishOptions(updatedData);
  } catch (err) {
    console.error("Failed to update recipe:", err);
    alert("Chef failed to adjust the recipe. Restoring previous results.");
    showScreen('recipe');
  }
});

/* ==========================================================================
   Cooking Timer Code
   ========================================================================== */
function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function updateTimerProgressRing() {
  const offset = TIMER_CIRCUMFERENCE * (1 - (state.timerSecondsRemaining / state.timerTotalSeconds));
  elements.recipeScreen.timerProgress.style.strokeDashoffset = offset;

  // Visual cues based on remaining time
  const percent = state.timerSecondsRemaining / state.timerTotalSeconds;
  elements.recipeScreen.timerProgress.className.baseVal = "timer-fg-circle";
  if (percent <= 0.1) {
    elements.recipeScreen.timerProgress.classList.add('danger');
  } else if (percent <= 0.3) {
    elements.recipeScreen.timerProgress.classList.add('warning');
  }
}

function startTimer() {
  if (state.timerInterval) return;
  state.timerIsRunning = true;
  elements.recipeScreen.btnTimerToggle.innerHTML = `<i class="fa-solid fa-pause"></i> <span>Pause</span>`;
  elements.recipeScreen.btnTimerToggle.className = "btn btn-primary";

  state.timerInterval = setInterval(() => {
    if (state.timerSecondsRemaining > 0) {
      state.timerSecondsRemaining--;
      elements.recipeScreen.countdownText.innerText = formatTime(state.timerSecondsRemaining);
      updateTimerProgressRing();
      
      // Gentle ticking noise in final 10 seconds
      if (state.timerSecondsRemaining <= 10 && state.timerSecondsRemaining > 0) {
        playTickSound();
      }
    } else {
      triggerTimerAlert();
    }
  }, 1000);
}

function pauseTimer() {
  if (!state.timerInterval) return;
  clearInterval(state.timerInterval);
  state.timerInterval = null;
  state.timerIsRunning = false;
  elements.recipeScreen.btnTimerToggle.innerHTML = `<i class="fa-solid fa-play"></i> <span>Resume</span>`;
  elements.recipeScreen.btnTimerToggle.className = "btn btn-secondary";
}

function resetTimer() {
  pauseTimer();
  state.timerSecondsRemaining = state.timerTotalSeconds;
  elements.recipeScreen.countdownText.innerText = formatTime(state.timerSecondsRemaining);
  updateTimerProgressRing();
  elements.recipeScreen.btnTimerToggle.innerHTML = `<i class="fa-solid fa-play"></i> <span>Start</span>`;
  elements.recipeScreen.btnTimerToggle.className = "btn btn-secondary";
}

function playTickSound() {
  // Short synth tick using Web Audio API
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.06);
  } catch (e) {
    console.log("Audio tick skipped");
  }
}

function triggerTimerAlert() {
  pauseTimer();
  elements.recipeScreen.countdownText.innerText = "00:00";
  elements.recipeScreen.timerProgress.style.strokeDashoffset = TIMER_CIRCUMFERENCE;
  
  // Play sound
  elements.recipeScreen.audioAlert.play().catch(err => console.log("Audio alert blocked by browser autoplay rules"));
  
  // Add pulsing alert styling
  elements.recipeScreen.countdownText.style.color = 'var(--error)';
  elements.recipeScreen.countdownText.style.animation = 'heartbeat 1s ease-in-out infinite';

  alert("🔔 10 minutes are up! Time to plate your dish!");

  // Reset text color animations on timer interaction
  setTimeout(() => {
    elements.recipeScreen.countdownText.style.color = '';
    elements.recipeScreen.countdownText.style.animation = '';
  }, 10000);
}

// Timer Controls Bindings
elements.recipeScreen.btnTimerToggle.addEventListener('click', () => {
  if (state.timerIsRunning) {
    pauseTimer();
  } else {
    startTimer();
  }
});

elements.recipeScreen.btnTimerReset.addEventListener('click', () => {
  resetTimer();
});

// App flow back-navigation
elements.recipeScreen.btnStartOver.addEventListener('click', () => {
  // Clear file uploads and reset back to dashboard
  state.currentImageBase64 = '';
  elements.dashboardScreen.imagePreview.src = '';
  elements.dashboardScreen.containerPreview.classList.add('hidden');
  elements.dashboardScreen.tabUpload.parentElement.style.display = 'flex';
  
  if (elements.dashboardScreen.tabUpload.classList.contains('active')) {
    elements.dashboardScreen.containerUpload.classList.add('active');
  } else {
    elements.dashboardScreen.containerCamera.classList.add('active');
  }

  resetTimer();
  showScreen('dashboard');
});

// Change preferences & search again — keeps the current photo so the user can
// tweak cuisine / spice / diet / healthy mode and regenerate.
elements.recipeScreen.btnChangePrefs.addEventListener('click', () => {
  resetTimer();
  showScreen('dashboard');
  // Bring the preferences panel into view for quick adjustments.
  const prefCard = document.querySelector('.preference-card');
  if (prefCard) prefCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

/* ==========================================================================
   Boot Application
   ========================================================================== */
initApp();
