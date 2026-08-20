import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useAppStore } from '../store/useAppStore';
import type { ProductItem } from '../store/useAppStore';
import { API_BASE_URL } from '../config';
import { Sparkles, ToggleLeft, ToggleRight, ArrowRight, HelpCircle, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface SeasonPalette {
  name: string;
  id: 'spring' | 'summer' | 'autumn' | 'winter';
  undertone: 'warm' | 'cool' | 'neutral';
  description: string;
  tips: string[];
  colors: { name: string; hex: string }[];
  matchingTags: string[];
}

const PALETTES: Record<string, SeasonPalette> = {
  spring: {
    name: 'Bright Spring',
    id: 'spring',
    undertone: 'warm',
    description: 'Vibrant, warm, and highly saturated colors. You look best in golden tones, energetic corals, and peach glow hues.',
    tips: [
      'Prefer warm metal accessories like yellow gold.',
      'Contrast warm neutrals (cream, camel) with vibrant pops of coral or light teal.',
      'Avoid muddy colors like dusty greys or dark black near your face.'
    ],
    colors: [
      { name: 'Peach Glow', hex: '#FFBEA3' },
      { name: 'Warm Coral', hex: '#FF7F62' },
      { name: 'Marigold Yellow', hex: '#FDB813' },
      { name: 'Bright Mint', hex: '#6FE7C2' },
      { name: 'Soft Camel', hex: '#C19A6B' }
    ],
    matchingTags: ['yellow', 'orange', 'cream', 'camel', 'gold', 'beige', 'peach']
  },
  summer: {
    name: 'Cool Summer',
    id: 'summer',
    undertone: 'cool',
    description: 'Soft, muted, and cool undertone colors. Think lavender fields, dusty rose, and misty sea breeze tones.',
    tips: [
      'Choose cool metal jewelry like silver, white gold, or platinum.',
      'Incorporate soft pastel pinks, lavender, and slate grey to highlight your features.',
      'Avoid high-contrast stark colors like pitch black or bright neon oranges.'
    ],
    colors: [
      { name: 'Soft Lavender', hex: '#E6E6FA' },
      { name: 'Dusty Rose', hex: '#DCAEAE' },
      { name: 'Sky Blue', hex: '#87CEEB' },
      { name: 'Slate Grey', hex: '#708090' },
      { name: 'Soft Silver', hex: '#C0C0C0' }
    ],
    matchingTags: ['blue', 'pink', 'lavender', 'grey', 'silver', 'purple', 'lilac', 'white']
  },
  autumn: {
    name: 'Warm Autumn',
    id: 'autumn',
    undertone: 'warm',
    description: 'Rich, earthy, and deep warm shades. Your best fits pull from forests, terracotta brickwork, and harvest fields.',
    tips: [
      'Embrace bronze, copper, and deep gold accessories.',
      'Wear deep burgundy, forest green, and rich mustard for instant elevation.',
      'Avoid cool pastel hues like ice blue or lavender that wash out your skin.'
    ],
    colors: [
      { name: 'Terracotta Red', hex: '#C25A3F' },
      { name: 'Olive Forest', hex: '#3B4E38' },
      { name: 'Rich Mustard', hex: '#E1AD01' },
      { name: 'Earthy Tan', hex: '#D2B48C' },
      { name: 'Deep Burgundy', hex: '#800020' }
    ],
    matchingTags: ['mustard', 'olive', 'tan', 'burgundy', 'brown', 'maroon', 'green', 'gold']
  },
  winter: {
    name: 'Deep Winter',
    id: 'winter',
    undertone: 'cool',
    description: 'Stark, highly contrasting, and cold jewel tones. You thrive in the deepest navies, emerald greens, and royal purples.',
    tips: [
      'Prioritize stark contrasts (e.g., pure white shirts with dark navy blazers).',
      'Look striking in high-shine silver, emerald, and ruby tones.',
      'Avoid warm earth shades like mustard or terracotta, which conflict with your undertones.'
    ],
    colors: [
      { name: 'Stark White', hex: '#FFFFFF' },
      { name: 'Deep Navy', hex: '#000080' },
      { name: 'Emerald Jewel', hex: '#50C878' },
      { name: 'Royal Purple', hex: '#7851A9' },
      { name: 'Pitch Black', hex: '#1C1C1C' }
    ],
    matchingTags: ['black', 'white', 'navy', 'emerald', 'red', 'blue', 'grey', 'burgundy', 'rose_gold']
  }
};

import LockedFeatureGate from '../components/LockedFeatureGate';

export default function ColorPalette() {
  const navigate = useNavigate();
  const { 
    user,
    skinUndertone, setSkinUndertone, 
    colorSeason, setColorSeason, 
    prioritizeSeasonColors, setPrioritizeSeasonColors,
    gender
  } = useAppStore();

  if (!user?.isLoggedIn) {
    return (
      <LockedFeatureGate
        featureName="Seasonal Color Consultant"
        description="Diagnose your skin undertone (Cool, Warm, or Neutral) and match it to a curated color palette (Spring, Summer, Autumn, or Winter) to shop products in your complementary colors."
      />
    );
  }

  const [hoveredColor, setHoveredColor] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);

  // Helper to extract strict color tags from a palette swatch color name
  const getColorKeywords = (colorName: string): string[] => {
    const lower = colorName.toLowerCase();
    if (lower.includes('terracotta')) return ['terracotta', 'red', 'rust'];
    if (lower.includes('burgundy')) return ['burgundy', 'maroon', 'wine'];
    if (lower.includes('peach')) return ['peach', 'orange'];
    if (lower.includes('coral')) return ['coral', 'orange'];
    if (lower.includes('camel')) return ['camel', 'beige', 'khaki'];
    if (lower.includes('mustard')) return ['mustard', 'yellow'];
    if (lower.includes('olive')) return ['olive', 'green'];
    if (lower.includes('navy')) return ['navy', 'blue'];
    if (lower.includes('emerald')) return ['emerald', 'green'];
    if (lower.includes('lavender')) return ['lavender', 'purple', 'lilac'];
    if (lower.includes('rose')) return ['rose', 'pink'];
    if (lower.includes('mint')) return ['mint', 'green'];
    
    const stopwords = ['glow', 'warm', 'bright', 'soft', 'rich', 'earthy', 'deep', 'stark', 'pitch', 'jewel', 'forest'];
    return lower.split(/\s+/)
      .filter(word => !stopwords.includes(word) && word.length > 2);
  };

  // Map custom color names to official Myntra color tags with hyphens
  const getQuerySlug = (colorName: string): string => {
    const lower = colorName.toLowerCase();
    if (lower.includes('emerald')) return 'emerald-green';
    if (lower.includes('terracotta')) return 'terracotta-red';
    if (lower.includes('burgundy')) return 'burgundy';
    if (lower.includes('mustard')) return 'mustard-yellow';
    if (lower.includes('olive')) return 'olive-green';
    if (lower.includes('navy')) return 'navy-blue';
    if (lower.includes('lavender')) return 'lavender';
    if (lower.includes('rose')) return 'dusty-rose';
    if (lower.includes('mint')) return 'mint-green';
    if (lower.includes('camel')) return 'camel';
    if (lower.includes('coral')) return 'coral';
    if (lower.includes('peach')) return 'peach';
    if (lower.includes('silver')) return 'silver';
    if (lower.includes('grey')) return 'grey';
    if (lower.includes('black')) return 'black';
    if (lower.includes('white')) return 'white';
    return lower.replace(/\s+/g, '-');
  };

  const selectedPalette = colorSeason ? PALETTES[colorSeason] : null;

  // Build a color-based search query from the selected palette (use the first swatch to ensure high-hit results)
  const colorSearchQuery = selectedPalette ? getQuerySlug(selectedPalette.colors[0].name) : '';
  const activeSearchQuery = selectedColor ? getQuerySlug(selectedColor) : colorSearchQuery;

  // Fetch live catalog from Myntra scraper filtered by seasonal colors (topwear only)
  const { data: catalogData } = useQuery<{ products: ProductItem[] }>({
    queryKey: ['colorPaletteSearch', activeSearchQuery, gender],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE_URL}/api/products/search`, {
        params: {
          q: activeSearchQuery,
          category: 'shirt',
          gender: gender
        }
      });
      return response.data;
    },
    enabled: !!selectedPalette,
    staleTime: 15000
  });

  const allProducts = catalogData?.products || [];

  const handleUndertoneSelect = (undertone: 'cool' | 'warm' | 'neutral') => {
    setSkinUndertone(undertone);
    setSelectedColor(null);
    // Suggest default season based on undertone selection
    if (undertone === 'cool') {
      setColorSeason('winter');
    } else if (undertone === 'warm') {
      setColorSeason('autumn');
    } else {
      setColorSeason('spring');
    }
  };

  // Filter products that match seasonal color tags
  const matchingProducts = allProducts.filter(product => {
    if (!selectedPalette) return false;

    // 1. Resolve active keywords for matching
    const keywords = selectedColor 
      ? getColorKeywords(selectedColor) 
      : selectedPalette.matchingTags;

    const titleLower = (product.title || '').toLowerCase();
    const colorLower = ((product as any).primaryColour || (product as any).color || '').toLowerCase();

    // 2. Match against title and product color details only (never brand name)
    return keywords.some(tag => 
      titleLower.includes(tag) || 
      colorLower.includes(tag)
    );
  }).slice(0, 8);

  const API_IMAGE_BASE = `${API_BASE_URL}/images`;

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Header section */}
      <div className="pb-4 border-b border-line">
        <div className="font-mono text-[10px] font-bold text-ink/50 uppercase tracking-widest">
          Style Science Studio
        </div>
        <h2 className="text-3xl font-display font-extrabold text-ink tracking-tight mt-1 flex items-center">
          <Sparkles className="w-6 h-6 mr-2 text-coral fill-current" />
          Seasonal Color Consultant
        </h2>
        <p className="text-xs opacity-60 mt-1 font-sans">
          Discover the color palettes that complement your skin undertone and prioritize them in AI-generated fits.
        </p>
      </div>

      {/* Step 1: Undertone Selector Portal */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        <div 
          onClick={() => handleUndertoneSelect('cool')}
          className={`bg-[#FFFDF8] border rounded-[2px] p-6 shadow-sm transition duration-200 cursor-pointer hover:border-ink relative ${
            skinUndertone === 'cool' ? 'border-ink ring-1 ring-ink' : 'border-line'
          }`}
        >
          <h3 className="font-display font-bold text-base text-ink flex justify-between items-center">
            <span>Cool Undertone</span>
            {skinUndertone === 'cool' && <span className="w-2.5 h-2.5 rounded-full bg-[#87CEEB]" />}
          </h3>
          <p className="text-[11px] opacity-60 mt-2 font-sans leading-relaxed">
            Your veins appear blue/purple, silver jewelry matches you best, and you burn or pinken easily in sunlight.
          </p>
          <span className="text-[9px] font-mono uppercase tracking-wider block mt-4 opacity-40">
            Winter / Summer Season
          </span>
        </div>

        <div 
          onClick={() => handleUndertoneSelect('warm')}
          className={`bg-[#FFFDF8] border rounded-[2px] p-6 shadow-sm transition duration-200 cursor-pointer hover:border-ink relative ${
            skinUndertone === 'warm' ? 'border-ink ring-1 ring-ink' : 'border-line'
          }`}
        >
          <h3 className="font-display font-bold text-base text-ink flex justify-between items-center">
            <span>Warm Undertone</span>
            {skinUndertone === 'warm' && <span className="w-2.5 h-2.5 rounded-full bg-[#FF7F62]" />}
          </h3>
          <p className="text-[11px] opacity-60 mt-2 font-sans leading-relaxed">
            Your veins look greenish, yellow gold jewelry suits you perfectly, and you tan easily in the sun.
          </p>
          <span className="text-[9px] font-mono uppercase tracking-wider block mt-4 opacity-40">
            Autumn / Spring Season
          </span>
        </div>

        <div 
          onClick={() => handleUndertoneSelect('neutral')}
          className={`bg-[#FFFDF8] border rounded-[2px] p-6 shadow-sm transition duration-200 cursor-pointer hover:border-ink relative ${
            skinUndertone === 'neutral' ? 'border-ink ring-1 ring-ink' : 'border-line'
          }`}
        >
          <h3 className="font-display font-bold text-base text-ink flex justify-between items-center">
            <span>Neutral Undertone</span>
            {skinUndertone === 'neutral' && <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />}
          </h3>
          <p className="text-[11px] opacity-60 mt-2 font-sans leading-relaxed">
            Your veins appear blue-green, both gold and silver match you, and you can comfortably wear warm or cool palettes.
          </p>
          <span className="text-[9px] font-mono uppercase tracking-wider block mt-4 opacity-40">
            All Seasons Fit
          </span>
        </div>

      </div>

      {/* Step 2: Season Selector Tabs */}
      {skinUndertone && (
        <div className="bg-[#FFFDF8] border border-line rounded-[2px] p-6 space-y-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-line border-dashed">
            <div>
              <h3 className="font-display font-extrabold text-sm text-ink uppercase tracking-wide">
                Choose Your Season Color Season
              </h3>
              <p className="text-[10px] opacity-50 font-mono mt-0.5">Based on your {skinUndertone} undertone</p>
            </div>
            
            <div className="flex bg-[#F7F5EC] p-1 border border-line rounded-[2px] gap-1">
              {(['spring', 'summer', 'autumn', 'winter'] as const).map(seasonKey => (
                <button
                  key={seasonKey}
                  onClick={() => { setColorSeason(seasonKey); setSelectedColor(null); }}
                  className={`px-3 py-1.5 text-xs font-mono font-bold uppercase rounded-[1px] transition duration-150 cursor-pointer ${
                    colorSeason === seasonKey
                      ? 'bg-ink text-paper'
                      : 'text-ink/60 hover:text-ink'
                  }`}
                >
                  {seasonKey}
                </button>
              ))}
            </div>
          </div>

          {selectedPalette && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
              
              {/* Left detail card */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <span className="font-display font-extrabold text-lg text-ink">
                    {selectedPalette.name} Palette
                  </span>
                  <span className="text-[9px] font-mono px-2 py-0.5 border border-line rounded-full opacity-60 uppercase font-bold">
                    {selectedPalette.undertone} undertone
                  </span>
                </div>
                
                <p className="text-xs leading-relaxed opacity-70 font-sans">
                  {selectedPalette.description}
                </p>

                <div className="space-y-2.5">
                  <span className="font-mono text-[9px] uppercase tracking-wide opacity-50 font-bold block">
                    Style Guidelines
                  </span>
                  <ul className="space-y-2 text-xs">
                    {selectedPalette.tips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-ink/75 font-sans leading-relaxed">
                        <ArrowRight className="w-3.5 h-3.5 mt-0.5 shrink-0 text-coral" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Right palette colors picker */}
              <div className="space-y-4">
                <span className="font-mono text-[9px] uppercase tracking-wide opacity-50 font-bold block">
                  Color Swatches
                </span>

                 <div className="flex items-center gap-3">
                  {selectedPalette.colors.map(color => {
                    const isSelected = selectedColor === color.name;
                    return (
                      <div
                        key={color.name}
                        onMouseEnter={() => setHoveredColor(color.name)}
                        onMouseLeave={() => setHoveredColor(null)}
                        onClick={() => setSelectedColor(isSelected ? null : color.name)}
                        className={`flex-1 aspect-square rounded-[2px] border relative cursor-pointer group shadow-sm transition duration-150 hover:-translate-y-1 ${
                          isSelected ? 'border-ink ring-2 ring-ink scale-105' : 'border-line/60'
                        }`}
                        style={{ backgroundColor: color.hex }}
                        title={`Click to search only ${color.name} items`}
                      >
                        <span className={`absolute inset-0 m-auto w-2 h-2 rounded-full bg-paper border border-line transition ${
                          isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`} />
                      </div>
                    );
                  })}
                </div>

                <div className="bg-[#F7F5EC] border border-line rounded-[2px] p-3 text-center min-h-[46px] flex items-center justify-center">
                  <span className="font-mono text-xs text-ink/70">
                    {hoveredColor ? `Color: ${hoveredColor}` : 'Hover over a color block to see its name'}
                  </span>
                </div>

                {/* AI Query priority toggle */}
                <div className="border-t border-line border-dashed pt-4 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-ink block">Prioritize Season Colors</span>
                    <span className="text-[10px] opacity-50 block font-sans">
                      Gemini will curate outfits featuring your season palette.
                    </span>
                  </div>
                  
                  <button
                    onClick={() => setPrioritizeSeasonColors(!prioritizeSeasonColors)}
                    className="cursor-pointer text-ink hover:text-coral transition bg-transparent border-none p-0"
                  >
                    {prioritizeSeasonColors ? (
                      <ToggleRight className="w-10 h-10 text-sage fill-current" />
                    ) : (
                      <ToggleLeft className="w-10 h-10 text-ink/30" />
                    )}
                  </button>
                </div>

              </div>

            </div>
          )}

        </div>
      )}

      {/* Step 3: Showroom matching showcase */}
      {selectedPalette && (
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-line border-dashed">
            <h3 className="font-display font-extrabold text-sm text-ink uppercase tracking-wide">
              Highlighted Topwear Matches ({selectedColor ? `Color: ${selectedColor}` : selectedPalette.name})
            </h3>
            <button
              onClick={() => navigate('/playground')}
              className="font-mono text-[9px] font-bold text-coral uppercase hover:underline cursor-pointer"
            >
              Go to Playground Rack →
            </button>
          </div>

          {matchingProducts.length === 0 ? (
            <div className="bg-[#FBF9F3] border border-line p-10 text-center text-xs opacity-50 font-mono">
              <HelpCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
              No matching products currently available in this season.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {matchingProducts.map((product, idx) => (
                <div 
                  key={product.productUrl + idx}
                  className="bg-[#FFFDF8] border border-line rounded-[2px] p-3 shadow-sm flex flex-col justify-between hover:border-ink transition group"
                >
                  <div className="relative aspect-[3/4] overflow-hidden rounded-[1px] border border-line/45">
                    <img
                      src={(product.localImagePath || '').startsWith('http') ? product.localImagePath : `${API_IMAGE_BASE}/${product.localImagePath || ''}`}
                      alt={product.title}
                      className="w-full h-full object-cover object-top transition duration-300 group-hover:scale-103"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=500&auto=format&fit=crop&q=60';
                      }}
                    />
                  </div>

                  <div className="mt-3 space-y-1">
                    <span className="font-mono text-[9px] opacity-40 block">{product.brand}</span>
                    <h4 className="font-display font-bold text-[10px] text-ink truncate leading-tight">
                      {product.title}
                    </h4>
                    
                    {/* Price and Visit Link */}
                    <div className="pt-2 border-t border-line border-dashed flex justify-between items-center mt-2">
                      <span className="font-mono text-xs text-coral font-bold block">₹{product.price}</span>
                      {product.productUrl && (
                        <a
                          href={product.productUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1 bg-line/10 hover:bg-line/35 rounded transition text-ink"
                          title="View product on Myntra"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
