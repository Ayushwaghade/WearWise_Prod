import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Heart, Home as HomeIcon, User as UserIcon, Sliders, Palette, MessageSquare } from 'lucide-react';
import { useAppStore } from './store/useAppStore';
import Landing from './pages/Landing';
import Home from './pages/Home';
import Results from './pages/Results';
import SavedOutfits from './pages/SavedOutfits';
import Playground from './pages/Playground';
import ColorPalette from './pages/ColorPalette';
import ChatStylist from './pages/ChatStylist';
import AuthModal from './components/AuthModal';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});

export default function App() {
  const { user, isAuthOpen, setIsAuthOpen } = useAppStore();

  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <div className="min-h-screen flex flex-col bg-paper text-ink selection:bg-marigold selection:text-ink font-sans">
          
          {/* Header Navigation */}
          <nav className="sticky top-0 z-50 bg-paper/90 backdrop-blur-md border-b border-line">
            <div className="max-w-6xl mx-auto px-6 h-[72px] flex items-center justify-between">
              
              {/* Logo */}
              <Link to={user?.isLoggedIn ? "/builder" : "/"} className="flex items-center gap-2.5 font-display font-extrabold text-xl tracking-tight">
                <span className="w-[26px] h-[26px] rounded-full bg-coral inline-flex items-center justify-center text-paper font-mono text-[13px] font-bold">
                  ₹
                </span>
                <span>Wearwise</span>
              </Link>

              {/* Navigation Links */}
              <div className="flex items-center gap-6 text-sm font-medium">
                <Link 
                  to={user?.isLoggedIn ? "/builder" : "/"} 
                  className="flex items-center gap-1.5 opacity-75 hover:opacity-100 transition duration-150"
                >
                  <HomeIcon className="w-4 h-4 text-ink" />
                  <span className="hidden sm:inline">Home</span>
                </Link>

                <Link 
                  to="/playground" 
                  className="flex items-center gap-1.5 opacity-75 hover:opacity-100 transition duration-150"
                >
                  <Sliders className="w-4 h-4 text-sage" />
                  <span className="hidden sm:inline">Playground</span>
                </Link>

                <Link 
                  to="/color-palette" 
                  className="flex items-center gap-1.5 opacity-75 hover:opacity-100 transition duration-150"
                >
                  <Palette className="w-4 h-4 text-coral" />
                  <span className="hidden sm:inline">Color Analyst</span>
                </Link>
                
                <Link 
                  to="/chat-stylist" 
                  className="flex items-center gap-1.5 opacity-75 hover:opacity-100 transition duration-150"
                >
                  <MessageSquare className="w-4 h-4 text-coral" />
                  <span className="hidden sm:inline">Stylist Chat</span>
                </Link>
                
                <Link 
                  to="/saved" 
                  className="flex items-center gap-1.5 opacity-75 hover:opacity-100 transition duration-150 relative"
                >
                  <Heart className="w-4 h-4 text-coral fill-current" />
                  <span className="hidden sm:inline">Saved Outfits</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setIsAuthOpen(true)}
                  className="flex items-center gap-1.5 opacity-75 hover:opacity-100 transition duration-150 cursor-pointer bg-transparent border-none p-0 text-ink"
                >
                  {user?.isLoggedIn ? (
                    <div className="flex items-center space-x-1">
                      <div className="w-5 h-5 rounded-full bg-coral text-paper font-bold font-display text-[10px] flex items-center justify-center">
                        {user.name.charAt(0)}
                      </div>
                      <span className="max-w-[80px] truncate text-xs font-mono">{user.name}</span>
                    </div>
                  ) : (
                    <>
                      <UserIcon className="w-4 h-4 text-ink" />
                      <span className="hidden sm:inline">Account</span>
                    </>
                  )}
                </button>
              </div>

            </div>
          </nav>

          {/* Main Layout Area */}
          <main className="flex-1 w-full max-w-5xl mx-auto px-6 py-12">
            <Routes>
               <Route path="/" element={<Landing />} />
               <Route path="/builder" element={<Home />} />
              <Route path="/results" element={<Results />} />
              <Route path="/saved" element={<SavedOutfits />} />
              <Route path="/playground" element={<Playground />} />
              <Route path="/color-palette" element={<ColorPalette />} />
              <Route path="/chat-stylist" element={<ChatStylist />} />
            </Routes>
          </main>

          {/* Footer */}
          <footer className="py-8 border-t border-line text-center text-xs opacity-50 font-mono">
            © {new Date().getFullYear()} Wearwise. Built for shopping on a real budget.
          </footer>

          {/* Auth / Profile Modal Overlay */}
          <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />

        </div>
      </Router>
    </QueryClientProvider>
  );
}
