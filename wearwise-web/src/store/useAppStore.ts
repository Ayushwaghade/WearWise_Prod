import { create } from 'zustand';

export interface ProductItem {
  title: string;
  price: number;
  platform?: string;
  category: string;
  brand: string;
  localImagePath: string;
  productUrl: string;
  gender: string;
  mrp?: number;
  searchImage?: string;
}

export interface Outfit {
  title: string;
  stylingNote: string;
  totalPrice: number;
  items: ProductItem[];
}

export interface UserProfile {
  name: string;
  email: string;
  sizePreference: string;
  brandPreference: string;
  isLoggedIn: boolean;
  bodyShape?: 'trapezoid' | 'rectangle' | 'hourglass' | 'inverted_triangle' | 'pear' | null;
  fabricPreference?: 'all_fabrics' | 'cotton_only' | 'avoid_polyester' | 'avoid_wool';
}

interface AppState {
  budget: number;
  occasion: string;
  gender: 'mens' | 'womens' | 'unisex';
  style: string;
  mood: string;
  savedOutfits: Outfit[];
  user: UserProfile | null;
  directSearchQuery: string;
  skinUndertone: 'cool' | 'warm' | 'neutral' | null;
  colorSeason: 'spring' | 'summer' | 'autumn' | 'winter' | null;
  prioritizeSeasonColors: boolean;
  playgroundTemplate: Outfit | null;
  setBudget: (budget: number) => void;
  setOccasion: (occasion: string) => void;
  setGender: (gender: 'mens' | 'womens' | 'unisex') => void;
  setStyle: (style: string) => void;
  setMood: (mood: string) => void;
  saveOutfit: (outfit: Outfit) => void;
  unsaveOutfit: (title: string) => void;
  setUser: (user: UserProfile | null) => void;
  setDirectSearchQuery: (query: string) => void;
  setSkinUndertone: (undertone: 'cool' | 'warm' | 'neutral' | null) => void;
  setColorSeason: (season: 'spring' | 'summer' | 'autumn' | 'winter' | null) => void;
  setPrioritizeSeasonColors: (prioritize: boolean) => void;
  setPlaygroundTemplate: (template: Outfit | null) => void;
  isAuthOpen: boolean;
  setIsAuthOpen: (open: boolean) => void;
  anonymousGenerationsCount: number;
  incrementAnonymousGenerations: () => void;
}

export const useAppStore = create<AppState>((set) => {
  // Load user profile from localStorage if exists
  const initialUser = typeof window !== 'undefined'
    ? JSON.parse(localStorage.getItem('wearwise_user_profile') || 'null')
    : null;

  // Load saved outfits from localStorage on init (namespaced)
  const initialSaved = typeof window !== 'undefined' && initialUser
    ? JSON.parse(localStorage.getItem(`wearwise_saved_outfits_${initialUser.email}`) || '[]')
    : [];

  // Load color analysis from localStorage
  const initialUndertone = typeof window !== 'undefined'
    ? localStorage.getItem('wearwise_skin_undertone') as any || null
    : null;

  const initialSeason = typeof window !== 'undefined'
    ? localStorage.getItem('wearwise_color_season') as any || null
    : null;

  const initialPrioritize = typeof window !== 'undefined'
    ? localStorage.getItem('wearwise_prioritize_season') === 'true'
    : false;

  const initialAnonGenerations = typeof window !== 'undefined'
    ? Number(localStorage.getItem('wearwise_anon_generations') || '0')
    : 0;

  return {
    budget: 5000,
    occasion: 'daily',
    gender: 'womens',
    style: 'casual',
    mood: 'default',
    savedOutfits: initialSaved,
    user: initialUser,
    directSearchQuery: '',
    skinUndertone: initialUndertone,
    colorSeason: initialSeason,
    prioritizeSeasonColors: initialPrioritize,
    playgroundTemplate: null,
    isAuthOpen: false,
    anonymousGenerationsCount: initialAnonGenerations,
    
    setBudget: (budget) => set({ budget }),
    setOccasion: (occasion) => set({ occasion }),
    setGender: (gender) => set({ gender }),
    setStyle: (style) => set({ style }),
    setMood: (mood) => set({ mood }),
    
    saveOutfit: (outfit) => set((state) => {
      if (!state.user?.isLoggedIn) return {};
      let uniqueTitle = outfit.title;
      let counter = 1;
      while (state.savedOutfits.some(o => o.title === uniqueTitle)) {
        uniqueTitle = `${outfit.title} (${counter++})`;
      }
      const uniqueOutfit = { ...outfit, title: uniqueTitle };
      const updated = [...state.savedOutfits, uniqueOutfit];
      const key = `wearwise_saved_outfits_${state.user.email}`;
      localStorage.setItem(key, JSON.stringify(updated));
      return { savedOutfits: updated };
    }),
    
    unsaveOutfit: (title) => set((state) => {
      if (!state.user?.isLoggedIn) return {};
      const updated = state.savedOutfits.filter(o => o.title !== title);
      const key = `wearwise_saved_outfits_${state.user.email}`;
      localStorage.setItem(key, JSON.stringify(updated));
      return { savedOutfits: updated };
    }),

    setUser: (user) => set(() => {
      if (user) {
        localStorage.setItem('wearwise_user_profile', JSON.stringify(user));
        const key = `wearwise_saved_outfits_${user.email}`;
        const saved = JSON.parse(localStorage.getItem(key) || '[]');
        return { user, savedOutfits: saved };
      } else {
        localStorage.removeItem('wearwise_user_profile');
        return { user, savedOutfits: [] };
      }
    }),

    setDirectSearchQuery: (directSearchQuery) => set({ directSearchQuery }),

    setSkinUndertone: (skinUndertone) => set(() => {
      if (skinUndertone) {
        localStorage.setItem('wearwise_skin_undertone', skinUndertone);
      } else {
        localStorage.removeItem('wearwise_skin_undertone');
      }
      return { skinUndertone };
    }),

    setColorSeason: (colorSeason) => set(() => {
      if (colorSeason) {
        localStorage.setItem('wearwise_color_season', colorSeason);
      } else {
        localStorage.removeItem('wearwise_color_season');
      }
      return { colorSeason };
    }),

    setPrioritizeSeasonColors: (prioritizeSeasonColors) => set(() => {
      localStorage.setItem('wearwise_prioritize_season', String(prioritizeSeasonColors));
      return { prioritizeSeasonColors };
    }),

    setPlaygroundTemplate: (playgroundTemplate) => set({ playgroundTemplate }),

    setIsAuthOpen: (isAuthOpen) => set({ isAuthOpen }),

    incrementAnonymousGenerations: () => set((state) => {
      const updatedCount = state.anonymousGenerationsCount + 1;
      localStorage.setItem('wearwise_anon_generations', String(updatedCount));
      return { anonymousGenerationsCount: updatedCount };
    })
  };
});
