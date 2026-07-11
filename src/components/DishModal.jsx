import { useEffect } from 'react';

export default function DishModal({ dishes, healthy, onSelect, onClose }) {
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2><i className="fa-solid fa-utensils"></i> Dishes You Can Make</h2>
            <p className="subtitle">Pick a dish to see its full 10-minute recipe.</p>
          </div>
          <button className="btn-icon" title="Close" onClick={onClose}>
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div className="modal-body">
          {dishes.map((dish, index) => {
            const totalTime = `${dish.prep_time || ''}${dish.prep_time && dish.cook_time ? ' + ' : ''}${dish.cook_time || ''}`.trim();
            return (
              <button className="dish-option-card" key={index} onClick={() => onSelect(dish)}>
                <div className="dish-option-head">
                  <span className="dish-index">{index + 1}</span>
                  <h3>{dish.title || 'Quick Dish'}</h3>
                </div>
                <p className="dish-option-desc">{dish.description || ''}</p>
                <div className="dish-option-tags">
                  {totalTime && <span className="dish-tag"><i className="fa-regular fa-clock"></i> {totalTime}</span>}
                  {dish.cuisine && <span className="dish-tag"><i className="fa-solid fa-earth-asia"></i> {dish.cuisine}</span>}
                  {healthy && dish.nutrition?.protein && (
                    <span className="dish-tag dish-tag-protein"><i className="fa-solid fa-dumbbell"></i> {dish.nutrition.protein} protein</span>
                  )}
                </div>
                <span className="dish-option-cta">View recipe <i className="fa-solid fa-arrow-right"></i></span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
