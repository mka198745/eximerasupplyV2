import React, { useState } from 'react';
import { Bot, X, Send } from 'lucide-react';

interface AiMessage {
  sender: 'bot' | 'user';
  text: string;
  actionBtn?: {
    text: string;
    payload: string;
  };
}

interface KahveAiAssistantProps {
  isDark: boolean;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  aiMessages: AiMessage[];
  onSendMessage: (text: string) => void;
  onActionClick: (payload: string) => void;
}

export const KahveAiAssistant: React.FC<KahveAiAssistantProps> = ({
  isDark,
  isOpen,
  setIsOpen,
  aiMessages,
  onSendMessage,
  onActionClick,
}) => {
  const [inputVal, setInputVal] = useState('');

  const handleSend = () => {
    if (!inputVal.trim()) return;
    onSendMessage(inputVal);
    setInputVal('');
  };

  return (
    <div className="fixed bottom-6 right-6 z-40">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold text-xs shadow-2xl shadow-amber-500/30 hover:scale-105 transition-all group"
        >
          <Bot className="w-5 h-5" />
          <span className="hidden sm:inline">AI Coffee Sourcing Asistanı</span>
          <span className="w-2 h-2 rounded-full bg-emerald-950 animate-ping"></span>
        </button>
      ) : (
        <div 
          className={`w-[340px] sm:w-[400px] rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[520px] animate-slideUp border transition-all ${
            isDark 
              ? 'bg-slate-900 border-slate-800 text-white shadow-black/70' 
              : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
          }`}
        >
          {/* Header */}
          <div className={`p-4 border-b flex items-center justify-between ${
            isDark ? 'bg-slate-950 border-slate-800' : 'bg-amber-50/80 border-slate-200'
          }`}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-500 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h4 className={`text-xs font-bold flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  AI Coffee Sourcing Agent
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                </h4>
                <p className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>B2B Kahve Eşleştirme & Navlun Danışmanı</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className={`p-1 rounded-lg transition-colors ${
                isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages Flow */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs">
            {aiMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] p-3 rounded-2xl leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-amber-500 text-slate-950 font-medium rounded-tr-none'
                      : isDark
                        ? 'bg-slate-950 text-slate-200 border border-slate-800 rounded-tl-none'
                        : 'bg-slate-100 text-slate-800 border border-slate-200 rounded-tl-none'
                  }`}
                >
                  {msg.text}
                </div>
                {msg.actionBtn && (
                  <button
                    type="button"
                    onClick={() => onActionClick(msg.actionBtn!.payload)}
                    className="mt-2 text-[11px] px-3 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-600 hover:bg-amber-500/20 transition-colors font-semibold"
                  >
                    {msg.actionBtn.text} →
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Quick Prompts strip */}
          <div className={`px-3 py-1.5 border-t flex items-center gap-1.5 overflow-x-auto text-[10px] no-scrollbar ${
            isDark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'
          }`}>
            <button
              type="button"
              onClick={() => onSendMessage('Kavurma tesisim için 1 FCL Brezilya Arabica yeşil kahve arıyorum')}
              className={`shrink-0 px-2 py-0.5 rounded border transition-colors ${
                isDark ? 'bg-slate-900 border-slate-800 hover:text-white' : 'bg-white border-slate-300 hover:text-slate-900 shadow-sm'
              }`}
            >
              1 FCL Brezilya Yeşil Kahve
            </button>
            <button
              type="button"
              onClick={() => onSendMessage('86+ cupping puanlı yıkanmış Etiyopya Specialty kahvesi öner')}
              className={`shrink-0 px-2 py-0.5 rounded border transition-colors ${
                isDark ? 'bg-slate-900 border-slate-800 hover:text-white' : 'bg-white border-slate-300 hover:text-slate-900 shadow-sm'
              }`}
            >
              86+ Etiyopya Specialty
            </button>
            <button
              type="button"
              onClick={() => onSendMessage('RTD içecek üretimi için sıvı kahve özü (extract) ve Brix seçenekleri')}
              className={`shrink-0 px-2 py-0.5 rounded border transition-colors ${
                isDark ? 'bg-slate-900 border-slate-800 hover:text-white' : 'bg-white border-slate-300 hover:text-slate-900 shadow-sm'
              }`}
            >
              Sıvı Ekstrakt 30° Brix
            </button>
          </div>

          {/* Bot Input Bar */}
          <div className={`p-3 border-t flex items-center gap-2 ${
            isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}>
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSend();
              }}
              placeholder="Kahve türü, menşe veya tonajınızı yazın..."
              className={`flex-1 rounded-xl px-3 py-2 text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 border ${
                isDark 
                  ? 'bg-slate-900 border-slate-800 text-white placeholder-slate-500' 
                  : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
              }`}
            />
            <button
              type="button"
              onClick={handleSend}
              className="p-2 rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 transition-colors shadow"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
