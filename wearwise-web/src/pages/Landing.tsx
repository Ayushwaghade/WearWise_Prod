import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { animate, createTimeline, stagger } from 'animejs';
import { Sparkles, ArrowRight, MessageSquare, Sliders, Palette, CheckCircle } from 'lucide-react';

export default function Landing() {
  const navigate = useNavigate();
  const { user, setIsAuthOpen } = useAppStore();

  // Refs for anime.js animations
  const containerRef = useRef<HTMLDivElement>(null);
  const heroBadgeRef = useRef<HTMLDivElement>(null);
  const heroTitleRef = useRef<HTMLHeadingElement>(null);
  const heroDescRef = useRef<HTMLParagraphElement>(null);
  const heroCtaRef = useRef<HTMLDivElement>(null);
  const statsCardsRef = useRef<HTMLDivElement>(null);
  const capabilityHeaderRef = useRef<HTMLDivElement>(null);
  const capabilityCardsRef = useRef<HTMLDivElement>(null);
  const comparisonRef = useRef<HTMLDivElement>(null);

  // Auto-redirect logged-in users to the builder
  useEffect(() => {
    if (user?.isLoggedIn) {
      navigate('/builder');
    }
  }, [user, navigate]);

  // Anime.js entrance & continuous floating animations
  useEffect(() => {
    if (user?.isLoggedIn) return;
    if (!heroBadgeRef.current || !heroTitleRef.current || !heroDescRef.current || !heroCtaRef.current) {
      return;
    }

    // 1. Entrance Timeline (Hero Section only)
    const timeline = createTimeline();

    timeline
      .add(heroBadgeRef.current, {
        opacity: [0, 1],
        translateY: [20, 0],
        delay: 150,
        easing: 'easeOutQuart',
        duration: 800
      })
      .add(heroTitleRef.current, {
        opacity: [0, 1],
        translateY: [30, 0],
        duration: 900,
        easing: 'easeOutQuart'
      }, '-=600')
      .add(heroDescRef.current, {
        opacity: [0, 1],
        translateY: [20, 0],
        easing: 'easeOutQuart',
        duration: 800
      }, '-=600')
      .add(heroCtaRef.current, {
        opacity: [0, 1],
        translateY: [20, 0],
        easing: 'easeOutQuart',
        duration: 800
      }, '-=600');

    // 2. Intersection Observer for Scroll Reveals
    const observerOptions = {
      threshold: 0.1,
      rootMargin: '0px 0px -50px 0px'
    };

    const scrollObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          scrollObserver.unobserve(entry.target); // Reveal once
        }
      });
    }, observerOptions);

    const revealElements = document.querySelectorAll('.scroll-reveal');
    revealElements.forEach((el) => scrollObserver.observe(el));

    // 3. Continuous floating loops for cards
    animate('.floating-feature-card', {
      translateY: [0, -10],
      direction: 'alternate',
      loop: true,
      easing: 'easeInOutSine',
      duration: 3500,
      delay: stagger(300)
    });

    animate('.background-blob', {
      rotate: '1turn',
      loop: true,
      duration: 25000,
      easing: 'linear'
    });

    return () => scrollObserver.disconnect();
  }, [user]);

  // 3D Card Interactive Tilt Logic
  const [tiltStyles, setTiltStyles] = useState<Record<number, React.CSSProperties>>({});

  const handleMouseMove3D = (e: React.MouseEvent<HTMLDivElement>, cardIndex: number) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left; // x coordinate inside the card
    const y = e.clientY - rect.top;  // y coordinate inside the card
    
    // Calculate rotation parameters based on mouse offset from center
    const xRot = -((y - rect.height / 2) / rect.height) * 20; // max 20deg tilt
    const yRot = ((x - rect.width / 2) / rect.width) * 20;

    setTiltStyles(prev => ({
      ...prev,
      [cardIndex]: {
        transform: `perspective(1000px) rotateX(${xRot}deg) rotateY(${yRot}deg) scale3d(1.04, 1.04, 1.04)`,
        transition: 'transform 0.1s ease-out',
        boxShadow: '0 20px 30px rgba(0, 0, 0, 0.12)'
      }
    }));
  };

  const handleMouseLeave3D = (cardIndex: number) => {
    setTiltStyles(prev => ({
      ...prev,
      [cardIndex]: {
        transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
        transition: 'transform 0.6s ease-out',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)'
      }
    }));
  };

  // Mock Products list for 3D showcase
  const SHOWCASE_PRODUCTS = [
    {
      name: 'Emerald Formal Shirt',
      price: '₹1,749',
      image: '/emerald_shirt.jpg',
      category: 'Topwear',
      brand: 'Vero Moda / H&M Match'
    },
    {
      name: 'Tan Oxford Brogues',
      price: '₹2,199',
      image: '/tan_shoe.jpg',
      category: 'Footwear',
      brand: 'Red Tape / Provogue'
    },
    {
      name: 'Chronograph Classic Watch',
      price: '₹3,499',
      image: '/wrist_watch.jpg',
      category: 'Accessories',
      brand: 'Fossil / Titan Match'
    }
  ];

  return (
    <div ref={containerRef} className="space-y-24 py-6 relative overflow-hidden">
      
      <style>{`
        .scroll-reveal {
          opacity: 0;
          transform: translateY(40px);
          transition: opacity 1.2s cubic-bezier(0.16, 1, 0.3, 1), transform 1.2s cubic-bezier(0.16, 1, 0.3, 1);
          will-change: opacity, transform;
        }
        .scroll-reveal.is-visible {
          opacity: 1;
          transform: translateY(0);
        }
      `}</style>

      {/* Decorative Floating Background Blobs */}
      <div className="absolute top-10 left-[-100px] w-[300px] h-[300px] bg-coral/5 rounded-full blur-[80px] background-blob pointer-events-none z-0"></div>
      <div className="absolute top-[400px] right-[-100px] w-[350px] h-[350px] bg-sage/5 rounded-full blur-[90px] background-blob pointer-events-none z-0"></div>

      {/* 1. HERO SECTION */}
      <div className="text-center space-y-6 max-w-3xl mx-auto py-10 relative z-10">
        
        {/* Badge */}
        <div 
          ref={heroBadgeRef} 
          className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-coral bg-coral/5 px-4 py-2 rounded-full border border-coral/10 opacity-0"
        >
          <Sparkles className="w-3 h-3 text-coral fill-current animate-pulse" />
          <span>Interactive AI Fashion Assistant</span>
        </div>
        
        {/* Title */}
        <h1 
          ref={heroTitleRef}
          className="text-5xl md:text-7xl font-display font-extrabold tracking-tight text-ink leading-[1.03] opacity-0"
        >
          Dress the occasion.<br />
          Not <em className="text-coral not-italic">your overdraft.</em>
        </h1>
        
        {/* Description */}
        <p 
          ref={heroDescRef}
          className="text-sm md:text-base text-ink/75 leading-relaxed font-sans max-w-xl mx-auto opacity-0"
        >
          Wearwise bridges high-fashion styling with raw budget filters. By dynamically matching live Myntra items, we compile complete outfits that look premium but cost under your strict budget ceiling.
        </p>

        {/* CTA Buttons */}
        <div ref={heroCtaRef} className="pt-6 flex justify-center gap-4 opacity-0">
          <button
            onClick={() => navigate('/builder')}
            className="px-8 py-4 bg-ink text-paper text-xs font-mono font-bold uppercase rounded-[2px] border border-ink hover:bg-transparent hover:text-ink transition cursor-pointer flex items-center gap-2 shadow-lg hover:shadow-xl hover:translate-y-[-1px] duration-150"
          >
            <span>Try for Free</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsAuthOpen(true)}
            className="px-8 py-4 bg-transparent text-ink text-xs font-mono font-bold uppercase rounded-[2px] border border-line hover:bg-line/10 transition cursor-pointer"
          >
            Create Account
          </button>
        </div>
      </div>

      {/* 2. 3D INTERACTIVE PRODUCTS SHOWCASE */}
      <div className="space-y-8 relative z-10 scroll-reveal">
        <div className="text-center space-y-1">
          <span className="font-mono text-[9px] uppercase tracking-wider text-coral font-bold bg-coral/5 border border-coral/10 px-2 py-0.5 rounded-[1px]">
            Hover to Orbit
          </span>
          <h3 className="font-display font-extrabold text-lg text-ink uppercase tracking-wider pt-2">
            3D Garment Inventory Showcase
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {SHOWCASE_PRODUCTS.map((prod, index) => (
            <div
              key={index}
              onMouseMove={(e) => handleMouseMove3D(e, index)}
              onMouseLeave={() => handleMouseLeave3D(index)}
              style={tiltStyles[index]}
              className="bg-[#FFFDF8] border border-line rounded-[2px] p-4 flex flex-col justify-between cursor-pointer group shadow-sm transition-all duration-300 relative overflow-hidden"
            >
              {/* Product Category Flag */}
              <span className="absolute top-3 left-3 bg-ink text-paper text-[8px] font-mono font-bold px-2 py-1 rounded-[1px] uppercase tracking-wider z-10">
                {prod.category}
              </span>

              {/* 3D Floating Product Image */}
              <div className="relative w-full aspect-square overflow-hidden rounded-[1px] border border-line/35 bg-[#FDFCF7]">
                <img
                  src={prod.image}
                  alt={prod.name}
                  className="w-full h-full object-cover object-center transform group-hover:scale-105 transition-transform duration-700"
                />
              </div>

              {/* Product details */}
              <div className="mt-4 pt-3 border-t border-line border-dashed flex justify-between items-end">
                <div className="space-y-0.5">
                  <span className="font-mono text-[9px] opacity-45 block uppercase">{prod.brand}</span>
                  <h4 className="font-display font-bold text-xs text-ink">{prod.name}</h4>
                </div>
                <div className="text-right">
                  <span className="font-mono text-xs font-bold text-coral block">{prod.price}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. STATS BANNER */}
      <div 
        ref={statsCardsRef}
        className="border border-line rounded-[2px] bg-[#FAF9F3] p-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center font-mono relative z-10 scroll-reveal"
      >
        <div className="space-y-1 stats-card-item">
          <span className="text-2xl font-bold text-coral block">₹1,500</span>
          <span className="text-[10px] uppercase opacity-55 block">Avg outfit cost</span>
        </div>
        <div className="space-y-1 stats-card-item border-l border-line border-dashed">
          <span className="text-2xl font-bold text-ink block">45,000+</span>
          <span className="text-[10px] uppercase opacity-55 block">Scraped listings</span>
        </div>
        <div className="space-y-1 stats-card-item border-l border-line border-dashed">
          <span className="text-2xl font-bold text-sage block">100%</span>
          <span className="text-[10px] uppercase opacity-55 block">Budget adherence</span>
        </div>
        <div className="space-y-1 stats-card-item border-l border-line border-dashed">
          <span className="text-2xl font-bold text-ink block">0</span>
          <span className="text-[10px] uppercase opacity-55 block">Overdraft fees</span>
        </div>
      </div>

      {/* 4. CAPABILITIES GRID */}
      <div className="space-y-10 relative z-10 scroll-reveal">
        <div ref={capabilityHeaderRef} className="text-center space-y-2">
          <span className="font-mono text-[9px] uppercase tracking-wider opacity-45">Capabilities</span>
          <h2 className="text-3xl font-display font-extrabold text-ink uppercase tracking-wide">
            Designed for smart shopping
          </h2>
        </div>

        <div ref={capabilityCardsRef} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          <div 
            onClick={() => navigate('/builder')}
            className="bg-[#FFFDF8] border border-line p-7 rounded-[2px] shadow-sm flex items-start gap-4 hover:border-ink transition cursor-pointer group capability-card-item floating-feature-card"
          >
            <div className="p-3 bg-coral/5 rounded-[2px] border border-coral/10 text-coral group-hover:bg-coral group-hover:text-paper transition">
              <Sparkles className="w-5 h-5 fill-current" />
            </div>
            <div className="space-y-1.5">
              <h4 className="font-display font-extrabold text-sm text-ink uppercase tracking-wide flex items-center gap-1.5">
                <span>AI Budget Outfit Builder</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition translate-x-[-4px] group-hover:translate-x-0" />
              </h4>
              <p className="text-xs text-ink/65 leading-relaxed">
                Provide your target budget and style preferences. Our recommendation engine parses live database inventory to build coordinated fits.
              </p>
            </div>
          </div>

          <div 
            onClick={() => setIsAuthOpen(true)}
            className="bg-[#FFFDF8] border border-line p-7 rounded-[2px] shadow-sm flex items-start gap-4 hover:border-ink transition cursor-pointer group capability-card-item floating-feature-card"
          >
            <div className="p-3 bg-sage/5 rounded-[2px] border border-sage/10 text-sage group-hover:bg-sage group-hover:text-paper transition">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h4 className="font-display font-extrabold text-sm text-ink uppercase tracking-wide flex items-center gap-1.5">
                <span>Interactive Stylist Chat</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition translate-x-[-4px] group-hover:translate-x-0" />
              </h4>
              <p className="text-xs text-ink/65 leading-relaxed">
                Hate the pants or want to add a matching leather belt? Refine your fits dynamically with simple conversational cues.
              </p>
            </div>
          </div>

          <div 
            onClick={() => setIsAuthOpen(true)}
            className="bg-[#FFFDF8] border border-line p-7 rounded-[2px] shadow-sm flex items-start gap-4 hover:border-ink transition cursor-pointer group capability-card-item floating-feature-card"
          >
            <div className="p-3 bg-marigold/5 rounded-[2px] border border-marigold/10 text-marigold group-hover:bg-marigold group-hover:text-paper transition">
              <Sliders className="w-5 h-5 fill-current" />
            </div>
            <div className="space-y-1.5">
              <h4 className="font-display font-extrabold text-sm text-ink uppercase tracking-wide flex items-center gap-1.5">
                <span>Dressing Room Playground</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition translate-x-[-4px] group-hover:translate-x-0" />
              </h4>
              <p className="text-xs text-ink/65 leading-relaxed">
                Mix and match individual clothing categories, lock down items, and auto-complete looks using live Myntra items.
              </p>
            </div>
          </div>

          <div 
            onClick={() => setIsAuthOpen(true)}
            className="bg-[#FFFDF8] border border-line p-7 rounded-[2px] shadow-sm flex items-start gap-4 hover:border-ink transition cursor-pointer group capability-card-item floating-feature-card"
          >
            <div className="p-3 bg-coral/5 rounded-[2px] border border-coral/10 text-coral group-hover:bg-coral group-hover:text-paper transition">
              <Palette className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h4 className="font-display font-extrabold text-sm text-ink uppercase tracking-wide flex items-center gap-1.5">
                <span>Seasonal Color Analyst</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition translate-x-[-4px] group-hover:translate-x-0" />
              </h4>
              <p className="text-xs text-ink/65 leading-relaxed">
                Determine your skin undertone color season (Spring, Summer, Autumn, Winter) and shop listings pre-matched to your palette.
              </p>
            </div>
          </div>

        </div>
      </div>

      {/* 5. VALUE COMPARISON TABLE */}
      <div 
        ref={comparisonRef}
        className="border border-line rounded-[2px] bg-paper overflow-hidden shadow-sm relative z-10 scroll-reveal"
      >
        <div className="bg-[#FAF9F3] border-b border-line px-6 py-4">
          <h3 className="font-display font-extrabold text-xs uppercase tracking-wider text-ink">
            Membership Comparison
          </h3>
        </div>
        <table className="w-full text-left font-sans text-xs border-collapse">
          <thead>
            <tr className="border-b border-line bg-[#FAF9F3]/60 font-mono text-[10px] uppercase opacity-60">
              <th className="px-6 py-3">Features</th>
              <th className="px-6 py-3">Anonymous Guest</th>
              <th className="px-6 py-3 text-coral">WearWise Member</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line">
              <td className="px-6 py-4 font-bold text-ink">AI Outfit Generation</td>
              <td className="px-6 py-4 opacity-70">Limit: 2 generations</td>
              <td className="px-6 py-4 text-coral font-bold flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Unlimited</span>
              </td>
            </tr>
            <tr className="border-b border-line">
              <td className="px-6 py-4 font-bold text-ink">Interactive Chat Stylist</td>
              <td className="px-6 py-4 text-coral/60 font-medium">Locked</td>
              <td className="px-6 py-4 opacity-75">Full Access</td>
            </tr>
            <tr className="border-b border-line">
              <td className="px-6 py-4 font-bold text-ink">Color Analyst & Swatches</td>
              <td className="px-6 py-4 text-coral/60 font-medium">Locked</td>
              <td className="px-6 py-4 opacity-75">Full Access</td>
            </tr>
            <tr>
              <td className="px-6 py-4 font-bold text-ink">Dressing Room Playground</td>
              <td className="px-6 py-4 text-coral/60 font-medium">Locked</td>
              <td className="px-6 py-4 opacity-75">Full Access</td>
            </tr>
          </tbody>
        </table>
      </div>

    </div>
  );
}
