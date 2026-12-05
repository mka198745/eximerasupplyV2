import React, { useState, useRef, useEffect } from 'react';
import { 
  Bot, 
  X, 
  Send, 
  Sparkles, 
  Beaker, 
  ArrowRight, 
  FileText, 
  MessageSquare, 
  ChevronRight, 
  CheckCircle2 
} from 'lucide-react';
import { ACTIVATED_CARBON_PRODUCTS } from './aktifKarbonData';

interface Message {
  sender: 'bot' | 'user';
  text: string;
  actionBtn?: { text: string; actionType: 'rfq' | 'filter' | 'sample'; payload: string };
}

interface AiAssistantProps {
  isDark: boolean;
  isOpen: boolean;
  onClose: () => void;
  onOpenRfq: (topic: string) => void;
  onOpenSample: (productName: string) => void;
  onFilterCategory: (group: any) => void;
}

export const AktifKarbonAiAssistant: React.FC<AiAssistantProps> = ({
  isDark,
  isOpen,
  onClose,
  onOpenRfq,
  onOpenSample,
  onFilterCategory,
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'bot',
      text: 'Merhaba! Ben Eximera Global Aktif Karbon Teknik & Satış Asistanıyım. Su arıtma, hava/gaz arıtımı, biyogaz H₂S giderimi, altın madenciliği (CIP/CIL) veya gıda-şeker dekolorizasyonu projeleriniz için doğru ürün kalitesi, ASTM parametresi ve fiyat teklifi konusunda size nasıl yardımcı olabilirim?',
      actionBtn: { text: 'Su Arıtma GAC Ürünlerini İncele', actionType: 'filter', payload: 'gac' }
    }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSendMessage = (textToSend?: string) => {
    const text = textToSend || inputVal;
    if (!text.trim()) return;

    // Add user message
    const userMsg: Message = { sender: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setInputVal('');
    setIsTyping(true);

    setTimeout(() => {
      let botResponse: Message = {
        sender: 'bot',
        text: 'Talebinizi aldım. Belirttiğiniz adsorpsiyon prosesi için teknik parametrelerimizi analiz ediyorum.'
      };

      const lower = text.toLowerCase();

      if (lower.includes('h2s') || lower.includes('biyogaz') || lower.includes('gaz') || lower.includes('koku')) {
        botResponse = {
          sender: 'bot',
          text: 'Biyogaz kojenerasyon motorları ve kanalizasyon koku arıtımı için KOH (Potasyum Hidroksit) empregne edilmiş 4.0 mm ekstrüde pellet aktif karbonumuz **EX-IMP-H2S-KOH** en yüksek tutma kapasitesini sunar (%0.20 g H₂S / g karbon). H₂S seviyesini 5 ppm altına düşürerek motor aşınmasını engeller.',
          actionBtn: { text: 'EX-IMP-H2S-KOH İçin RFQ Al', actionType: 'rfq', payload: 'EX-IMP-H2S-KOH KOH Empregne Pellet' }
        };
      } else if (lower.includes('su') || lower.includes('ro') || lower.includes('klor') || lower.includes('içme')) {
        botResponse = {
          sender: 'bot',
          text: 'İçme suyu ve Ters Ozmoz (RO) membran koruması için NSF/ANSI 61 sertifikalı, yüksek iyotlu (1000-1100 mg/g) Hindistan Cevizi Kabuğu Granüler Karbonlarımız **EX-GAC-CS1000 (8x30 mesh)** ve **EX-GAC-CS1100 (12x40 mesh)** önerilir. %98.5 mekanik sertlik ile sıfır ufalanma sağlar.',
          actionBtn: { text: '8x30 Coconut GAC Numunesi İste', actionType: 'sample', payload: 'Coconut Shell GAC 8x30 (İyot 1000)' }
        };
      } else if (lower.includes('altın') || lower.includes('maden') || lower.includes('cip') || lower.includes('cil')) {
        botResponse = {
          sender: 'bot',
          text: 'Altın ve değerli metal madenciliği (CIP/CIL/CIC) liç prosesleri için %99.0 ASTM D3802 bilyalı sertliğe ve yüksek K-Value altın yükleme kinetiğine sahip **EX-GOLD-CS612 (6x12 mesh)** kullanmalısınız. Aşınma kaybı minimumdur.',
          actionBtn: { text: 'Altın Karbonu RFQ Talebi', actionType: 'rfq', payload: 'EX-GOLD-CS612 Altın CIP Karbonu' }
        };
      } else if (lower.includes('şeker') || lower.includes('yağ') || lower.includes('renk') || lower.includes('pac') || lower.includes('dekolor')) {
        botResponse = {
          sender: 'bot',
          text: 'Şeker şurupları, nişasta glikoz ve bitkisel yağların ağartılması için fosforik asit kimyasal aktivasyonlu, Metilen Mavisi >240 mg/g ve yüksek mezogözenek alanına (>1400 m²/g) sahip odun bazlı **EX-PAC-WOOD-H3PO4** dekolorizasyon toz aktif karbonu idealdir.',
          actionBtn: { text: 'Dekolorizasyon PAC Teklifi Al', actionType: 'rfq', payload: 'EX-PAC-WOOD-H3PO4 Odun Bazlı PAC' }
        };
      } else if (lower.includes('fiyat') || lower.includes('teklif') || lower.includes('fcl') || lower.includes('ton')) {
        botResponse = {
          sender: 'bot',
          text: 'Aktif karbon fiyatlarımız talep edilen kalite (Coconut, Kömür, Odun), İyot/CTC değeri, ambalaj (25kg veya Big Bag) ve teslimat Incoterm (CIF Mersin/Ambarlı, FOB veya DAP) şartlarına göre ton başına belirlenir. 1 FCL konteyner yaklaşık 20-22 MT almaktadır.',
          actionBtn: { text: 'Hemen RFQ Formunu Doldur', actionType: 'rfq', payload: 'Genel B2B Fiyat Teklifi' }
        };
      } else {
        botResponse = {
          sender: 'bot',
          text: 'Sorunuzu uzman adsorpsiyon mühendislerimize ilettim. Projeniz için hedeflenen debi (m³/h), kirletici konsantrasyonu ve temas süresi (EBCT) parametrelerini belirterek hızlı teklif oluşturabilirsiniz.',
          actionBtn: { text: 'Teknik Şartname ile Teklif İste', actionType: 'rfq', payload: 'Özel Şartname Fiyat Talebi' }
        };
      }

      setMessages(prev => [...prev, botResponse]);
      setIsTyping(false);
    }, 600);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:justify-end p-0 sm:p-6 bg-black/50 backdrop-blur-xs pointer-events-none">
      <div 
        className={`pointer-events-auto w-full sm:w-[440px] h-[85vh] sm:h-[600px] max-h-[90vh] rounded-t-3xl sm:rounded-3xl border shadow-2xl flex flex-col overflow-hidden transition-all ${
          isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-cyan-600 to-blue-600 text-white flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold font-mono">Eximera AI Aktif Karbon Asistanı</div>
              <div className="text-[10px] text-cyan-100 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Teknik Sourcing & Adsorpsiyon Rehberi</span>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-white/80 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message Log */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3.5 text-xs font-mono">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] p-3 rounded-2xl leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-cyan-600 text-white rounded-tr-xs'
                    : isDark 
                      ? 'bg-slate-950 border border-slate-800 text-slate-200 rounded-tl-xs' 
                      : 'bg-slate-100 text-slate-800 border border-slate-200 rounded-tl-xs font-sans'
                }`}
              >
                {m.text}
              </div>

              {m.actionBtn && (
                <button
                  onClick={() => {
                    if (m.actionBtn?.actionType === 'rfq') {
                      onClose();
                      onOpenRfq(m.actionBtn.payload);
                    } else if (m.actionBtn?.actionType === 'sample') {
                      onClose();
                      onOpenSample(m.actionBtn.payload);
                    } else if (m.actionBtn?.actionType === 'filter') {
                      onClose();
                      onFilterCategory(m.actionBtn.payload);
                      const catalogEl = document.getElementById('carbon-product-catalog');
                      if (catalogEl) catalogEl.scrollIntoView({ behavior: 'smooth' });
                    }
                  }}
                  className="mt-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-bold text-[11px] shadow-sm flex items-center gap-1 hover:brightness-110 cursor-pointer"
                >
                  <span>{m.actionBtn.text}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}

          {isTyping && (
            <div className="flex items-center gap-1.5 p-2 text-slate-400">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-bounce delay-100" />
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-bounce delay-200" />
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Chips */}
        <div className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto scrollbar-none text-[10px] font-mono">
          <button
            onClick={() => handleSendMessage('Biyogaz H2S tutucu pellet karbon önerisi ver')}
            className="px-2 py-1 rounded-lg border bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 whitespace-nowrap hover:border-cyan-500"
          >
            💨 H₂S Biyogaz Arıtımı
          </button>
          <button
            onClick={() => handleSendMessage('İçme suyu RO klor kırma için 8x30 GAC')}
            className="px-2 py-1 rounded-lg border bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 whitespace-nowrap hover:border-cyan-500"
          >
            💧 RO Klor Kırma
          </button>
          <button
            onClick={() => handleSendMessage('Altın CIP madenciliği için 6x12 coconut')}
            className="px-2 py-1 rounded-lg border bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 whitespace-nowrap hover:border-cyan-500"
          >
            🥇 Altın CIP Madeni
          </button>
        </div>

        {/* Input Bar */}
        <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Sorunuzu veya şartnamenizi yazın..."
              className={`flex-1 px-3 py-2 rounded-xl text-xs border outline-none font-mono ${
                isDark ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
              }`}
            />
            <button
              type="submit"
              className="p-2 rounded-xl bg-cyan-600 text-slate-950 font-bold hover:bg-cyan-500 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
export default AktifKarbonAiAssistant;
