import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useAppStore } from '../store/useAppStore';
import type { ProductItem, Outfit } from '../store/useAppStore';
import { API_BASE_URL } from '../config';
import { useNavigate } from 'react-router-dom';
import { 
  Send, Sparkles, Sliders, Heart, ExternalLink, 
  Trash2, MessageSquare
} from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ActiveOutfitState {
  totalPrice: number;
  whyThisWorks: string;
  stylingNotes: string | null;
  colorStory: {
    relationship: string;
    colors: string[];
  } | null;
  items: ProductItem[];
}

import LockedFeatureGate from '../components/LockedFeatureGate';

export default function ChatStylist() {
  const navigate = useNavigate();
  const { 
    user, budget, gender, colorSeason, prioritizeSeasonColors, 
    savedOutfits, saveOutfit, unsaveOutfit, setPlaygroundTemplate 
  } = useAppStore();

  if (!user?.isLoggedIn) {
    return (
      <LockedFeatureGate
        featureName="Conversational Stylist Chat"
        description="Interact with a personal fashion assistant in real-time to incrementally tweak colors, add accessories, and style outfits dynamically."
      />
    );
  }

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: `Hello! I am your AI Fashion Stylist. Tell me what kind of outfit you would like to build today, or ask me to design a look for a specific occasion!`
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeOutfit, setActiveOutfit] = useState<ActiveOutfitState | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isLoading) return;

    const userMessage = textToSend.trim();
    setInputText('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/api/chat/style`, {
        message: userMessage,
        chatHistory: messages.slice(-8), // Send last 8 messages for context
        currentOutfit: activeOutfit,
        budget,
        gender,
        colorSeason,
        prioritizeSeasonColors
      });

      const data = response.data;
      if (data.success) {
        setMessages(prev => [...prev, { role: 'assistant', content: data.message }]);
        if (data.outfit) {
          setActiveOutfit(data.outfit);
        }
      }
    } catch (err: any) {
      console.error('Chat Styling error:', err);
      setMessages(prev => [
        ...prev, 
        { 
          role: 'assistant', 
          content: err.response?.data?.message || 'Sorry, I ran into an error matching items from Myntra. Please try a different query!' 
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleSaveOutfit = () => {
    if (!activeOutfit) return;

    const outfitTitle = `AI Styled ${activeOutfit.colorStory?.colors[0] || ''} look`.trim();
    const formattedOutfit: Outfit = {
      title: outfitTitle,
      stylingNote: activeOutfit.whyThisWorks + (activeOutfit.stylingNotes ? ` | Styling Tip: ${activeOutfit.stylingNotes}` : ''),
      totalPrice: activeOutfit.totalPrice,
      items: activeOutfit.items
    };

    const isAlreadySaved = savedOutfits.some(o => o.title === outfitTitle);
    if (isAlreadySaved) {
      unsaveOutfit(outfitTitle);
    } else {
      saveOutfit(formattedOutfit);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    }
  };

  const handleExportToPlayground = () => {
    if (!activeOutfit) return;

    const outfitTitle = `AI Styled ${activeOutfit.colorStory?.colors[0] || ''} look`.trim();
    const formattedOutfit: Outfit = {
      title: outfitTitle,
      stylingNote: activeOutfit.whyThisWorks,
      totalPrice: activeOutfit.totalPrice,
      items: activeOutfit.items
    };

    setPlaygroundTemplate(formattedOutfit);
    navigate('/playground');
  };

  const handleRemoveItem = (index: number) => {
    if (!activeOutfit) return;
    const updatedItems = activeOutfit.items.filter((_, idx) => idx !== index);
    const updatedPrice = updatedItems.reduce((sum, item) => sum + item.price, 0);
    setActiveOutfit({
      ...activeOutfit,
      totalPrice: updatedPrice,
      items: updatedItems
    });
  };

  // Quick prompt templates
  const SUGGESTIONS = [
    `Create a formal office look`,
    `Diwali festive guest outfit`,
    `Change the pants color to beige`,
    `Add a brown matching belt`,
    `Make the shoes more casual`
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Header bar */}
      <div className="pb-4 border-b border-line">
        <h2 className="text-3xl font-display font-extrabold text-ink tracking-tight flex items-center gap-2">
          <MessageSquare className="w-7 h-7 text-coral" />
          <span>Interactive AI Stylist Chat</span>
        </h2>
        <p className="font-mono text-xs text-ink/60 mt-1">
          Budget: <span className="text-ink font-bold">₹{budget}</span> • 
          Gender Fit: <span className="text-ink font-bold capitalize">{gender}</span> • 
          Color Season: <span className="text-ink font-bold capitalize">{colorSeason || 'none'}</span>
        </p>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: Chat Feed (5 Cols) */}
        <div className="lg:col-span-5 flex flex-col h-[600px] border border-line rounded-[2px] bg-[#FFFDF8] overflow-hidden shadow-sm">
          
          {/* Channel Name */}
          <div className="bg-[#F7F5EC] border-b border-line px-4 py-3 flex items-center justify-between">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-ink/70">
              Stylist Terminal
            </span>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="font-mono text-[9px] uppercase opacity-50">Active styling context</span>
            </div>
          </div>

          {/* Chat Messages scroll area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono text-xs">
            {messages.map((msg, index) => (
              <div 
                key={index} 
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div 
                  className={`max-w-[85%] rounded-[2px] p-3 border ${
                    msg.role === 'user'
                      ? 'bg-ink text-paper border-ink shadow-sm'
                      : 'bg-[#FDFCF7] text-ink border-line shadow-sm'
                  }`}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                </div>
                <span className="text-[9px] opacity-35 mt-1 px-1">
                  {msg.role === 'user' ? 'You' : 'Stylist AI'}
                </span>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex items-center gap-2 text-coral py-2">
                <span className="animate-spin inline-block w-3.5 h-3.5 border-2 border-coral border-t-transparent rounded-full" />
                <span>AI is styling and live-scraping Myntra...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Prompt chips suggestions */}
          <div className="px-4 py-2 border-t border-line/60 bg-[#FAF9F3] flex gap-2 overflow-x-auto shrink-0 scrollbar-none">
            {SUGGESTIONS.map((s, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(s)}
                disabled={isLoading}
                className="whitespace-nowrap font-mono text-[10px] uppercase font-bold border border-line hover:border-ink px-2.5 py-1.5 rounded-[2px] bg-paper transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {s}
              </button>
            ))}
          </div>

          {/* Message input box */}
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSendMessage(inputText); }}
            className="p-3 border-t border-line bg-[#F7F5EC] flex gap-2 shrink-0"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={isLoading}
              placeholder="Ask stylist: 'Make it a diwali guest look'..."
              className="flex-1 bg-paper border border-line rounded-[2px] px-3.5 py-2 text-xs focus:outline-none focus:border-ink font-mono text-ink"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isLoading}
              className="p-2.5 bg-ink text-paper rounded-[2px] border border-ink hover:bg-transparent hover:text-ink transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* RIGHT COLUMN: Active Outfit Display (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col h-[600px] border border-line rounded-[2px] bg-[#F7F5EC] overflow-hidden relative shadow-inner">
          
          {/* Header metadata slip */}
          <div className="bg-[#FFFDF8] border-b border-line px-5 py-4 flex justify-between items-center shrink-0">
            <div>
              <h3 className="font-display font-extrabold text-sm text-ink uppercase tracking-wide">
                Current Assembled Outfit
              </h3>
              {activeOutfit && activeOutfit.colorStory && (
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="font-mono text-[9px] uppercase tracking-wide opacity-50">
                    {activeOutfit.colorStory.relationship} colorway:
                  </span>
                  <div className="flex gap-1">
                    {activeOutfit.colorStory.colors.map(col => (
                      <span key={col} className="px-1.5 py-0.5 bg-line/20 rounded-[1px] font-mono text-[9px] lowercase font-bold">
                        {col}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {activeOutfit && (
              <div className="text-right">
                <span className="font-mono text-xs opacity-50 block uppercase">Total Cost</span>
                <span className="font-mono text-lg font-bold text-coral">
                  ₹{activeOutfit.totalPrice.toLocaleString('en-IN')}
                </span>
              </div>
            )}
          </div>

          {/* Main Visual showcase */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {!activeOutfit ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto p-4 space-y-3 font-mono opacity-50">
                <Sliders className="w-12 h-12 stroke-[1.2] text-ink/40 animate-pulse" />
                <h4 className="font-display font-bold text-ink text-sm uppercase">Active Outfit Empty</h4>
                <p className="text-[11px] leading-relaxed">
                  Type a prompt in the stylist terminal on the left (e.g. "Assemble a wedding guest look") to see your customized visual closet build here.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                
                {/* Stylist Notes Callout */}
                <div className="bg-[#FFFDF8] border border-dashed border-line p-3.5 rounded-[1px] shadow-sm font-sans text-xs flex gap-2.5 items-start">
                  <Sparkles className="w-4 h-4 text-coral fill-current shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-medium text-ink leading-normal">{activeOutfit.whyThisWorks}</p>
                    {activeOutfit.stylingNotes && (
                      <p className="text-[11px] text-ink/60 italic">Note: {activeOutfit.stylingNotes}</p>
                    )}
                  </div>
                </div>

                {/* Items Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activeOutfit.items.map((item, idx) => (
                    <div 
                      key={item.productUrl + idx}
                      className="bg-[#FFFDF8] border border-line rounded-[2px] p-3 shadow-sm flex flex-col justify-between group hover:border-ink transition"
                    >
                      <div className="flex gap-3">
                        {/* Image */}
                        <div className="relative w-16 h-20 overflow-hidden rounded-[1px] border border-line/45 shrink-0">
                          <img
                            src={item.localImagePath}
                            alt={item.title}
                            className="w-full h-full object-cover object-top"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=500&auto=format&fit=crop&q=60';
                            }}
                          />
                        </div>

                        {/* Text details */}
                        <div className="min-w-0 flex-1">
                          <span className="font-mono text-[9px] opacity-40 block">{item.brand} • {item.category}</span>
                          <h4 className="font-display font-bold text-[11px] text-ink line-clamp-2 leading-snug mt-0.5">
                            {item.title}
                          </h4>
                          <span className="font-mono text-xs text-coral font-bold block mt-1.5">₹{item.price}</span>
                        </div>
                      </div>

                      {/* Card Footer Actions */}
                      <div className="mt-3 pt-2 border-t border-line border-dashed flex justify-between items-center">
                        {item.productUrl ? (
                          <a
                            href={item.productUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[10px] font-mono font-bold uppercase text-ink/65 hover:text-ink inline-flex items-center gap-1 transition"
                          >
                            <span>Buy Item</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-[9px] font-mono opacity-30">No link</span>
                        )}

                        <button
                          onClick={() => handleRemoveItem(idx)}
                          className="p-1 text-ink/35 hover:text-coral transition cursor-pointer"
                          title="Remove item from look"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

              </div>
            )}
          </div>

          {/* Action buttons footer drawer */}
          {activeOutfit && (
            <div className="bg-[#FFFDF8] border-t border-line p-4 flex flex-wrap gap-3 shrink-0 justify-between items-center">
              <span className="font-mono text-[10px] uppercase opacity-40">
                {activeOutfit.items.length} garments matched
              </span>
              <div className="flex gap-2">
                <button
                  onClick={handleToggleSaveOutfit}
                  className="px-4 py-2 bg-transparent text-ink border border-line rounded-[2px] font-mono text-[10px] font-bold uppercase tracking-wider hover:border-ink transition cursor-pointer flex items-center gap-1.5"
                >
                  <Heart className={`w-3.5 h-3.5 ${savedOutfits.some(o => o.title === `AI Styled ${activeOutfit.colorStory?.colors[0] || ''} look`.trim()) ? 'fill-coral text-coral' : ''}`} />
                  <span>{saveSuccess ? 'Saved!' : 'Save Look'}</span>
                </button>
                <button
                  onClick={handleExportToPlayground}
                  className="px-4 py-2 bg-ink text-paper border border-ink rounded-[2px] font-mono text-[10px] font-bold uppercase tracking-wider hover:bg-transparent hover:text-ink transition cursor-pointer flex items-center gap-1.5"
                >
                  <Sliders className="w-3.5 h-3.5 text-sage fill-current" />
                  <span>Playground rack</span>
                </button>
              </div>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
