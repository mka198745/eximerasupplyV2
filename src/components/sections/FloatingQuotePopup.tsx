import { useState, useEffect } from 'react';
import { useLanguage } from '../../utils/LanguageContext';
import { Send } from 'lucide-react';
import { cn } from '../../utils/cn';

export function FloatingQuotePopup() {
  const { language } = useLanguage();
  const [isVisible, setIsVisible] = useState(true);

  // Smooth scroll to the LeadCTA quote form (#contact)
  const handleScrollToQuote = () => {
    const contactSection = document.getElementById('contact');
    if (contactSection) {
      contactSection.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => {
        const firstInput = contactSection.querySelector('input, select, textarea') as HTMLElement | null;
        if (firstInput) {
          firstInput.focus({ preventScroll: true });
        }
      }, 500);
    }
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 pointer-events-auto">
      <button
        onClick={handleScrollToQuote}
        type="button"
        aria-label={language === 'tr' ? 'Fiyat Teklifi Al' : 'Get a Quote'}
        className={cn(
          "group flex items-center gap-2.5 px-4 py-2.5 rounded-full border shadow-2xl transition-all duration-300 ease-out cursor-pointer select-none",
          // Semi-transparent default state
          "opacity-60 bg-[#070C1A]/60 backdrop-blur-md border-white/20 text-white/90",
          // Fully opaque & vibrant on hover
          "hover:opacity-100 hover:bg-[#0B132B]/95 hover:border-orange-500/80 hover:text-white hover:shadow-orange-500/30 hover:-translate-y-1 hover:scale-105"
        )}
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-orange-500"></span>
        </span>

        <span className="text-xs font-extrabold tracking-wide font-sans">
          {language === 'tr' ? 'Fiyat Teklifi Al' : 'Get a Quote'}
        </span>

        <Send className="w-3.5 h-3.5 text-orange-400 group-hover:translate-x-0.5 transition-transform duration-200" />
      </button>
    </div>
  );
}
