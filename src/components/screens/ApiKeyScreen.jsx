import { useState } from 'react';
import { MODELS, validateGeminiKey } from '../../lib/gemini.js';

export default function ApiKeyScreen({ initialKey, initialModel, onBack, onSaved }) {
  const [key, setKey] = useState(initialKey || '');
  const [model, setModel] = useState(initialModel || MODELS[0].value);
  const [showKey, setShowKey] = useState(false);
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    const trimmed = key.trim();
    if (!trimmed) return;
    setError('');
    setValidating(true);
    const res = await validateGeminiKey(trimmed, model);
    setValidating(false);
    if (res.success) {
      onSaved(trimmed, model);
    } else {
      setError(`Validation failed: ${res.message}`);
    }
  };

  return (
    <section className="app-screen active">
      <div className="screen-topbar">
        <button className="btn-back" onClick={onBack}><i className="fa-solid fa-arrow-left"></i> Back to Home</button>
      </div>

      <div className="card setup-card">
        <div className="card-header text-center">
          <div className="key-icon-wrapper"><i className="fa-solid fa-shield-halved"></i></div>
          <h2>Welcome to Fridge Chef!</h2>
          <p className="subtitle">To get started, we need a Gemini API Key to analyze your fridge contents.</p>
        </div>

        <div className="card-body">
          <div className="walkthrough-box">
            <h3><i className="fa-solid fa-circle-info"></i> How to get your API Key:</h3>
            <ol>
              <li>Go to the <a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer">Google AI Studio <i className="fa-solid fa-arrow-up-right-from-square"></i></a>.</li>
              <li>Sign in with your Google account.</li>
              <li>Click on the <strong>&quot;Create API Key&quot;</strong> button at the top-left.</li>
              <li>Create a new API Key in a new or existing project.</li>
              <li>Copy the key and paste it below! It is saved only in your local browser storage.</li>
            </ol>
          </div>

          <form onSubmit={submit}>
            <div className="form-group">
              <label htmlFor="input-api-key">Gemini API Key</label>
              <div className="input-wrapper">
                <i className="fa-solid fa-key input-icon"></i>
                <input
                  type={showKey ? 'text' : 'password'}
                  id="input-api-key"
                  placeholder="AIzaSy..."
                  autoComplete="off"
                  value={key}
                  onChange={(e) => setKey(e.target.value)}
                  required
                />
                <button type="button" className="btn-input-action" onClick={() => setShowKey((s) => !s)}>
                  <i className={showKey ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'}></i>
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="select-model">Choose a Gemini Model</label>
              <div className="input-wrapper">
                <i className="fa-solid fa-microchip input-icon"></i>
                <select
                  id="select-model"
                  className="model-select"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                >
                  {MODELS.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
                <i className="fa-solid fa-chevron-down select-caret"></i>
              </div>
              <p className="field-hint">The model is validated with your key before you continue.</p>
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={validating}>
              <span>{validating ? 'Validating API Key...' : 'Save & Get Cooking'}</span>
              <i className={validating ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-chevron-right'}></i>
            </button>
          </form>

          {error && (
            <div className="error-message">
              <i className="fa-solid fa-triangle-exclamation"></i>
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
