import { useAppStore } from '../store/useAppStore';

interface OccasionOption {
  id: string;
  label: string;
}

export default function OccasionPicker() {
  const { occasion, setOccasion } = useAppStore();

  const options: OccasionOption[] = [
    { id: 'daily', label: 'Casual' },
    { id: 'wedding', label: 'Festive / Wedding' },
    { id: 'office', label: 'Office' },
    { id: 'party', label: 'Night Out' },
    { id: 'date', label: 'Date Night' }
  ];

  return (
    <div className="w-full bg-[#FBF9F3] border border-line rounded-[2px] p-6 shadow-sm">
      <h3 className="font-display font-bold text-base text-ink mb-4">
        Pick the Occasion
      </h3>
      <p className="text-xs opacity-60 mb-5 font-sans">
        Select style rules suited to your context
      </p>
      
      <div className="flex flex-wrap gap-2.5">
        {options.map((option) => {
          const isSelected = occasion === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setOccasion(option.id)}
              className={`text-[12.5px] font-semibold px-[15px] py-2 rounded-full border transition duration-150 cursor-pointer ${
                isSelected
                  ? 'bg-ink text-paper border-ink shadow-sm'
                  : 'bg-transparent text-ink border-line hover:border-ink'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
