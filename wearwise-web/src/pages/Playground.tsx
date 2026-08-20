import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useAppStore } from '../store/useAppStore';
import type { ProductItem, Outfit } from '../store/useAppStore';
import { API_BASE_URL } from '../config';
import { HelpCircle, Plus, Trash2, Heart, CheckCircle2, Search, ExternalLink, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

type ActiveSlotType = 'top' | 'bottom' | 'shoes' | 'accessories';

import LockedFeatureGate from '../components/LockedFeatureGate';

export default function Playground() {
  const navigate = useNavigate();
  const { 
    user,
    budget, 
    gender, 
    saveOutfit, 
    playgroundTemplate, 
    setPlaygroundTemplate,
    colorSeason,
    prioritizeSeasonColors
  } = useAppStore();

  if (!user?.isLoggedIn) {
    return (
      <LockedFeatureGate
        featureName="Dressing Playground Rack"
        description="Mix and match individual apparel, trousers, shoes, and jewelry on a virtual hanger rack, or use AI Auto-Complete to build outfits over locked garments."
      />
    );
  }

  // Selected Rack Items State (4 hanger slots)
  const [top, setTop] = useState<ProductItem | null>(null);
  const [bottom, setBottom] = useState<ProductItem | null>(null);
  const [shoes, setShoes] = useState<ProductItem | null>(null);
  const [accessories, setAccessories] = useState<ProductItem | null>(null); // Represents Watch / Bag / Belts / Jewelry

  // Selector Active Slot Panel
  const [activeSlot, setActiveSlot] = useState<ActiveSlotType | null>(null);

  // Custom metadata input & styling states
  const [customTitle, setCustomTitle] = useState('My Custom Assembled look');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isAutocompleting, setIsAutocompleting] = useState(false);

  // Load preset outfit from templates
  useEffect(() => {
    if (playgroundTemplate) {
      // Clear current slots first to ensure correct loading
      setTop(null);
      setBottom(null);
      setShoes(null);
      setAccessories(null);

      // Load products
      playgroundTemplate.items.forEach(item => {
        if (item.category === 'shirt' || item.category === 'ethnic_wear') {
          setTop(item);
        } else if (item.category === 'trouser') {
          setBottom(item);
        } else if (item.category === 'shoes') {
          setShoes(item);
        } else if (
          item.category === 'bag' || 
          item.category === 'watch' || 
          item.category === 'belt' || 
          item.category === 'jewellery'
        ) {
          setAccessories(item);
        }
      });

      // Populate custom title
      setCustomTitle(playgroundTemplate.title);

      // Clear layout reference from Zustand
      setPlaygroundTemplate(null);
    }
  }, [playgroundTemplate, setPlaygroundTemplate]);

  // Local modal search states & pagination
  const [modalSearchQuery, setModalSearchQuery] = useState('');
  const [modalDebouncedQuery, setModalDebouncedQuery] = useState('');
  const [modalGender, setModalGender] = useState(gender);
  const [visibleCount, setVisibleCount] = useState(12);

  // Sync modalGender with profile gender when profile gender changes
  useEffect(() => {
    setModalGender(gender);
  }, [gender]);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => setModalDebouncedQuery(modalSearchQuery), 500);
    return () => clearTimeout(timer);
  }, [modalSearchQuery]);

  // Reset search state and pagination when modal is opened/closed or slot category changes
  useEffect(() => {
    setModalSearchQuery('');
    setModalDebouncedQuery('');
    setVisibleCount(12);
  }, [activeSlot]);

  // Map active slot to search category
  const slotCategoryMap: Record<string, string> = {
    top: 'shirt',
    bottom: 'trouser',
    shoes: 'shoes',
    accessories: 'watch'
  };
  const searchCat = activeSlot ? (slotCategoryMap[activeSlot] || 'all') : 'all';

  // Fetch live catalog from Myntra scraper filtered by slot, gender, and keyword search
  const { data: catalogData, isLoading } = useQuery<{ products: ProductItem[] }>({
    queryKey: ['playgroundSearch', searchCat, modalGender, modalDebouncedQuery],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE_URL}/api/products/search`, {
        params: {
          q: modalDebouncedQuery,
          category: searchCat,
          gender: modalGender
        }
      });
      return response.data;
    },
    enabled: !!activeSlot,
    staleTime: 15000
  });

  const allProducts = catalogData?.products || [];

  // Filter items matching active slot and gender constraints
  const getSlotCandidates = () => {
    if (!activeSlot) return [];
    return allProducts;
  };

  const handleSelectItem = (item: ProductItem) => {
    if (activeSlot === 'top') setTop(item);
    if (activeSlot === 'bottom') setBottom(item);
    if (activeSlot === 'shoes') setShoes(item);
    if (activeSlot === 'accessories') setAccessories(item);
    setActiveSlot(null);
  };

  const handleClearSlot = (slot: ActiveSlotType) => {
    if (slot === 'top') setTop(null);
    if (slot === 'bottom') setBottom(null);
    if (slot === 'shoes') setShoes(null);
    if (slot === 'accessories') setAccessories(null);
  };

  const handleAutoCompleteOutfit = async () => {
    setIsAutocompleting(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/api/recommend/complete`, {
        lockedItems: {
          top,
          bottom,
          shoes,
          accessories
        },
        budget,
        gender,
        colorSeason,
        prioritizeSeasonColors
      });

      const data = response.data;
      if (data.success && data.items) {
        data.items.forEach((item: ProductItem) => {
          const cat = (item.category || '').toLowerCase();
          if (cat === 'shirt' || cat === 'top' || cat === 'ethnic_wear' || cat.includes('wear')) {
            setTop(item);
          } else if (cat === 'trouser' || cat === 'bottom') {
            setBottom(item);
          } else if (cat === 'shoes' || cat === 'footwear') {
            setShoes(item);
          } else if (cat === 'watch' || cat === 'bag' || cat === 'accessory' || cat === 'accessories') {
            setAccessories(item);
          }
        });
        
        // Auto-update outfit title if it's the default
        if (customTitle === 'My Custom Assembled look') {
          setCustomTitle('AI Smart Coordinated Look');
        }
      }
    } catch (err: any) {
      console.error('Autocomplete Error:', err);
      alert(err.response?.data?.message || 'Failed to complete outfit with AI. Try clearing some slots or adjusting your budget.');
    } finally {
      setIsAutocompleting(false);
    }
  };

  // Calculate prices
  const totalPrice = 
    (top?.price || 0) + 
    (bottom?.price || 0) + 
    (shoes?.price || 0) + 
    (accessories?.price || 0);

  const isUnderBudget = totalPrice <= budget;

  const handleSaveOutfit = () => {
    const itemsList: ProductItem[] = [];
    if (top) itemsList.push(top);
    if (bottom) itemsList.push(bottom);
    if (shoes) itemsList.push(shoes);
    if (accessories) itemsList.push(accessories);

    if (itemsList.length === 0) {
      alert('Please add at least one item to save the outfit.');
      return;
    }

    const newOutfit: Outfit = {
      title: customTitle,
      stylingNote: `Custom outfit manually compiled in the Wearwise Playground rack. Target gender fit: ${gender.toUpperCase()}.`,
      totalPrice: totalPrice,
      items: itemsList
    };

    saveOutfit(newOutfit);
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      navigate('/saved');
    }, 1500);
  };

  const candidates = getSlotCandidates();
  const API_IMAGE_BASE = `${API_BASE_URL}/images`;

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Page Header */}
      <div className="pb-4 border-b border-line">
        <div className="font-mono text-[10px] font-bold text-ink/50 uppercase tracking-widest">
          Wearwise Dressing Room
        </div>
        <h2 className="text-3xl font-display font-extrabold text-ink tracking-tight mt-1">
          Mix-and-Match Playground
        </h2>
        <p className="text-xs opacity-60 mt-1 font-sans">
          Select hanger slots, browse catalog items, and drag-swap pieces to design your perfect custom look.
        </p>
      </div>

      {/* Main Studio Area */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN: Visual Closet Rack */}
        <div className="md:col-span-2 space-y-6">
          
          {/* Custom title input slip */}
          <div className="bg-[#FFFDF8] border border-line rounded-[2px] p-5 shadow-sm space-y-3">
            <label className="text-[10px] font-mono uppercase opacity-55 block">Outfit Title</label>
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Give your custom outfit a name..."
              className="w-full px-3 py-2.5 border border-line rounded-[2px] text-xs focus:outline-none focus:border-ink font-display font-bold text-ink bg-transparent"
            />
          </div>

          {/* Visual Clothes Rack Grid */}
          <div className="bg-[#F7F5EC] border border-line rounded-[2px] p-8 min-h-[520px] flex flex-col justify-between relative shadow-inner">
            
            {/* Hanging rack bar */}
            <div className="absolute top-[38px] left-6 right-6 h-[4px] bg-slate-400 rounded-full shadow-md z-10 flex justify-between px-6">
              <span className="w-1.5 h-6 bg-slate-500/80 -mt-1 rounded"></span>
              <span className="w-1.5 h-6 bg-slate-500/80 -mt-1 rounded"></span>
            </div>

            {/* Hangers slots (2x2 grid for larger, more visible items) */}
            <div className="grid grid-cols-2 gap-6 pt-12">
              
              {/* Slot 1: TOP */}
              <div className="flex flex-col items-center">
                <div className="font-mono text-[9px] uppercase tracking-wide opacity-50 mb-2.5">
                  1. Tops / Shirts
                </div>
                {top ? (
                  <div className="relative group w-full bg-[#FFFDF8] border border-line rounded-[2px] p-3 flex flex-col justify-between shadow-sm">
                    <img
                      src={(top.localImagePath || '').startsWith('http') ? top.localImagePath : `${API_IMAGE_BASE}/${top.localImagePath || ''}`}
                      alt={top.title}
                      className="w-full h-44 object-cover object-top rounded-[1px]"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=500&auto=format&fit=crop&q=60';
                      }}
                    />
                    <div className="mt-2 text-center">
                      <span className="font-mono text-[11px] font-bold block truncate">{top.brand}</span>
                      <span className="font-display text-xs text-ink/70 block truncate mt-0.5 leading-tight">{top.title}</span>
                      <span className="font-mono text-sm text-coral font-bold block mt-1">₹{top.price}</span>
                    </div>
                    {top.productUrl && (
                      <a
                        href={top.productUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="absolute -top-1.5 -left-1.5 bg-[#FFFDF8] text-ink p-1 rounded-full border border-line cursor-pointer hover:scale-105 z-20 flex items-center justify-center shadow-sm"
                        title="View product details on Myntra"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      onClick={() => handleClearSlot('top')}
                      className="absolute -top-1.5 -right-1.5 bg-coral text-paper p-1 rounded-full border border-line cursor-pointer hover:scale-105"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setActiveSlot('top')}
                    className="w-full h-64 rounded-[2px] border border-dashed border-line flex flex-col items-center justify-center bg-[#FFFDF8]/40 hover:bg-[#FFFDF8] transition cursor-pointer"
                  >
                    <Plus className="w-6 h-6 text-ink/30" />
                    <span className="text-[10px] font-mono mt-1 opacity-50">Hang Top</span>
                  </button>
                )}
              </div>

              {/* Slot 2: BOTTOM */}
              <div className="flex flex-col items-center">
                <div className="font-mono text-[9px] uppercase tracking-wide opacity-50 mb-2.5">
                  2. Bottoms / Pants
                </div>
                {bottom ? (
                  <div className="relative group w-full bg-[#FFFDF8] border border-line rounded-[2px] p-3 flex flex-col justify-between shadow-sm">
                    <img
                      src={(bottom.localImagePath || '').startsWith('http') ? bottom.localImagePath : `${API_IMAGE_BASE}/${bottom.localImagePath || ''}`}
                      alt={bottom.title}
                      className="w-full h-44 object-cover object-top rounded-[1px]"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=500&auto=format&fit=crop&q=60';
                      }}
                    />
                    <div className="mt-2 text-center">
                      <span className="font-mono text-[11px] font-bold block truncate">{bottom.brand}</span>
                      <span className="font-display text-xs text-ink/70 block truncate mt-0.5 leading-tight">{bottom.title}</span>
                      <span className="font-mono text-sm text-coral font-bold block mt-1">₹{bottom.price}</span>
                    </div>
                    {bottom.productUrl && (
                      <a
                        href={bottom.productUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="absolute -top-1.5 -left-1.5 bg-[#FFFDF8] text-ink p-1 rounded-full border border-line cursor-pointer hover:scale-105 z-20 flex items-center justify-center shadow-sm"
                        title="View product details on Myntra"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      onClick={() => handleClearSlot('bottom')}
                      className="absolute -top-1.5 -right-1.5 bg-coral text-paper p-1 rounded-full border border-line cursor-pointer hover:scale-105"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setActiveSlot('bottom')}
                    className="w-full h-64 rounded-[2px] border border-dashed border-line flex flex-col items-center justify-center bg-[#FFFDF8]/40 hover:bg-[#FFFDF8] transition cursor-pointer"
                  >
                    <Plus className="w-6 h-6 text-ink/30" />
                    <span className="text-[10px] font-mono mt-1 opacity-50">Hang Bottom</span>
                  </button>
                )}
              </div>

              {/* Slot 3: SHOES */}
              <div className="flex flex-col items-center">
                <div className="font-mono text-[9px] uppercase tracking-wide opacity-50 mb-2.5">
                  3. Shoes / Footwear
                </div>
                {shoes ? (
                  <div className="relative group w-full bg-[#FFFDF8] border border-line rounded-[2px] p-3 flex flex-col justify-between shadow-sm">
                    <img
                      src={(shoes.localImagePath || '').startsWith('http') ? shoes.localImagePath : `${API_IMAGE_BASE}/${shoes.localImagePath || ''}`}
                      alt={shoes.title}
                      className="w-full h-44 object-cover object-top rounded-[1px]"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=500&auto=format&fit=crop&q=60';
                      }}
                    />
                    <div className="mt-2 text-center">
                      <span className="font-mono text-[11px] font-bold block truncate">{shoes.brand}</span>
                      <span className="font-display text-xs text-ink/70 block truncate mt-0.5 leading-tight">{shoes.title}</span>
                      <span className="font-mono text-sm text-coral font-bold block mt-1">₹{shoes.price}</span>
                    </div>
                    {shoes.productUrl && (
                      <a
                        href={shoes.productUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="absolute -top-1.5 -left-1.5 bg-[#FFFDF8] text-ink p-1 rounded-full border border-line cursor-pointer hover:scale-105 z-20 flex items-center justify-center shadow-sm"
                        title="View product details on Myntra"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      onClick={() => handleClearSlot('shoes')}
                      className="absolute -top-1.5 -right-1.5 bg-coral text-paper p-1 rounded-full border border-line cursor-pointer hover:scale-105"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setActiveSlot('shoes')}
                    className="w-full h-64 rounded-[2px] border border-dashed border-line flex flex-col items-center justify-center bg-[#FFFDF8]/40 hover:bg-[#FFFDF8] transition cursor-pointer"
                  >
                    <Plus className="w-6 h-6 text-ink/30" />
                    <span className="text-[10px] font-mono mt-1 opacity-50">Hang Footwear</span>
                  </button>
                )}
              </div>

              {/* Slot 4: ACCESSORIES */}
              <div className="flex flex-col items-center">
                <div className="font-mono text-[9px] uppercase tracking-wide opacity-50 mb-2.5">
                  4. Accessories
                </div>
                {accessories ? (
                  <div className="relative group w-full bg-[#FFFDF8] border border-line rounded-[2px] p-3 flex flex-col justify-between shadow-sm">
                    <img
                      src={(accessories.localImagePath || '').startsWith('http') ? accessories.localImagePath : `${API_IMAGE_BASE}/${accessories.localImagePath || ''}`}
                      alt={accessories.title}
                      className="w-full h-44 object-cover object-top rounded-[1px]"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=500&auto=format&fit=crop&q=60';
                      }}
                    />
                    <div className="mt-2 text-center">
                      <span className="font-mono text-[11px] font-bold block truncate">{accessories.brand}</span>
                      <span className="font-display text-xs text-ink/70 block truncate mt-0.5 leading-tight">{accessories.title}</span>
                      <span className="font-mono text-sm text-coral font-bold block mt-1">₹{accessories.price}</span>
                    </div>
                    {accessories.productUrl && (
                      <a
                        href={accessories.productUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="absolute -top-1.5 -left-1.5 bg-[#FFFDF8] text-ink p-1 rounded-full border border-line cursor-pointer hover:scale-105 z-20 flex items-center justify-center shadow-sm"
                        title="View product details on Myntra"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      onClick={() => handleClearSlot('accessories')}
                      className="absolute -top-1.5 -right-1.5 bg-coral text-paper p-1 rounded-full border border-line cursor-pointer hover:scale-105"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setActiveSlot('accessories')}
                    className="w-full h-64 rounded-[2px] border border-dashed border-line flex flex-col items-center justify-center bg-[#FFFDF8]/40 hover:bg-[#FFFDF8] transition cursor-pointer"
                  >
                    <Plus className="w-6 h-6 text-ink/30" />
                    <span className="text-[10px] font-mono mt-1 opacity-50">Hang Accessories</span>
                  </button>
                )}
              </div>
            </div>

            {/* Auto-Style with AI button */}
            <div className="mt-8 pt-6 border-t border-line border-dashed flex justify-center">
              <button
                onClick={handleAutoCompleteOutfit}
                disabled={isAutocompleting || (!top && !bottom && !shoes && !accessories)}
                className={`px-6 py-3 rounded-[2px] font-mono text-xs uppercase tracking-wider font-bold transition cursor-pointer flex items-center justify-center gap-2 ${
                  (!top && !bottom && !shoes && !accessories)
                    ? 'bg-line/20 text-ink/30 border border-line cursor-not-allowed'
                    : 'bg-coral text-paper border border-coral hover:translate-y-[-1px] hover:shadow-md'
                }`}
              >
                {isAutocompleting ? (
                  <>
                    <span className="animate-spin inline-block w-3.5 h-3.5 border-2 border-paper border-t-transparent rounded-full" />
                    Completing Look...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-paper fill-current animate-pulse" />
                    AI Auto-Complete Look
                  </>
                )}
              </button>
            </div>

          </div>
        </div>

        {/* RIGHT COLUMN: Outfit details, price Slip, and selectors side pane */}
        <div className="space-y-6">
          
          {/* Custom outfit bill receipt breakdown */}
          <div className="receipt relative flex flex-col justify-between bg-[#FFFDF8] border border-line rounded-[2px]">
            <div className="text-center pb-4 border-b border-line border-dashed flex flex-col items-center">
              <div className="font-mono text-[10px] uppercase tracking-[0.15em] opacity-40">
                Playground Slip receipt
              </div>
              <h3 className="font-display font-extrabold text-base mt-1 text-ink">
                Custom Bill
              </h3>
            </div>

            {/* Price list */}
            <div className="mt-4 space-y-3 font-mono text-xs">
              <div className="flex justify-between">
                <span className="opacity-50">1. Top / Shirt</span>
                <span className="font-bold">₹{top?.price || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-50">2. Bottom / Pants</span>
                <span className="font-bold">₹{bottom?.price || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-50">3. Footwear</span>
                <span className="font-bold">₹{shoes?.price || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-50">4. Accessories</span>
                <span className="font-bold">₹{accessories?.price || 0}</span>
              </div>
              
              <div className="border-t border-line border-dashed pt-4 flex justify-between items-center mt-4">
                <div>
                  <span className="text-[9px] uppercase tracking-wide opacity-50 block">Bill Sum Price</span>
                  <span className="text-xl font-extrabold text-ink">₹{totalPrice}</span>
                </div>
                
                {/* Stamp */}
                {totalPrice > 0 && (
                  <div className={`stamp ${isUnderBudget ? 'show' : 'over show'}`}>
                    {isUnderBudget ? 'UNDER BUDGET' : 'OVER BUDGET'}
                  </div>
                )}
              </div>
            </div>

            {/* Save CTA */}
            <div className="mt-6 border-t border-line border-dashed pt-4">
              {saveSuccess ? (
                <div className="bg-sage/5 border border-sage/10 p-3 rounded-[2px] flex items-center justify-center text-sage text-xs font-mono font-bold uppercase animate-pulse">
                  <CheckCircle2 className="w-4 h-4 mr-2" /> Slip Bookmarked!
                </div>
              ) : (
                <button
                  onClick={handleSaveOutfit}
                  disabled={totalPrice === 0}
                  className={`w-full py-3.5 text-xs font-mono font-bold uppercase rounded-[2px] transition duration-150 cursor-pointer flex items-center justify-center gap-2 ${
                    totalPrice === 0
                      ? 'bg-line/20 text-ink/30 border border-line cursor-not-allowed'
                      : 'bg-ink text-paper border border-ink hover:translate-y-[-1px]'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5 fill-current" />
                  <span>Bookmark Outfit</span>
                </button>
              )}
            </div>
          </div>

          {/* ACTIVE SELECTOR MODAL OVERLAY */}
          {activeSlot && (
            <div 
              className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4 animate-fade-in"
              onClick={() => setActiveSlot(null)}
            >
              <div 
                className="bg-[#FFFDF8] border border-line rounded-[2px] w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-scale-in"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div className="flex justify-between items-center p-5 border-b border-line border-dashed bg-[#FFFDF8]">
                  <div>
                    <span className="font-mono text-[9px] opacity-40 uppercase block">Playground Closet</span>
                    <h3 className="font-display font-extrabold text-base text-ink uppercase tracking-wide">
                      Select {activeSlot === 'top' ? 'Topwear / Shirt' : activeSlot === 'bottom' ? 'Bottomwear / Trouser' : activeSlot === 'shoes' ? 'Footwear / Shoes' : 'Accessory'}
                    </h3>
                  </div>
                  <button
                    onClick={() => setActiveSlot(null)}
                    className="font-mono text-xs text-coral border border-coral/20 bg-coral/5 px-3 py-1.5 rounded-[2px] uppercase hover:bg-coral hover:text-paper transition cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                {/* Modal Search Bar & Gender Filter */}
                <div className="px-5 py-4 border-b border-line bg-[#FFFDF8] flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      placeholder={`Search ${activeSlot === 'top' ? 'shirts, tshirts, tops' : activeSlot === 'bottom' ? 'jeans, trousers, jogger' : activeSlot === 'shoes' ? 'sneakers, heels, loafers' : 'watches, bags'} by brand, color, or keyword...`}
                      value={modalSearchQuery}
                      onChange={(e) => setModalSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border border-line rounded-[2px] text-xs focus:outline-none focus:border-ink font-mono text-ink bg-transparent"
                    />
                    <Search className="w-3.5 h-3.5 text-ink/40 absolute left-3 top-3" />
                  </div>
                  <div className="w-full sm:w-44">
                    <select
                      value={modalGender}
                      onChange={(e) => setModalGender(e.target.value as 'mens' | 'womens' | 'unisex')}
                      className="w-full px-3 py-2 border border-line rounded-[2px] text-xs focus:outline-none focus:border-ink font-mono text-ink bg-transparent"
                    >
                      <option value="mens">Mens Fit</option>
                      <option value="womens">Womens Fit</option>
                      <option value="unisex">Unisex Fit</option>
                    </select>
                  </div>
                </div>

                {/* Modal Body / Scrollable Grid */}
                <div className="flex-1 overflow-y-auto p-6 bg-[#F7F5EC]">
                  {isLoading ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-pulse">
                      {[1, 2, 3, 4].map(n => (
                        <div key={n} className="bg-line/10 h-64 rounded-[2px] border border-line"></div>
                      ))}
                    </div>
                  ) : candidates.length === 0 ? (
                    <div className="text-center py-16 bg-[#FFFDF8] border border-line rounded-[2px] max-w-sm mx-auto p-6">
                      <HelpCircle className="w-10 h-10 text-ink/30 mx-auto mb-3" />
                      <h4 className="font-display font-bold text-ink text-sm">No items found</h4>
                      <p className="text-[11px] opacity-60 mt-1 font-sans">
                        No Myntra catalog results found for this category and gender fit.
                      </p>
                    </div>
                  ) : (
                    <div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                        {candidates.slice(0, visibleCount).map((item, idx) => (
                          <div
                            key={item.productUrl + idx}
                            onClick={() => handleSelectItem(item)}
                            className="bg-[#FFFDF8] border border-line p-3.5 rounded-[2px] hover:translate-y-[-2px] hover:border-ink transition cursor-pointer flex flex-col justify-between"
                          >
                            <div>
                              {/* Product Image */}
                              <div className="relative w-full h-44 bg-[#F7F5EC] overflow-hidden rounded-[1px] border border-line/50">
                                <img
                                  src={(item.localImagePath || '').startsWith('http') ? item.localImagePath : `${API_IMAGE_BASE}/${item.localImagePath || ''}`}
                                  alt={item.title}
                                  className="w-full h-full object-cover object-top hover:scale-105 transition duration-300"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=500&auto=format&fit=crop&q=60';
                                  }}
                                />
                              </div>

                              {/* Product Details */}
                              <div className="mt-3 space-y-1">
                                <span className="font-mono text-[9px] uppercase tracking-wide opacity-50 block">
                                  {item.brand}
                                </span>
                                <h4 className="font-display font-bold text-xs text-ink line-clamp-2 leading-tight">
                                  {item.title}
                                </h4>
                              </div>
                            </div>

                            {/* Price Tag & Action Buttons */}
                            <div 
                              className="mt-4 pt-2.5 border-t border-line border-dashed flex justify-between items-center"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span className="font-mono text-sm text-coral font-bold">
                                ₹{item.price}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {item.productUrl && (
                                  <a
                                    href={item.productUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-1 bg-line/10 hover:bg-line/35 rounded transition text-ink cursor-pointer"
                                    title="View product on Myntra"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                )}
                                <span 
                                  onClick={() => handleSelectItem(item)}
                                  className="font-mono text-[9px] uppercase px-1.5 py-1 bg-line/15 rounded-[1px] hover:bg-ink hover:text-paper transition cursor-pointer opacity-70 hover:opacity-100"
                                >
                                  Select
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Load More Button */}
                      {candidates.length > visibleCount && (
                        <div className="flex justify-center mt-8 pt-6 border-t border-line border-dashed">
                          <button
                            onClick={() => setVisibleCount(prev => prev + 12)}
                            className="px-6 py-2.5 bg-ink text-paper font-mono text-[10px] font-bold uppercase tracking-wider rounded-[2px] border border-ink hover:bg-transparent hover:text-ink transition cursor-pointer"
                          >
                            Load More Products ({candidates.length - visibleCount} remaining)
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

        </div>

      </div>
      
    </div>
  );
}
