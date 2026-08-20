import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import type { UserProfile } from '../store/useAppStore';
import { X, User, Mail, ShieldAlert, LogOut, CheckCircle, Sliders } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { user, setUser } = useAppStore();
  const [tab, setTab] = useState<'signin' | 'signup' | 'settings'>(user?.isLoggedIn ? 'settings' : 'signin');
  
  // Auth Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Preference Settings State
  const [size, setSize] = useState(user?.sizePreference || 'M');
  const [brand, setBrand] = useState(user?.brandPreference || 'Roadster');
  const [bodyShape, setBodyShape] = useState<any>(user?.bodyShape || 'trapezoid');
  const [fabricPreference, setFabricPreference] = useState<any>(user?.fabricPreference || 'all_fabrics');

  // Synchronize local states when the modal is opened
  useEffect(() => {
    if (isOpen && user) {
      setSize(user.sizePreference || 'M');
      setBrand(user.brandPreference || 'Roadster');
      setBodyShape(user.bodyShape || 'trapezoid');
      setFabricPreference(user.fabricPreference || 'all_fabrics');
    }
  }, [isOpen, user]);

  if (!isOpen) return null;

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }
    
    // Simulate API Login
    const mockUser: UserProfile = {
      name: email.split('@')[0].toUpperCase(),
      email,
      sizePreference: size,
      brandPreference: brand,
      bodyShape,
      fabricPreference,
      isLoggedIn: true
    };

    setUser(mockUser);
    setErrorMsg('');
    setSuccessMsg('Logged in successfully!');
    setTimeout(() => {
      setSuccessMsg('');
      setTab('settings');
    }, 1200);
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setErrorMsg('All fields are required.');
      return;
    }

    // Simulate API Sign Up
    const mockUser: UserProfile = {
      name,
      email,
      sizePreference: size,
      brandPreference: brand,
      bodyShape,
      fabricPreference,
      isLoggedIn: true
    };

    setUser(mockUser);
    setErrorMsg('');
    setSuccessMsg('Account created successfully!');
    setTimeout(() => {
      setSuccessMsg('');
      setTab('settings');
    }, 1200);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (user) {
      const updatedUser: UserProfile = {
        ...user,
        sizePreference: size,
        brandPreference: brand,
        bodyShape,
        fabricPreference
      };
      setUser(updatedUser);
      setSuccessMsg('Preferences updated!');
      setTimeout(() => setSuccessMsg(''), 1500);
    } else {
      // Allow guest users to set temporary preferences
      const guestProfile: UserProfile = {
        name: 'GUEST',
        email: 'guest@wearwise.co',
        sizePreference: size,
        brandPreference: brand,
        bodyShape,
        fabricPreference,
        isLoggedIn: false
      };
      setUser(guestProfile);
      setSuccessMsg('Guest preferences saved!');
      setTimeout(() => setSuccessMsg(''), 1500);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setName('');
    setEmail('');
    setPassword('');
    setBodyShape('trapezoid');
    setFabricPreference('all_fabrics');
    setTab('signin');
  };

  const sizes = ['S', 'M', 'L', 'XL', 'XXL'];
  const brands = ['Roadster', 'Fabindia', 'Puma', 'Red Tape', 'Titan', 'Caprese', 'Manyavar', 'Wrogn'];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4 animate-fade-in">
      <div className="relative w-full max-w-md bg-[#FFFDF8] border border-line rounded-[2px] shadow-2xl p-7 flex flex-col justify-between overflow-hidden">
        
        {/* Jagged top line for retro receipt aesthetic */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-coral via-marigold to-sage"></div>

        {/* Modal Header */}
        <div className="flex justify-between items-center pb-4 border-b border-line border-dashed">
          <div>
            <div className="font-mono text-[9px] uppercase tracking-wider opacity-40">
              Wearwise Member Space
            </div>
            <h3 className="font-display font-bold text-lg text-ink">
              {tab === 'signin' && 'Sign In to Account'}
              {tab === 'signup' && 'Create Free Account'}
              {tab === 'settings' && 'Account Settings'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-line/20 transition cursor-pointer text-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Messaging Feedback Alerts */}
        {errorMsg && (
          <div className="mt-3 bg-coral/5 border border-coral/10 p-2.5 rounded-[2px] flex items-center text-coral text-xs">
            <ShieldAlert className="w-4 h-4 mr-2 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="mt-3 bg-sage/5 border border-sage/10 p-2.5 rounded-[2px] flex items-center text-sage text-xs">
            <CheckCircle className="w-4 h-4 mr-2 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        {!user?.isLoggedIn && (
          <div className="flex border-b border-line text-xs font-mono mt-4">
            <button
              onClick={() => { setTab('signin'); setErrorMsg(''); }}
              className={`flex-1 py-2 text-center border-b-2 font-bold cursor-pointer ${
                tab === 'signin' ? 'border-ink text-ink' : 'border-transparent text-ink/40'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setTab('signup'); setErrorMsg(''); }}
              className={`flex-1 py-2 text-center border-b-2 font-bold cursor-pointer ${
                tab === 'signup' ? 'border-ink text-ink' : 'border-transparent text-ink/40'
              }`}
            >
              Sign Up
            </button>
            <button
              onClick={() => { setTab('settings'); setErrorMsg(''); }}
              className={`flex-1 py-2 text-center border-b-2 font-bold cursor-pointer ${
                tab === 'settings' ? 'border-ink text-ink' : 'border-transparent text-ink/40'
              }`}
            >
              Preferences
            </button>
          </div>
        )}

        {/* SIGN IN FORM */}
        {tab === 'signin' && !user?.isLoggedIn && (
          <form onSubmit={handleSignIn} className="space-y-4 mt-5">
            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase opacity-55 block">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="e.g. user@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 border border-line rounded-[2px] text-xs focus:outline-none focus:border-ink font-mono text-ink bg-transparent"
                />
                <Mail className="w-3.5 h-3.5 text-ink/30 absolute left-3 top-3.5" />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase opacity-55 block">Password</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 border border-line rounded-[2px] text-xs focus:outline-none focus:border-ink font-mono text-ink bg-transparent"
                />
                <User className="w-3.5 h-3.5 text-ink/30 absolute left-3 top-3.5" />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-3 bg-ink text-paper text-xs font-mono font-bold uppercase rounded-[2px] hover:translate-y-[-1px] transition duration-150 cursor-pointer mt-4"
            >
              Authenticate
            </button>
          </form>
        )}

        {/* SIGN UP FORM */}
        {tab === 'signup' && !user?.isLoggedIn && (
          <form onSubmit={handleSignUp} className="space-y-4 mt-5">
            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase opacity-55 block">Full Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Kunal Jibhakate"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-line rounded-[2px] text-xs focus:outline-none focus:border-ink font-mono text-ink bg-transparent"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase opacity-55 block">Email Address</label>
              <input
                type="email"
                required
                placeholder="e.g. user@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-line rounded-[2px] text-xs focus:outline-none focus:border-ink font-mono text-ink bg-transparent"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase opacity-55 block">Password</label>
              <input
                type="password"
                required
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-line rounded-[2px] text-xs focus:outline-none focus:border-ink font-mono text-ink bg-transparent"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 bg-ink text-paper text-xs font-mono font-bold uppercase rounded-[2px] hover:translate-y-[-1px] transition duration-150 cursor-pointer mt-4"
            >
              Create Account
            </button>
          </form>
        )}

        {/* PROFILE SETTINGS & PREFERENCES FORM */}
        {tab === 'settings' && (
          <div className="mt-5 space-y-6">
            
            {user?.isLoggedIn && (
              <div className="bg-brand-indigo/5 border border-brand-indigo/10 p-3.5 rounded-[2px] flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-full bg-coral/10 border border-coral/25 flex items-center justify-center text-coral font-bold font-display text-sm">
                    {user.name.charAt(0)}
                  </div>
                  <div>
                    <span className="font-display font-bold text-xs text-ink block">{user.name}</span>
                    <span className="font-mono text-[9px] opacity-50 block">{user.email}</span>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 text-[10px] font-mono font-bold text-coral bg-coral/5 hover:bg-coral/15 px-2.5 py-1.5 rounded transition cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Logout</span>
                </button>
              </div>
            )}

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <h4 className="font-display font-semibold text-sm text-ink flex items-center">
                <Sliders className="w-4 h-4 mr-1.5 text-sage" /> Personal Styling Filters
              </h4>

              {/* Sizing selection */}
              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase opacity-55 block">My Apparel Size</label>
                <div className="flex gap-2">
                  {sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSize(s)}
                      className={`flex-1 py-2 border rounded-[2px] font-mono font-bold text-xs transition cursor-pointer ${
                        size === s
                          ? 'bg-ink text-paper border-ink'
                          : 'bg-transparent text-ink/70 border-line hover:border-ink'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Brand selection */}
              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase opacity-55 block">Preferred Brand</label>
                <select
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full px-3 py-2.5 border border-line rounded-[2px] text-xs focus:outline-none focus:border-ink font-mono text-ink bg-transparent"
                >
                  {brands.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              {/* Body Shape Advisor selection */}
              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase opacity-55 block">Body Shape Silhouette</label>
                <select
                  value={bodyShape}
                  onChange={(e) => setBodyShape(e.target.value as any)}
                  className="w-full px-3 py-2.5 border border-line rounded-[2px] text-xs focus:outline-none focus:border-ink font-mono text-ink bg-transparent"
                >
                  <option value="trapezoid">Trapezoid (Standard)</option>
                  <option value="rectangle">Rectangle (Straight Fit)</option>
                  <option value="hourglass">Hourglass (Waist Accent)</option>
                  <option value="inverted_triangle">Inverted Triangle (Broad Shoulders)</option>
                  <option value="pear">Pear (Hips Accent)</option>
                </select>
              </div>

              {/* Fabric Comfort / Allergy Filter selection */}
              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase opacity-55 block">Fabric Comfort Filter</label>
                <select
                  value={fabricPreference}
                  onChange={(e) => setFabricPreference(e.target.value as any)}
                  className="w-full px-3 py-2.5 border border-line rounded-[2px] text-xs focus:outline-none focus:border-ink font-mono text-ink bg-transparent"
                >
                  <option value="all_fabrics">All Fabrics (No filter)</option>
                  <option value="cotton_only">Cotton & Linen Only</option>
                  <option value="avoid_polyester">Avoid Polyester / Synthetics</option>
                  <option value="avoid_wool">Avoid Wool / Itchy Fabrics</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-ink text-paper text-xs font-mono font-bold uppercase rounded-[2px] hover:translate-y-[-1px] transition duration-150 cursor-pointer mt-4"
              >
                Save Styling Profile
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}
