import { useEffect, useRef, useState } from 'react';

const CUISINES = [
  { v: 'any', label: 'Any', icon: 'fa-earth-americas' },
  { v: 'indian', label: 'Indian', emoji: '🇮🇳' },
  { v: 'continental', label: 'Continental', emoji: '🇪🇺' },
];
const SPICES = [
  { v: 'mild', label: 'Mild', icon: 'fa-leaf' },
  { v: 'medium', label: 'Medium', icon: 'fa-pepper-hot' },
  { v: 'spicy', label: 'Spicy', icon: 'fa-fire' },
];
const DIETS = [
  { v: 'any', label: 'Any', icon: 'fa-bowl-food' },
  { v: 'veg', label: 'Vegetarian', dot: 'veg', cls: 'pill-veg' },
  { v: 'non-veg', label: 'Non-Vegetarian', dot: 'nonveg', cls: 'pill-nonveg' },
];

function Pill({ opt, active, onClick, extraClass = '' }) {
  return (
    <button className={`pill-option ${extraClass} ${active ? 'active' : ''}`} onClick={onClick} type="button">
      {opt.icon && <i className={`fa-solid ${opt.icon}`}></i>}
      {opt.emoji && <span className="emoji-icon">{opt.emoji}</span>}
      {opt.dot && <span className={`diet-dot dot-${opt.dot}`}></span>}
      {opt.label}
    </button>
  );
}

export default function DashboardScreen({ prefs, setPrefs, image, setImage, onBack, onCook, onMakeMeal }) {
  const [tab, setTab] = useState('upload');
  const [cameraOn, setCameraOn] = useState(false);
  const [warning, setWarning] = useState(false);
  const fileRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const set = (kv) => setPrefs((p) => ({ ...p, ...kv }));

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  };

  useEffect(() => () => stopCamera(), []);

  const readFile = (file) => {
    if (!file || !file.type.startsWith('image/')) {
      alert('Please select a valid image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => { setImage(e.target.result); setWarning(false); };
    reader.readAsDataURL(file);
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraOn(true);
    } catch (err) {
      console.error('Camera error:', err);
      alert('Unable to access camera. Please upload an image instead.');
    }
  };

  const capture = () => {
    const video = videoRef.current;
    if (!video || !streamRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    setImage(canvas.toDataURL('image/jpeg'));
    setWarning(false);
    stopCamera();
  };

  const cook = () => {
    if (!image) {
      setWarning(true);
      return;
    }
    setWarning(false);
    onCook();
  };

  const switchTab = (next) => {
    if (next === 'upload') stopCamera();
    setTab(next);
  };

  return (
    <section className="app-screen active">
      <div className="screen-topbar">
        <button className="btn-back" onClick={onBack}><i className="fa-solid fa-arrow-left"></i> Back to Home</button>
        {onMakeMeal && (
          <button className="btn-back" onClick={onMakeMeal} style={{ marginLeft: '10px' }}>
            <i className="fa-solid fa-comment-dots"></i> Make your own meal
          </button>
        )}
      </div>

      <div className="dashboard-grid">
        {/* Left: capture */}
        <div className="card capture-card">
          <div className="card-header">
            <h2><i className="fa-solid fa-camera"></i> Refrigerator Photo</h2>
            <p className="subtitle">Take a photo or upload an image of your fridge interior</p>
          </div>

          <div className="card-body">
            {!image && (
              <div className="input-tabs">
                <button className={`tab-btn ${tab === 'upload' ? 'active' : ''}`} onClick={() => switchTab('upload')}>
                  <i className="fa-solid fa-file-image"></i> Upload Image
                </button>
                <button className={`tab-btn ${tab === 'camera' ? 'active' : ''}`} onClick={() => switchTab('camera')}>
                  <i className="fa-solid fa-video"></i> Use Camera
                </button>
              </div>
            )}

            {!image && tab === 'upload' && (
              <div className="input-container active">
                <div
                  className="dropzone"
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('dragover'); }}
                  onDragLeave={(e) => e.currentTarget.classList.remove('dragover')}
                  onDrop={(e) => { e.preventDefault(); e.currentTarget.classList.remove('dragover'); if (e.dataTransfer.files.length) readFile(e.dataTransfer.files[0]); }}
                >
                  <input ref={fileRef} type="file" accept="image/*" className="hidden-input" onChange={(e) => e.target.files.length && readFile(e.target.files[0])} />
                  <div className="dropzone-content">
                    <i className="fa-regular fa-image dropzone-icon"></i>
                    <p className="dropzone-text">Drag and drop your fridge photo here, or <span>browse files</span></p>
                    <p className="dropzone-subtext">Supports PNG, JPG, WEBP</p>
                  </div>
                </div>
              </div>
            )}

            {!image && tab === 'camera' && (
              <div className="input-container active">
                <div className="camera-stream-wrapper">
                  <video ref={videoRef} id="camera-stream" autoPlay playsInline></video>
                  {!cameraOn && (
                    <div className="camera-placeholder">
                      <i className="fa-solid fa-video-slash"></i>
                      <p>Camera not started</p>
                    </div>
                  )}
                </div>
                <div className="camera-controls">
                  {!cameraOn ? (
                    <button className="btn btn-secondary" onClick={startCamera}><i className="fa-solid fa-power-off"></i> Start Camera</button>
                  ) : (
                    <button className="btn btn-primary" onClick={capture}><i className="fa-solid fa-circle"></i> Capture Photo</button>
                  )}
                </div>
              </div>
            )}

            {image && (
              <div className="preview-container">
                <img id="image-preview" src={image} alt="Fridge contents preview" />
                <button className="btn-remove" title="Remove Photo" onClick={() => setImage('')}>
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: preferences */}
        <div className="card preference-card">
          <div className="card-header">
            <h2><i className="fa-solid fa-sliders"></i> Taste Preferences</h2>
            <p className="subtitle">Customize how the chef designs your quick recipe</p>
          </div>

          <div className="card-body">
            <div className="form-group">
              <label>Cuisine Style</label>
              <div className="pill-selector">
                {CUISINES.map((o) => <Pill key={o.v} opt={o} active={prefs.cuisine === o.v} onClick={() => set({ cuisine: o.v })} />)}
              </div>
            </div>

            <div className="form-group">
              <label>Taste Profile (Spice/Flavor)</label>
              <div className="pill-selector">
                {SPICES.map((o) => <Pill key={o.v} opt={o} active={prefs.spice === o.v} onClick={() => set({ spice: o.v })} />)}
              </div>
            </div>

            <div className="form-group">
              <label>Diet Preference</label>
              <div className="pill-selector">
                {DIETS.map((o) => <Pill key={o.v} opt={o} extraClass={o.cls || ''} active={prefs.diet === o.v} onClick={() => set({ diet: o.v })} />)}
              </div>
            </div>

            <div className="toggle-card toggle-card-health">
              <div className="toggle-info">
                <h3><i className="fa-solid fa-dumbbell"></i> Healthy Mode</h3>
                <p>Prioritize high-protein, wholesome, balanced dishes with lighter cooking.</p>
              </div>
              <label className="switch">
                <input type="checkbox" checked={prefs.healthy} onChange={(e) => set({ healthy: e.target.checked })} />
                <span className="slider round"></span>
              </label>
            </div>

            <div className="toggle-card">
              <div className="toggle-info">
                <h3>Include Morning Drink</h3>
                <p>Add a quick smoothie, shake, or juice that pairs perfectly with your meal.</p>
              </div>
              <label className="switch">
                <input type="checkbox" checked={prefs.morningDrink} onChange={(e) => set({ morningDrink: e.target.checked })} />
                <span className="slider round"></span>
              </label>
            </div>

            {warning && (
              <div className="error-message">
                <i className="fa-solid fa-triangle-exclamation"></i>
                <span>Please take or upload a fridge photo first.</span>
              </div>
            )}

            <button className="btn btn-primary btn-block btn-lg" onClick={cook}>
              <i className="fa-solid fa-wand-magic-sparkles"></i>
              <span>Analyze &amp; Generate Recipe</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
