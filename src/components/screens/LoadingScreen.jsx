import { useEffect, useState } from 'react';

const MESSAGES = [
  'Analyzing refrigerator contents...',
  'Searching local ingredients...',
  'Filtering for 10-minute prep recipes...',
  'Tailoring to taste preferences...',
  'Perfecting cooking steps...',
];

export default function LoadingScreen() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % MESSAGES.length), 3500);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="app-screen active">
      <div className="card loading-card text-center">
        <div className="loading-animation">
          <div className="pan-container">
            <div className="pan">
              <div className="pan-handle"></div>
              <div className="pan-bowl"></div>
            </div>
            <div className="pan-shadow"></div>
            <div className="ingredients-fall">
              <div className="carrot">🥕</div>
              <div className="egg">🍳</div>
              <div className="tomato">🍅</div>
            </div>
          </div>
        </div>

        <h2>Chef is inspecting your fridge...</h2>
        <p className="subtitle">{MESSAGES[index]}</p>

        <div className="progress-bar-container">
          <div className="progress-bar-fill"></div>
        </div>
      </div>
    </section>
  );
}
