import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useAppStore } from '../store/useAppStore';
import type { ProductItem } from '../store/useAppStore';
import { API_BASE_URL } from '../config';
import BudgetSlider from '../components/BudgetSlider';
import OccasionPicker from '../components/OccasionPicker';
import { 
  Sparkles, Search, Compass, ExternalLink, HelpCircle, 
  Mic, MicOff, Palette
} from 'lucide-react';

interface MoodOption {
  id: string;
  name: string;
  desc: string;
  bgClass: string;
}

export default function Home() {
  const navigate = useNavigate();
  const { user, gender, setGender, style, setStyle, mood, setMood } = useAppStore();
  const [activeTab, setActiveTab] = useState<'ai' | 'catalog'>('ai');

  // Search Catalog State
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery), 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);
  const [searchCategory, setSearchCategory] = useState<string>('all');
  const [searchGender, setSearchGender] = useState<string>('all');

  // Voice recognition listening state
  const [isListening, setIsListening] = useState(false);

  // Fetch catalog products from Myntra live scraper when search parameters change
  const { data: catalogData, isLoading: isCatalogLoading } = useQuery<{ products: ProductItem[] }>({
    queryKey: ['catalogSearch', debouncedQuery, searchCategory, searchGender],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE_URL}/api/products/search`, {
        params: {
          q: debouncedQuery,
          category: searchCategory,
          gender: searchGender
        }
      });
      return response.data;
    },
    enabled: activeTab === 'catalog',
    staleTime: 10000
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('/results');
  };

  const startSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Browser Speech Recognition is not supported. Please use Google Chrome or Microsoft Edge.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.lang = 'en-IN'; // support Indian accents
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onresult = (event: any) => {
      const resultText = event.results[0][0].transcript;
      setStyle(resultText);
    };

    recognition.start();
  };

  // Filter Catalog Products (now handled dynamically by live scraper backend)
  const filteredProducts = catalogData?.products || [];

  const API_IMAGE_BASE = `${API_BASE_URL}/images`;

  const moodsList: MoodOption[] = [
    { id: 'default', name: 'Standard Mix', desc: 'Balanced styling defaults', bgClass: 'bg-paper-dim border-line' },
    { id: 'dark_academia', name: 'Dark Academia', desc: 'Dark tweeds, wool, smart collars', bgClass: 'bg-[#2E2824]/90 text-[#EAE4D4] border-[#2E2824]' },
    { id: 'boho_chic', name: 'Boho Chic', desc: 'Relaxed fits, organic, floral patterns', bgClass: 'bg-[#E8A23D]/10 text-ink border-[#E8A23D]/30' },
    { id: 'cozy_winter', name: 'Cozy Winter', desc: 'Warm layers, knits, hoodies', bgClass: 'bg-[#2E3861]/90 text-paper border-[#2E3861]' },
    { id: 'cyberpunk', name: 'Cyberpunk Retro', desc: 'Neon highlights, bold graphic designs', bgClass: 'bg-[#E85C41]/10 text-ink border-[#E85C41]/30' }
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      
      {/* Dashboard Welcome Header */}
      {user?.isLoggedIn ? (
        <div className="space-y-2 border-b border-line pb-6">
          <span className="font-mono text-[9px] uppercase tracking-widest text-coral font-bold bg-coral/5 px-2.5 py-1 rounded-[1px] border border-coral/10">
            Welcome back, member
          </span>
          <h2 className="text-3xl font-display font-extrabold text-ink tracking-tight">
            Greetings, {user.name}
          </h2>
          <p className="text-xs text-ink/60 font-mono">
            Size: <span className="font-bold">{user.sizePreference}</span> • 
            Brand: <span className="font-bold">{user.brandPreference}</span> • 
            Silhouette: <span className="font-bold capitalize">{user.bodyShape}</span>
          </p>
        </div>
      ) : (
        <div className="space-y-2 border-b border-line pb-6">
          <span className="font-mono text-[9px] uppercase tracking-widest text-coral font-bold bg-coral/5 px-2.5 py-1 rounded-[1px] border border-coral/10">
            Anonymous Trial Mode
          </span>
          <h2 className="text-3xl font-display font-extrabold text-ink tracking-tight">
            AI Budget Outfit Builder
          </h2>
          <p className="text-xs text-coral font-mono font-bold uppercase tracking-wider">
            Guest Generation trial limit: 2 runs left
          </p>
        </div>
      )}

      {/* Generator Form Section */}
      <div className="space-y-8">

      {/* Selector Tabs */}
      <div className="flex border-b border-line text-xs font-mono">
        <button
          onClick={() => setActiveTab('ai')}
          className={`flex items-center justify-center gap-2 px-6 py-3 border-b-2 font-bold cursor-pointer ${
            activeTab === 'ai' ? 'border-ink text-ink' : 'border-transparent text-ink/40'
          }`}
        >
          <Sparkles className="w-4 h-4 text-coral" />
          <span>AI Outfit Builder</span>
        </button>
        <button
          onClick={() => setActiveTab('catalog')}
          className={`flex items-center justify-center gap-2 px-6 py-3 border-b-2 font-bold cursor-pointer ${
            activeTab === 'catalog' ? 'border-ink text-ink' : 'border-transparent text-ink/40'
          }`}
        >
          <Compass className="w-4 h-4 text-sage" />
          <span>Browse Catalog Search</span>
        </button>
      </div>

      {/* TAB 1: AI OUTFIT GENERATOR */}
      {activeTab === 'ai' && (
        <form onSubmit={handleSearchSubmit} className="space-y-6">
          
          {/* Gender Filter & Style Direction Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            
            {/* Gender Selection */}
            <div className="bg-[#FBF9F3] border border-line rounded-[2px] p-6 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="font-display font-bold text-base text-ink mb-1">
                  Gender Filter
                </h3>
                <p className="text-xs opacity-60 mb-5 font-sans">
                  Tailors catalog selections and category choices
                </p>
              </div>
              
              <div className="grid grid-cols-3 gap-2">
                {(['womens', 'mens', 'unisex'] as const).map((g) => {
                  const isActive = gender === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={`py-3.5 px-2 rounded-[2px] border text-[11px] font-mono font-bold uppercase tracking-wider transition duration-150 cursor-pointer ${
                        isActive
                          ? 'bg-ink border-ink text-paper shadow-sm'
                          : 'bg-transparent border-line text-ink/65 hover:bg-slate-100/50 hover:border-ink'
                      }`}
                    >
                      {g}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Style Direction Input with Voice recognition */}
            <div className="bg-[#FBF9F3] border border-line rounded-[2px] p-6 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="font-display font-bold text-base text-ink mb-1">
                  Style Direction
                </h3>
                <p className="text-xs opacity-60 mb-5 font-sans">
                  Specify style keyword or click the mic to speak
                </p>
              </div>

              <div className="relative flex items-center">
                <input
                  type="text"
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  placeholder={isListening ? "Listening..." : "e.g. ethnic, modern, retro, minimalist..."}
                  className={`w-full pl-10 pr-12 py-3.5 rounded-[2px] bg-transparent border text-xs focus:outline-none focus:border-ink font-mono text-ink placeholder-ink/40 ${
                    isListening ? 'border-coral/50 animate-pulse' : 'border-line'
                  }`}
                />
                <Sparkles className="w-3.5 h-3.5 text-ink/40 absolute left-3.5 top-[18px]" />
                
                <button
                  type="button"
                  onClick={startSpeechRecognition}
                  className={`absolute right-2 px-2.5 py-1.5 rounded transition cursor-pointer ${
                    isListening ? 'bg-coral text-paper animate-ping' : 'bg-transparent text-ink/40 hover:text-coral'
                  }`}
                >
                  {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

          </div>

          {/* Budget Slider */}
          <BudgetSlider />

          {/* Occasion Selector */}
          <OccasionPicker />

          {/* Visual Moodboard Picker */}
          <div className="w-full bg-[#FBF9F3] border border-line rounded-[2px] p-6 shadow-sm">
            <h3 className="font-display font-bold text-base text-ink mb-1 flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-coral" /> Select Style Moodboard
            </h3>
            <p className="text-xs opacity-60 mb-5 font-sans">
              Inject thematic aesthetic guidelines into the styling engine
            </p>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
              {moodsList.map((m) => {
                const isActive = mood === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMood(m.id)}
                    className={`p-4 rounded-[2px] border text-left flex flex-col justify-between min-h-[96px] transition cursor-pointer relative ${
                      isActive 
                        ? 'ring-2 ring-coral border-transparent scale-102 shadow-md' 
                        : 'opacity-70 hover:opacity-100'
                    } ${m.bgClass}`}
                  >
                    <div>
                      <span className="font-display font-extrabold text-[11px] block tracking-tight">
                        {m.name}
                      </span>
                      <span className="font-sans text-[9px] opacity-75 mt-1 block leading-relaxed">
                        {m.desc}
                      </span>
                    </div>
                    {isActive && (
                      <span className="absolute bottom-2 right-2 text-[8px] font-mono tracking-widest bg-coral text-paper px-1.5 py-0.5 rounded-[1px] font-bold">
                        ACTIVE
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search Action CTA */}
          <div className="flex justify-start pt-2">
            <button
              type="submit"
              className="px-10 py-4 bg-ink text-paper border border-ink hover:translate-y-[-2px] transition duration-150 font-semibold text-sm rounded-[2px] cursor-pointer flex items-center gap-2"
            >
              <span>See Styled Outfits</span>
              <span className="font-mono">→</span>
            </button>
          </div>

        </form>
      )}

      {/* TAB 2: DIRECT CATALOG SEARCH BROWSER */}
      {activeTab === 'catalog' && (
        <div className="space-y-6">
          
          {/* Direct Search Bar Controls */}
          <div className="bg-[#FBF9F3] border border-line rounded-[2px] p-6 shadow-sm space-y-5">
            <div className="relative">
              <input
                type="text"
                placeholder="Search products by brand, title, or tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-line rounded-[2px] text-xs focus:outline-none focus:border-ink font-mono text-ink bg-transparent"
              />
              <Search className="w-4 h-4 text-ink/40 absolute left-3.5 top-3.5" />
            </div>

            {/* Sub-Filters: Category & Gender */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Category selector */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono uppercase opacity-55 block">Category Filter</label>
                <select
                  value={searchCategory}
                  onChange={(e) => setSearchCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-line rounded-[2px] text-xs focus:outline-none focus:border-ink font-mono text-ink bg-transparent"
                >
                  <option value="all">All Categories</option>
                  <option value="shirt">Shirts / Tops</option>
                  <option value="trouser">Trousers / Jeans</option>
                  <option value="ethnic_wear">Ethnic / Traditional</option>
                  <option value="shoes">Shoes / Footwear</option>
                  <option value="bag">Bags / Backpacks</option>
                  <option value="watch">Watches</option>
                </select>
              </div>

              {/* Gender selector */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono uppercase opacity-55 block">Gender Fit</label>
                <select
                  value={searchGender}
                  onChange={(e) => setSearchGender(e.target.value)}
                  className="w-full px-3 py-2 border border-line rounded-[2px] text-xs focus:outline-none focus:border-ink font-mono text-ink bg-transparent"
                >
                  <option value="all">All Genders</option>
                  <option value="womens">Womens</option>
                  <option value="mens">Mens</option>
                  <option value="unisex">Unisex</option>
                </select>
              </div>

            </div>
          </div>

          {/* Skeletons during Loading */}
          {isCatalogLoading && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-pulse">
              {[1, 2, 3, 4].map(n => (
                <div key={n} className="bg-line/10 h-64 rounded-[2px] border border-line"></div>
              ))}
            </div>
          )}

          {/* Products Grid */}
          {!isCatalogLoading && filteredProducts.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {filteredProducts.map((product, idx) => (
                <div 
                  key={product.productUrl + idx} 
                  className="bg-[#FFFDF8] border border-line rounded-[2px] p-4 flex flex-col justify-between hover:translate-y-[-2px] transition duration-150"
                >
                  <div>
                    {/* Visual Thumbnail */}
                    <div className="relative w-full h-36 bg-[#F7F5EC] overflow-hidden rounded-[1px] border border-line/50">
                      <img
                        src={(product.localImagePath || '').startsWith('http') ? product.localImagePath : `${API_IMAGE_BASE}/${product.localImagePath || ''}`}
                        alt={product.title}
                        className="w-full h-full object-cover object-top"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=500&auto=format&fit=crop&q=60';
                        }}
                      />
                      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 bg-ink/75 text-[8px] text-paper font-mono font-bold tracking-wider rounded-[1px] uppercase">
                        {product.gender}
                      </span>
                    </div>

                    {/* Metadata details */}
                    <div className="mt-3 space-y-1">
                      <div className="font-mono text-[9px] uppercase tracking-wide opacity-40">
                        {product.brand}
                      </div>
                      <h4 className="font-display font-bold text-xs text-ink line-clamp-2 leading-tight">
                        {product.title}
                      </h4>
                    </div>
                  </div>

                  {/* Pricing and Action Link */}
                  <div className="mt-4 pt-3 border-t border-line border-dashed flex justify-between items-center font-mono">
                    <span className="font-bold text-sm text-coral">
                      ₹{product.price}
                    </span>
                    <a
                      href={product.productUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 bg-line/10 hover:bg-line/35 rounded transition text-ink"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                </div>
              ))}
            </div>
          )}

          {/* Empty Results */}
          {!isCatalogLoading && filteredProducts.length === 0 && (
            <div className="text-center py-12 bg-[#FBF9F3] border border-line rounded-[2px] p-6 max-w-sm mx-auto">
              <HelpCircle className="w-10 h-10 text-ink/30 mx-auto mb-3" />
              <h3 className="font-display font-bold text-ink text-sm">No items matched</h3>
              <p className="text-[11px] opacity-60 mt-1 font-sans leading-relaxed">
                Could not find any items matching "{searchQuery}" in category "{searchCategory}". Try adjusting your filters.
              </p>
            </div>
          )}

        </div>
      )}

      </div>
    </div>
  );
}
