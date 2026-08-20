import React from 'react';
import { useAppStore } from '../store/useAppStore';

export default function BudgetSlider() {
  const { budget, setBudget } = useAppStore();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBudget(Number(e.target.value));
  };

  return (
    <div className="w-full bg-[#FBF9F3] border border-line rounded-[2px] p-6 shadow-sm">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="font-display font-bold text-base tracking-tight text-ink">
            Set Max Budget
          </h3>
          <p className="text-xs opacity-60 mt-1 font-sans">
            Strict ceiling constraint for AI outfit assembly
          </p>
        </div>
        <span className="font-mono text-xl font-bold text-coral">
          ₹{budget.toLocaleString('en-IN')}
        </span>
      </div>

      <input
        type="range"
        min="1000"
        max="15000"
        step="500"
        value={budget}
        onChange={handleChange}
        className="w-full h-1 bg-line rounded-[2px] appearance-none cursor-pointer accent-coral"
      />

      <div className="flex justify-between text-xs font-mono opacity-50 mt-3">
        <span>₹1,000</span>
        <span>₹5,000</span>
        <span>₹10,000</span>
        <span>₹15,000</span>
      </div>
    </div>
  );
}
