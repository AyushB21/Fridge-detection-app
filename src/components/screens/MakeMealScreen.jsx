import { useState } from 'react';

const SUGGESTIONS = ['Paneer Butter Masala', 'Masala Omelette', 'Veg Fried Rice', 'Chicken Biryani', 'Poha', 'Grilled Cheese Sandwich'];

export default function MakeMealScreen({ prefs, setPrefs, onBack, onGenerate }) {
  const [text, setText] = useState('');

  const set = (kv) => setPrefs((p) => ({ ...p, ...kv }));

  const submit = () => {
    const dish = text.trim();
    if (!dish) return;
    onGenerate(dish);
  };

  return (
    <section className="app-screen active">
      <div className="screen-topbar">
        <button className="btn-back" onClick={onBack}><i className="fa-solid fa-arrow-left"></i> Back to Home</button>
      </div>

      <div className="card make-meal-card">
        <div className="card-header text-center">
          <div className="key-icon-wrapper make-meal-icon"><i className="fa-solid fa-comment-dots"></i></div>
          <h2>Make Your Own Meal</h2>
          <p className="subtitle">Tell the chef what you're craving — get the full ingredient list, prep time and steps.</p>
        </div>

        <div className="card-body">
          <div className="chat-window">
            <div className="chat-bubble chat-bot">
              <i className="fa-solid fa-wand-magic-sparkles"></i>
              <p>Hi! What dish would you like to cook today? Type any dish name and I'll give you the ingredients, timings and step-by-step recipe.</p>
            </div>
          </div>

          <div className="suggestion-chips">
            {SUGGESTIONS.map((s) => (
              <button key={s} className="suggestion-chip" onClick={() => setText(s)}>{s}</button>
            ))}
          </div>

          <div className="chat-composer">
            <input
              type="text"
              placeholder="e.g. Paneer Butter Masala"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
            />
            <button className="btn btn-primary" onClick={submit} disabled={!text.trim()}>
              <i className="fa-solid fa-paper-plane"></i> <span>Get Recipe</span>
            </button>
          </div>

          <div className="make-meal-prefs">
            <label className="mini-toggle">
              <input type="checkbox" checked={prefs.healthy} onChange={(e) => set({ healthy: e.target.checked })} />
              <span><i className="fa-solid fa-dumbbell"></i> Healthy / high-protein</span>
            </label>
            <label className="mini-toggle">
              <input type="checkbox" checked={prefs.morningDrink} onChange={(e) => set({ morningDrink: e.target.checked })} />
              <span><i className="fa-solid fa-mug-hot"></i> Add a morning drink</span>
            </label>
          </div>
        </div>
      </div>
    </section>
  );
}
