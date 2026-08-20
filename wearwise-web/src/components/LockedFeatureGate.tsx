import { useAppStore } from '../store/useAppStore';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

interface LockedFeatureGateProps {
  featureName: string;
  description: string;
}

export default function LockedFeatureGate({ featureName, description }: LockedFeatureGateProps) {
  const navigate = useNavigate();
  const { setIsAuthOpen } = useAppStore();

  return (
    <div className="max-w-md mx-auto my-16 p-8 border border-line bg-[#FFFDF8] rounded-[2px] shadow-sm text-center space-y-6 font-mono animate-fade-in">
      <ShieldAlert className="w-12 h-12 mx-auto text-coral animate-pulse" />
      
      <div className="space-y-2">
        <h3 className="font-display font-extrabold text-base text-ink uppercase tracking-wider">
          Member Feature Locked
        </h3>
        <div className="text-[10px] uppercase font-bold text-coral px-2.5 py-1 bg-coral/5 border border-coral/10 inline-block rounded-[1px]">
          {featureName}
        </div>
        <p className="text-[11px] opacity-65 leading-relaxed font-sans pt-2">
          {description}
        </p>
      </div>

      <div className="pt-5 border-t border-line border-dashed flex flex-col gap-2">
        <button
          onClick={() => setIsAuthOpen(true)}
          className="w-full py-3 bg-ink text-paper text-xs font-bold uppercase rounded-[2px] hover:translate-y-[-1px] transition cursor-pointer"
        >
          Create Free Account / Sign In
        </button>
        <button
          onClick={() => navigate('/builder')}
          className="w-full py-2.5 bg-transparent text-ink border border-line text-[10px] font-bold uppercase rounded-[2px] hover:bg-line/5 transition cursor-pointer flex items-center justify-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Builder</span>
        </button>
      </div>
    </div>
  );
}
