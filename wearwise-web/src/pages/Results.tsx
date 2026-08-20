import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useAppStore } from '../store/useAppStore';
import type { Outfit } from '../store/useAppStore';
import { API_BASE_URL } from '../config';
import OutfitCard from '../components/OutfitCard';
import { ArrowLeft, AlertCircle, ShoppingBag, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Results() {
  const navigate = useNavigate();
  const { 
    budget, occasion, gender, style, mood, 
    colorSeason, prioritizeSeasonColors,
    user, savedOutfits, saveOutfit, unsaveOutfit,
    anonymousGenerationsCount, incrementAnonymousGenerations, setIsAuthOpen
  } = useAppStore();

  const isBlocked = !user?.isLoggedIn && anonymousGenerationsCount >= 2;

  const { data, isLoading, error, refetch } = useQuery<Outfit[]>({
    queryKey: ['recommendations', budget, occasion, gender, style, mood, colorSeason, prioritizeSeasonColors, user?.bodyShape, user?.fabricPreference],
    queryFn: async () => {
      const response = await axios.post(`${API_BASE_URL}/api/recommend`, {
        budget,
        occasion,
        gender,
        style,
        mood,
        colorSeason,
        prioritizeSeasonColors,
        bodyShape: user?.bodyShape || null,
        fabricPreference: user?.fabricPreference || null
      });
      const outfits = response.data.outfits || [];
      if (outfits.length > 0 && !user?.isLoggedIn) {
        incrementAnonymousGenerations();
      }
      return outfits;
    },
    enabled: !isBlocked,
    staleTime: 5000
  });

  if (isBlocked) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 border border-line bg-[#FFFDF8] rounded-[2px] shadow-sm text-center space-y-6 font-mono animate-fade-in">
        <AlertCircle className="w-12 h-12 mx-auto text-coral animate-pulse" />
        <div className="space-y-2">
          <h3 className="font-display font-extrabold text-base text-ink uppercase tracking-wider">
            Free Limit Reached
          </h3>
          <p className="text-[11px] opacity-65 leading-relaxed font-sans pt-2">
            You have used your 2 free AI outfit generations. Members get unlimited budget recommendations, plus access to the Stylist Chat, Color Analyst, and Dressing Playground.
          </p>
        </div>
        <div className="pt-5 border-t border-line border-dashed flex flex-col gap-2">
          <button
            onClick={() => setIsAuthOpen(true)}
            className="w-full py-3 bg-ink text-paper text-xs font-bold uppercase rounded-[2px] hover:translate-y-[-1px] transition cursor-pointer"
          >
            Sign Up to Unlock Unlimited
          </button>
          <button
            onClick={() => navigate('/builder')}
            className="w-full py-2.5 bg-transparent text-ink border border-line text-[10px] font-bold uppercase rounded-[2px] hover:bg-line/5 transition cursor-pointer"
          >
            Return to Builder
          </button>
        </div>
      </div>
    );
  }

  const handleToggleSave = (outfit: Outfit) => {
    if (!user?.isLoggedIn) {
      setIsAuthOpen(true);
      return;
    }
    const isAlreadySaved = savedOutfits.some(o => o.title === outfit.title);
    if (isAlreadySaved) {
      unsaveOutfit(outfit.title);
    } else {
      saveOutfit(outfit);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Top Header Bar */}
      <div className="space-y-3 pb-4 border-b border-line">
        <div className="flex justify-between items-center">
          <button
            onClick={() => navigate('/builder')}
            className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-ink/50 uppercase hover:text-ink transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Change Preferences</span>
          </button>
          
          <button
            onClick={() => refetch()}
            className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-coral uppercase hover:opacity-85 transition cursor-pointer bg-coral/5 border border-coral/20 px-3.5 py-1.5 rounded-[2px]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Regenerate Outfits</span>
          </button>
        </div>
        
        <h2 className="text-3xl font-display font-extrabold text-ink tracking-tight">
          Assembled Outfit Slip Looks
        </h2>
        
        <p className="font-mono text-xs text-ink/60">
          Occasion: <span className="text-ink font-bold capitalize">{occasion}</span> • 
          Gender: <span className="text-ink font-bold capitalize">{gender}</span> • 
          Budget: <span className="text-ink font-bold">₹{budget.toLocaleString('en-IN')}</span>
        </p>
      </div>

      {/* 2. Loading State Skeletons */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-[#FBF9F3] border border-line rounded-[2px] p-6 space-y-4 animate-pulse">
              <div className="bg-line/20 h-48 w-full rounded-[2px]"></div>
              <div className="space-y-2">
                <div className="bg-line/20 h-5 w-2/3 rounded"></div>
                <div className="bg-line/20 h-3 w-1/2 rounded"></div>
              </div>
              <div className="bg-line/10 h-16 w-full rounded"></div>
            </div>
          ))}
        </div>
      )}

      {/* 3. Error Handling State */}
      {error && (
        <div className="bg-coral/5 border border-coral/10 p-8 rounded-[2px] text-center max-w-sm mx-auto space-y-4">
          <AlertCircle className="w-10 h-10 text-coral mx-auto" />
          <h3 className="font-display font-bold text-ink">Styling Engine Offline</h3>
          <p className="text-xs opacity-60 leading-relaxed font-sans">
            The Wearwise server or Gemini styling engine could not process this request. Make sure the API server is active.
          </p>
          <button
            onClick={() => refetch()}
            className="px-6 py-2.5 bg-ink text-paper font-semibold rounded-[2px] text-xs transition cursor-pointer"
          >
            Retry Generation
          </button>
        </div>
      )}

      {/* 4. Loaded Results Grid */}
      {!isLoading && !error && data && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {data.map((outfit, index) => {
            const isSaved = savedOutfits.some(o => o.title === outfit.title);
            return (
              <OutfitCard
                key={outfit.title + index}
                outfit={outfit}
                isSaved={isSaved}
                onToggleSave={() => handleToggleSave(outfit)}
              />
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && data && data.length === 0 && (
        <div className="text-center py-16 bg-[#FBF9F3] border border-line rounded-[2px] max-w-sm mx-auto p-6">
          <ShoppingBag className="w-12 h-12 text-ink/30 mx-auto mb-4" />
          <h3 className="font-display font-bold text-ink">No Outfits Assembled</h3>
          <p className="text-xs opacity-60 max-w-xs mx-auto mt-1 font-sans">
            Could not find item combinations under the specified ₹{budget.toLocaleString('en-IN')} budget constraint. Try increasing your budget limit.
          </p>
        </div>
      )}

    </div>
  );
}
