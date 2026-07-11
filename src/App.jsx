import { useCallback, useEffect, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import LandingScreen from './components/screens/LandingScreen.jsx';
import ApiKeyScreen from './components/screens/ApiKeyScreen.jsx';
import DashboardScreen from './components/screens/DashboardScreen.jsx';
import LoadingScreen from './components/screens/LoadingScreen.jsx';
import RecipeScreen from './components/screens/RecipeScreen.jsx';
import MakeMealScreen from './components/screens/MakeMealScreen.jsx';
import DishModal from './components/DishModal.jsx';
import { useTheme } from './hooks/useTheme.js';
import { fetchDishes, fetchDishesByName, elaborateSteps as apiElaborate, normalizeDishes, DEFAULT_MODEL } from './lib/gemini.js';

const SCREEN_HASH = { landing: '#home', apiKey: '#setup', dashboard: '#scan', recipe: '#recipe', makeMeal: '#make' };
const HASH_SCREEN = { '#home': 'landing', '#setup': 'apiKey', '#scan': 'dashboard', '#recipe': 'recipe', '#make': 'makeMeal' };
const GATED = new Set(['dashboard', 'makeMeal']); // require an API key

export default function App() {
  const { theme, toggle } = useTheme();

  const [apiKey, setApiKey] = useState(() => localStorage.getItem('fridge_chef_gemini_key') || '');
  const [model, setModel] = useState(() => localStorage.getItem('fridge_chef_gemini_model') || DEFAULT_MODEL);

  const [screen, setScreen] = useState(() => {
    const fromHash = HASH_SCREEN[window.location.hash];
    if (!fromHash) return 'landing';
    if (GATED.has(fromHash) && !localStorage.getItem('fridge_chef_gemini_key')) return 'landing';
    if (fromHash === 'recipe') return 'landing';
    return fromHash;
  });

  const pendingAfterKey = useRef('dashboard');

  const [prefs, setPrefs] = useState({ cuisine: 'any', spice: 'mild', diet: 'any', morningDrink: false, healthy: false });
  const [image, setImage] = useState('');
  const [detected, setDetected] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [recipeData, setRecipeData] = useState(null);

  // Central navigation with API-key gating + history push.
  const navTo = useCallback((next, push = true) => {
    let target = next;
    if (GATED.has(target) && !apiKey) {
      pendingAfterKey.current = target;
      target = 'apiKey';
    }
    setShowModal(false);
    setScreen(target);
    const hash = SCREEN_HASH[target];
    if (hash && window.location.hash !== hash) {
      if (push) window.history.pushState({ screen: target }, '', hash);
      else window.history.replaceState({ screen: target }, '', hash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [apiKey]);

  // Sync the initial hash on first mount.
  useEffect(() => {
    const hash = SCREEN_HASH[screen];
    if (hash && window.location.hash !== hash) window.history.replaceState({ screen }, '', hash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Browser Back / Forward.
  useEffect(() => {
    const onPop = (e) => {
      let next = (e.state && e.state.screen) || HASH_SCREEN[window.location.hash] || 'landing';
      if (GATED.has(next) && !apiKey) next = 'landing';
      if (next === 'recipe' && !recipeData) next = apiKey ? 'dashboard' : 'landing';
      setShowModal(false);
      setScreen(next);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [apiKey, recipeData]);

  const handleSavedKey = (key, chosenModel) => {
    setApiKey(key);
    setModel(chosenModel);
    localStorage.setItem('fridge_chef_gemini_key', key);
    localStorage.setItem('fridge_chef_gemini_model', chosenModel);
    const dest = pendingAfterKey.current || 'dashboard';
    pendingAfterKey.current = 'dashboard';
    // apiKey state updates async, so push directly (dest is dashboard here).
    setShowModal(false);
    setScreen(dest);
    const hash = SCREEN_HASH[dest];
    if (hash && window.location.hash !== hash) window.history.pushState({ screen: dest }, '', hash);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChangeKey = () => {
    pendingAfterKey.current = screen !== 'apiKey' ? screen : 'dashboard';
    navTo('apiKey');
  };

  const runFetch = async (revisedIngredients = null) => {
    setScreen('loading');
    if (window.location.hash !== SCREEN_HASH.dashboard) {
      window.history.replaceState({ screen: 'dashboard' }, '', SCREEN_HASH.dashboard);
    }
    try {
      const data = await fetchDishes({
        apiKey,
        model,
        prefs,
        imageDataUrl: revisedIngredients ? null : image,
        revisedIngredients,
      });
      if (data.detected_items?.length) setDetected(data.detected_items);
      const list = normalizeDishes(data);
      if (!list.length) {
        alert("Chef couldn't find any dishes for these ingredients. Try a different photo or edit the ingredients.");
        setScreen('dashboard');
        return;
      }
      setDishes(list);
      setShowModal(true);
    } catch (err) {
      console.error('Gemini recipe generation error:', err);
      alert('Chef ran into an issue. Please check your image, or make sure your API key and selected model are valid.');
      setScreen('dashboard');
    }
  };

  const runFetchByName = async (dishName) => {
    setScreen('loading');
    if (window.location.hash !== SCREEN_HASH.makeMeal) {
      window.history.replaceState({ screen: 'makeMeal' }, '', SCREEN_HASH.makeMeal);
    }
    try {
      const data = await fetchDishesByName({ apiKey, model, prefs, dishName });
      setDetected(data.detected_items?.length ? data.detected_items : []);
      const list = normalizeDishes(data);
      if (!list.length) {
        alert("Chef couldn't come up with that dish. Try rephrasing or another dish.");
        setScreen('makeMeal');
        return;
      }
      setDishes(list);
      setShowModal(true);
    } catch (err) {
      console.error('Make-your-own-meal error:', err);
      alert('Chef ran into an issue. Please check your API key and selected model, then try again.');
      setScreen('makeMeal');
    }
  };

  const selectDish = (dish) => {
    setRecipeData({ detected_items: detected, recipe: dish, nutrition: dish.nutrition, morning_drink: dish.morning_drink });
    setShowModal(false);
    navTo('recipe');
  };

  const handleElaborate = (steps) =>
    apiElaborate({ apiKey, model, title: recipeData?.recipe?.title || 'quick dish', steps });

  return (
    <>
      <div className="app-container">
        <Header
          theme={theme}
          onToggleTheme={toggle}
          onHome={() => navTo('landing')}
          onChangeKey={handleChangeKey}
        />

        {screen === 'landing' && (
          <LandingScreen onStart={() => navTo('dashboard')} onMakeMeal={() => navTo('makeMeal')} />
        )}

        {screen === 'apiKey' && (
          <ApiKeyScreen
            initialKey={apiKey}
            initialModel={model}
            onBack={() => navTo('landing')}
            onSaved={handleSavedKey}
          />
        )}

        {screen === 'dashboard' && (
          <DashboardScreen
            prefs={prefs}
            setPrefs={setPrefs}
            image={image}
            setImage={setImage}
            onBack={() => navTo('landing')}
            onCook={() => runFetch(null)}
            onMakeMeal={() => navTo('makeMeal')}
          />
        )}

        {screen === 'makeMeal' && (
          <MakeMealScreen
            prefs={prefs}
            setPrefs={setPrefs}
            onBack={() => navTo('landing')}
            onGenerate={runFetchByName}
          />
        )}

        {screen === 'loading' && <LoadingScreen />}

        {screen === 'recipe' && recipeData && (
          <RecipeScreen
            key={recipeData.recipe.title}
            data={recipeData}
            prefs={prefs}
            detected={detected}
            setDetected={setDetected}
            onBack={() => navTo('dashboard')}
            onChangePrefs={() => navTo('dashboard')}
            onStartOver={() => { setImage(''); navTo('dashboard'); }}
            onElaborate={handleElaborate}
            onRegenerate={(ings) => runFetch(ings)}
          />
        )}
      </div>

      {showModal && (
        <DishModal
          dishes={dishes}
          healthy={prefs.healthy}
          onSelect={selectDish}
          onClose={() => navTo('dashboard')}
        />
      )}
    </>
  );
}
