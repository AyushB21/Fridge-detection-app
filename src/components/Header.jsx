export default function Header({ theme, onToggleTheme, onHome, onChangeKey }) {
  return (
    <header className="app-header">
      <div
        className="logo"
        role="button"
        tabIndex={0}
        title="Back to home"
        onClick={onHome}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onHome(); } }}
      >
        <i className="fa-solid fa-kitchen-set logo-icon"></i>
        <h1>Ten-Minute Fridge Chef</h1>
      </div>
      <div className="header-actions">
        <button className="btn-theme" onClick={onToggleTheme} title="Toggle light / dark theme" aria-label="Toggle theme">
          <i className={theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon'}></i>
        </button>
        <button className="btn-icon-text" onClick={onChangeKey} title="Change Gemini API Key">
          <i className="fa-solid fa-key"></i>
          <span>API Key</span>
        </button>
      </div>
    </header>
  );
}
