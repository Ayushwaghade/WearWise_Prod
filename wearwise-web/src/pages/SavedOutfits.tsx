import { useAppStore } from '../store/useAppStore';
import OutfitCard from '../components/OutfitCard';
import { Heart, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import LockedFeatureGate from '../components/LockedFeatureGate';

export default function SavedOutfits() {
  const navigate = useNavigate();
  const { user, savedOutfits, unsaveOutfit } = useAppStore();

  if (!user?.isLoggedIn) {
    return (
      <LockedFeatureGate
        featureName="Saved Outfits Inventory"
        description="Save your favorite outfits across generated recommendations, color swatches, or chat stylist iterations to view them in your own private wardrobe."
      />
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Header section */}
      <div className="space-y-3 pb-4 border-b border-line">
        <button
          onClick={() => navigate('/builder')}
          className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-ink/50 uppercase hover:text-ink transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Dashboard</span>
        </button>
        
        <h2 className="text-3xl font-display font-extrabold text-ink tracking-tight flex items-center">
          <Heart className="w-6 h-6 mr-2.5 text-coral fill-current" />
          My Bookmarked Outfits
        </h2>
        
        <p className="font-mono text-xs text-ink/60">
          Review and compare saved styled outfits ({savedOutfits.length} saved)
        </p>
      </div>

      {/* 2. Empty State */}
      {savedOutfits.length === 0 && (
        <div className="bg-[#FBF9F3] border border-line rounded-[2px] p-12 text-center max-w-sm mx-auto space-y-6 shadow-sm">
          <div className="w-14 h-14 rounded-full bg-coral/5 flex items-center justify-center mx-auto border border-coral/15">
            <Heart className="w-6 h-6 text-coral" />
          </div>
          <div>
            <h3 className="font-display font-bold text-ink text-lg">No Saved Outfit Looks</h3>
            <p className="text-xs opacity-60 max-w-xs mx-auto mt-2 leading-relaxed font-sans">
              Explore custom styling combinations based on your budget on the Home page, and tap the heart icon to save them here.
            </p>
          </div>
          <button
            onClick={() => navigate('/')}
            className="px-8 py-3 bg-ink text-paper font-semibold rounded-[2px] text-xs transition cursor-pointer"
          >
            Start Styling
          </button>
        </div>
      )}

      {/* 3. Grid of Saved Outfits */}
      {savedOutfits.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {savedOutfits.map((outfit, index) => (
            <OutfitCard
              key={outfit.title + index}
              outfit={outfit}
              isSaved={true}
              onToggleSave={() => unsaveOutfit(outfit.title)}
            />
          ))}
        </div>
      )}

    </div>
  );
}
