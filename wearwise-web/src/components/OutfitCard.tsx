import { Heart, ExternalLink, Sparkles, Tag, Sliders } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import type { Outfit } from '../store/useAppStore';

interface OutfitCardProps {
  outfit: Outfit;
  isSaved: boolean;
  onToggleSave: () => void;
}

import { API_BASE_URL } from '../config';

export default function OutfitCard({ outfit, isSaved, onToggleSave }: OutfitCardProps) {
  const navigate = useNavigate();
  const { setPlaygroundTemplate } = useAppStore();
  const API_IMAGE_BASE = `${API_BASE_URL}/images`;

  const handleCustomizeClick = () => {
    setPlaygroundTemplate(outfit);
    navigate('/playground');
  };

  const formatCategory = (cat: string) => {
    return cat.replace('_', ' ').toUpperCase();
  };

  const getCollageClasses = (count: number, index: number) => {
    if (count === 1) return 'col-span-2 row-span-2 h-48';
    if (count === 2) return 'col-span-1 row-span-2 h-48';
    if (count === 3) {
      if (index === 0) return 'col-span-1 row-span-2 h-48';
      return 'col-span-1 row-span-1 h-[90px]';
    }
    return 'col-span-1 row-span-1 h-[90px]';
  };

  return (
    <div className="receipt relative flex flex-col justify-between h-full hover:translate-y-[-2px] transition duration-150">
      
      {/* 1. Receipt Header */}
      <div>
        <div className="text-center pb-4 border-b border-line border-dashed flex flex-col items-center">
          <div className="font-mono text-[10px] uppercase tracking-[0.15em] opacity-40">
            Wearwise · Outfit Slip
          </div>
          <h3 className="font-display font-extrabold text-lg mt-1 text-ink">
            {outfit.title}
          </h3>
          
          {/* Favorite heart toggle button */}
          <button
            type="button"
            onClick={onToggleSave}
            className={`absolute top-4 right-4 p-2 rounded-full transition duration-150 border cursor-pointer ${
              isSaved
                ? 'bg-coral border-coral text-paper'
                : 'bg-transparent border-line text-ink/40 hover:text-coral hover:border-coral'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* 2. Visual Collage */}
        <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-[#F7F5EC] border border-line rounded-[2px] mt-4">
          {outfit.items.slice(0, 4).map((item, idx) => (
            <div 
              key={item.productUrl + idx} 
              className={`relative overflow-hidden rounded-[2px] group/img ${getCollageClasses(outfit.items.length, idx)}`}
            >
              <img
                src={item.localImagePath.startsWith('http') ? item.localImagePath : `${API_IMAGE_BASE}/${item.localImagePath}`}
                alt={item.title}
                className="w-full h-full object-cover object-top transition duration-300 group-hover/img:scale-102"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=500&auto=format&fit=crop&q=60';
                }}
              />
              <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 bg-[#201D1A]/75 text-[9px] text-paper font-mono font-bold tracking-wider rounded-[1px] uppercase">
                {formatCategory(item.category)}
              </span>
            </div>
          ))}
        </div>

        {/* 3. Items list with dotted separators */}
        <div className="mt-4 space-y-3">
          <div className="font-mono text-[10px] font-bold opacity-45 tracking-wider uppercase flex items-center">
            <Tag className="w-3 h-3 mr-1" /> Slip Items
          </div>
          
          <div className="space-y-2.5">
            {outfit.items.map((item, idx) => (
              <div key={item.productUrl + idx} className="flex justify-between items-baseline text-xs font-mono">
                <div className="min-w-0 pr-3 flex flex-col">
                  <span className="text-ink/80 truncate max-w-[200px]">
                    {item.title}
                  </span>
                  <span className="text-[9px] opacity-40 uppercase">
                    {item.brand} • {formatCategory(item.category)}
                  </span>
                </div>
                <div className="flex items-center space-x-2 shrink-0">
                  <span className="font-bold">
                    ₹{item.price}
                  </span>
                  <a
                    href={item.productUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="opacity-40 hover:opacity-100 transition"
                  >
                    <ExternalLink className="w-3 h-3 text-ink" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Receipt Footer Total and Stamp */}
      <div className="mt-6 border-t border-line border-dashed pt-4">
        <div className="flex justify-between items-center">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wide opacity-50 block">
              Total Price
            </span>
            <span className="font-mono text-xl font-extrabold text-ink">
              ₹{outfit.totalPrice.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="stamp show">
            UNDER BUDGET
          </div>
        </div>

        {/* AI Styling Note / Tip */}
        <div className="mt-4 bg-[#6F9A6B]/5 border border-[#6F9A6B]/15 p-3 rounded-[2px] flex items-start space-x-1.5 font-mono">
          <Sparkles className="w-3.5 h-3.5 text-[#6F9A6B] shrink-0 mt-0.5" />
          <p className="text-[11px] text-[#6F9A6B] font-medium leading-relaxed font-sans">
            {outfit.stylingNote}
          </p>
        </div>

        {/* Customize Look Action */}
        <button
          type="button"
          onClick={handleCustomizeClick}
          className="mt-3.5 w-full py-2 bg-transparent hover:bg-ink hover:text-paper border border-ink text-ink font-mono text-[9px] uppercase font-bold tracking-wider rounded-[2px] transition duration-150 cursor-pointer flex items-center justify-center gap-1.5"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Customize Look</span>
        </button>
      </div>

    </div>
  );
}
