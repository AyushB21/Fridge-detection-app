import { useState } from 'react';
import { useTimer } from '../../hooks/useTimer.js';

function Checklist({ items, checked, onToggle, done, completed, onComplete, ordered }) {
  const Tag = ordered ? 'ol' : 'ul';
  return (
    <Tag className={ordered ? 'recipe-steps-list' : 'recipe-checklist'}>
      {items.map((item, i) => (
        <li
          key={i}
          className={ordered ? (completed[i] ? 'completed' : '') : (checked[i] ? 'checked' : '')}
          onClick={() => (ordered ? onComplete(i) : onToggle(i))}
        >
          {item}
        </li>
      ))}
    </Tag>
  );
}

export default function RecipeScreen({ data, prefs, detected, setDetected, onBack, onChangePrefs, onStartOver, onElaborate, onRegenerate }) {
  const recipe = data.recipe;
  const nutrition = data.nutrition;
  const drink = data.morning_drink;

  const timer = useTimer(600);

  const [steps, setSteps] = useState(recipe.steps || []);
  const [ingChecked, setIngChecked] = useState({});
  const [stepDone, setStepDone] = useState({});
  const [drinkChecked, setDrinkChecked] = useState({});
  const [drinkDone, setDrinkDone] = useState({});
  const [showEdit, setShowEdit] = useState(false);
  const [newIng, setNewIng] = useState('');
  const [elaborating, setElaborating] = useState(false);
  const [elaborated, setElaborated] = useState(false);

  const toggle = (setter) => (i) => setter((m) => ({ ...m, [i]: !m[i] }));

  const doElaborate = async () => {
    setElaborating(true);
    try {
      const detailed = await onElaborate(steps);
      if (detailed?.length) {
        setSteps(detailed);
        setStepDone({});
        setElaborated(true);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to elaborate steps. Please try again.');
    }
    setElaborating(false);
  };

  const addIngredient = () => {
    const v = newIng.trim();
    if (!v) return;
    setDetected([...detected, v]);
    setNewIng('');
  };

  const showHealthBadge = prefs.healthy;
  const hasNutrition = nutrition && (nutrition.protein || nutrition.calories || nutrition.carbs || nutrition.health_note);

  const stats = hasNutrition
    ? [
        { icon: 'fa-dumbbell', label: 'Protein', value: nutrition.protein, accent: 'protein' },
        { icon: 'fa-fire-flame-curved', label: 'Calories', value: nutrition.calories, accent: 'calories' },
        { icon: 'fa-wheat-awn', label: 'Carbs', value: nutrition.carbs, accent: 'carbs' },
      ].filter((s) => s.value)
    : [];

  let dietBadge;
  if (prefs.diet === 'veg') {
    dietBadge = <span className="badge badge-diet"><span className="diet-dot dot-veg"></span> Vegetarian</span>;
  } else if (prefs.diet === 'non-veg') {
    dietBadge = <span className="badge badge-diet nonveg"><span className="diet-dot dot-nonveg"></span> Non-Vegetarian</span>;
  } else {
    dietBadge = (
      <span className="badge badge-diet" style={{ backgroundColor: 'var(--bg-cream-dark)', color: 'var(--neutral-charcoal)' }}>
        <i className="fa-solid fa-bowl-food"></i> Any Diet
      </span>
    );
  }

  return (
    <section className="app-screen active">
      <div className="screen-topbar">
        <button className="btn-back" onClick={onBack}><i className="fa-solid fa-arrow-left"></i> Back to Scanner</button>
      </div>

      <div className="recipe-container-grid">
        {/* Sidebar */}
        <div className="recipe-sidebar-col">
          <div className="card timer-card text-center">
            <h3><i className="fa-regular fa-clock"></i> Cooking Timer</h3>
            <div className="timer-display-wrapper">
              <svg className="timer-progress-svg" viewBox="0 0 200 200">
                <circle className="timer-bg-circle" cx="100" cy="100" r="85"></circle>
                <circle
                  className={`timer-fg-circle ${timer.phase === 'danger' ? 'danger' : timer.phase === 'warning' ? 'warning' : ''}`}
                  cx="100" cy="100" r="85"
                  strokeDasharray={timer.circumference}
                  strokeDashoffset={timer.offset}
                ></circle>
              </svg>
              <div className="timer-time">{timer.display}</div>
            </div>
            <div className="timer-controls">
              <button className={`btn ${timer.isRunning ? 'btn-primary' : 'btn-secondary'}`} onClick={() => (timer.isRunning ? timer.pause() : timer.start())}>
                <i className={timer.isRunning ? 'fa-solid fa-pause' : 'fa-solid fa-play'}></i>
                <span>{timer.isRunning ? 'Pause' : timer.secondsLeft === 600 ? 'Start' : 'Resume'}</span>
              </button>
              <button className="btn btn-icon" title="Reset Timer" onClick={timer.reset}>
                <i className="fa-solid fa-rotate-left"></i>
              </button>
            </div>
            <audio ref={timer.alertRef} src="https://assets.mixkit.co/active_storage/sfx/2869/2869-84.wav" preload="auto"></audio>
          </div>

          <div className="card items-card">
            <div className="card-header-small">
              <h3><i className="fa-solid fa-basket-shopping"></i> {detected.length ? 'Items Needed' : 'Detected from Fridge'}</h3>
              <button className="btn-link" title="Edit list" onClick={() => setShowEdit((s) => !s)}>
                <i className="fa-solid fa-pen-to-square"></i> Edit
              </button>
            </div>
            <div className="card-body-small">
              <div className="ingredients-list-chips">
                {detected.map((item, i) => (
                  <div className="ingredient-chip" key={`${item}-${i}`}>
                    <span>{item}</span>
                    <i className="fa-solid fa-circle-xmark remove-chip" onClick={() => setDetected(detected.filter((_, idx) => idx !== i))}></i>
                  </div>
                ))}
                {!detected.length && <p className="subtitle">No items listed.</p>}
              </div>

              {showEdit && (
                <div className="edit-ingredients-wrapper">
                  <div className="edit-input-row">
                    <input
                      type="text"
                      placeholder="Add ingredient..."
                      value={newIng}
                      onChange={(e) => setNewIng(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addIngredient()}
                    />
                    <button className="btn btn-secondary" onClick={addIngredient}>Add</button>
                  </div>
                  <div className="edit-controls">
                    <button className="btn btn-primary btn-sm" onClick={() => { setShowEdit(false); onRegenerate(detected); }}>
                      Regenerate
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main */}
        <div className="recipe-main-col">
          <div className="card recipe-details-card">
            <div className="recipe-hero-info">
              <div className="badge-row">
                <span className="badge badge-primary"><i className="fa-solid fa-fire-burner"></i> 10-Minute Meal</span>
                {dietBadge}
                {showHealthBadge && <span className="badge badge-health"><i className="fa-solid fa-dumbbell"></i> High-Protein</span>}
              </div>
              <h2>{recipe.title || 'Quick Dish'}</h2>
              <p className="recipe-desc">{recipe.description || ''}</p>
              <div className="recipe-meta-row">
                <div className="meta-item"><i className="fa-solid fa-cubes"></i><span>Prep: <strong>{recipe.prep_time || '3 mins'}</strong></span></div>
                <div className="meta-item"><i className="fa-solid fa-utensils"></i><span>Cook: <strong>{recipe.cook_time || '7 mins'}</strong></span></div>
              </div>
            </div>

            <div className="recipe-body-content">
              <div className="recipe-section">
                <h3>Ingredients Needed</h3>
                <Checklist items={recipe.ingredients || []} checked={ingChecked} onToggle={toggle(setIngChecked)} />
              </div>

              <div className="recipe-section">
                <div className="section-header-row">
                  <h3>Step-by-Step Instructions</h3>
                  <button className="btn btn-sm btn-secondary" onClick={doElaborate} disabled={elaborating || elaborated}>
                    <i className={elaborating ? 'fa-solid fa-circle-notch fa-spin' : elaborated ? 'fa-solid fa-check' : 'fa-solid fa-magnifying-glass-plus'}></i>
                    {' '}{elaborating ? 'Elaborating...' : elaborated ? 'Steps Elaborated' : 'Elaborate Steps'}
                  </button>
                </div>
                <Checklist ordered items={steps} completed={stepDone} onComplete={toggle(setStepDone)} />
              </div>

              {hasNutrition && (
                <div className="recipe-section section-nutrition">
                  <h3><i className="fa-solid fa-heart-pulse"></i> Nutrition &amp; Health</h3>
                  <div className="nutrition-grid">
                    {stats.map((s) => (
                      <div className={`nutrition-tile nutrition-${s.accent}`} key={s.label}>
                        <i className={`fa-solid ${s.icon}`}></i>
                        <div className="nutrition-value">{s.value}</div>
                        <div className="nutrition-label">{s.label}</div>
                      </div>
                    ))}
                  </div>
                  {nutrition.health_note && <p className="health-note">{nutrition.health_note}</p>}
                </div>
              )}
            </div>
          </div>

          {prefs.morningDrink && drink && drink.title && (
            <div className="card recipe-details-card">
              <div className="recipe-hero-info drink-hero">
                <span className="badge badge-secondary"><i className="fa-solid fa-mug-hot"></i> Morning Pairing</span>
                <h2>{drink.title}</h2>
                <p className="recipe-desc">A quick and refreshing beverage to accompany your meal.</p>
              </div>
              <div className="recipe-body-content">
                <div className="recipe-section">
                  <h3>Drink Ingredients</h3>
                  <Checklist items={drink.ingredients || []} checked={drinkChecked} onToggle={toggle(setDrinkChecked)} />
                </div>
                <div className="recipe-section">
                  <h3>Preparation Steps</h3>
                  <Checklist ordered items={drink.steps || []} completed={drinkDone} onComplete={toggle(setDrinkDone)} />
                </div>
              </div>
            </div>
          )}

          <div className="recipe-action-footer">
            <button className="btn btn-primary btn-sm" onClick={onChangePrefs}>
              <i className="fa-solid fa-sliders"></i> Change Preferences &amp; Search Again
            </button>
            <button className="btn btn-secondary btn-sm" onClick={onStartOver}>
              <i className="fa-solid fa-arrow-rotate-left"></i> Try Another Dish
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
