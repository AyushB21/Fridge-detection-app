export default function LandingScreen({ onStart, onMakeMeal }) {
  const scrollToHow = () => document.getElementById('landing-how')?.scrollIntoView({ behavior: 'smooth' });

  return (
    <section className="app-screen active">
      <div className="landing">
        {/* Hero */}
        <div className="landing-hero">
          <div className="landing-hero-text">
            <span className="landing-eyebrow"><i className="fa-solid fa-bolt"></i> Powered by Gemini AI</span>
            <h1 className="landing-title">Turn your fridge into <span className="grad-word">dinner</span> in 10 minutes.</h1>
            <p className="landing-sub">
              Snap a photo of your fridge and let our AI chef detect your ingredients and whip up quick,
              delicious recipes — with a high-protein Healthy Mode and a built-in cooking timer.
            </p>
            <div className="landing-cta-row">
              <button className="btn btn-primary btn-lg" onClick={onStart}>
                <i className="fa-solid fa-camera-retro"></i> Start Scanning
              </button>
              <button className="btn btn-secondary btn-lg" onClick={onMakeMeal}>
                <i className="fa-solid fa-comment-dots"></i> Make your own meal
              </button>
            </div>
            <div className="landing-stats">
              <div className="landing-stat"><strong>10 min</strong><span>Max cook time</span></div>
              <div className="landing-stat"><strong>3–5</strong><span>Dishes per scan</span></div>
              <div className="landing-stat"><strong>100%</strong><span>Uses what you have</span></div>
            </div>
          </div>
          <div className="landing-hero-visual">
            <div className="hero-emoji-grid">
              <span>🥕</span><span>🍳</span><span>🍅</span>
              <span>🧀</span><span>🥦</span><span>🌶️</span>
              <span>🧅</span><span>🥚</span><span>🫑</span>
            </div>
            <div className="hero-card-float">
              <i className="fa-solid fa-wand-magic-sparkles"></i>
              <div>
                <strong>Masala Egg Scramble</strong>
                <span>Ready in 10 min · 24g protein</span>
              </div>
            </div>
          </div>
        </div>

        {/* Sponsored / ad banner */}
        <div className="ad-banner">
          <span className="ad-label">Sponsored</span>
          <div className="ad-content">
            <i className="fa-solid fa-blender"></i>
            <div>
              <strong>KitchenPro Smart Blender</strong>
              <p>Blend your Healthy Mode morning drinks in seconds. 20% off for Fridge Chef users.</p>
            </div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={(e) => e.preventDefault()}>Learn more</button>
        </div>

        {/* Features */}
        <div className="landing-features">
          <div className="feature-card">
            <div className="feature-icon"><i className="fa-solid fa-camera"></i></div>
            <h3>Snap &amp; Detect</h3>
            <p>Upload or photograph your fridge — AI identifies every ingredient automatically.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon"><i className="fa-solid fa-list-check"></i></div>
            <h3>Choose Your Dish</h3>
            <p>Get several dish ideas at once and pick the one you're craving.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon"><i className="fa-solid fa-dumbbell"></i></div>
            <h3>Healthy Mode</h3>
            <p>Flip a switch for high-protein, wholesome dishes with nutrition estimates.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon"><i className="fa-solid fa-stopwatch"></i></div>
            <h3>Cook on Time</h3>
            <p>A built-in 10-minute timer keeps you on track from prep to plate.</p>
          </div>
        </div>

        {/* How it works */}
        <div className="landing-how" id="landing-how">
          <h2>How it works</h2>
          <div className="how-steps">
            <div className="how-step">
              <span className="how-num">1</span>
              <h4>Scan your fridge</h4>
              <p>Take a photo or upload an image of what's inside.</p>
            </div>
            <div className="how-step">
              <span className="how-num">2</span>
              <h4>Set your taste</h4>
              <p>Pick cuisine, spice, diet, and toggle Healthy Mode.</p>
            </div>
            <div className="how-step">
              <span className="how-num">3</span>
              <h4>Cook &amp; enjoy</h4>
              <p>Choose a dish and follow the timed 10-minute recipe.</p>
            </div>
          </div>
          <button className="btn btn-primary btn-lg" onClick={onStart}>
            <i className="fa-solid fa-camera-retro"></i> Start Scanning Now
          </button>
        </div>
      </div>
    </section>
  );
}
