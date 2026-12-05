import { databaseState, submitToDatabase } from '../../utils/databaseState';
import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../../utils/LanguageContext';
import { cn } from '../../utils/cn';
import { motion } from 'motion/react';
import { 
  Users, Search, Shield, TrendingUp, Handshake, CheckCircle2, 
  MapPin, HelpCircle, ArrowRight, DollarSign, Briefcase, Mail, Phone, User, Globe
} from 'lucide-react';

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  pulse: number;
}

export function BecomeSalesPartner({ mode = 'all' }: { mode?: 'header' | 'form' | 'all' }) {
  const { t, language } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Theme Detection and State
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = databaseState.getItem('eximera_theme');
      return (saved === 'light' || saved === 'dark') ? saved : 'dark';
    }
    return 'dark';
  });

  useEffect(() => {
    const currentTheme = document.documentElement.getAttribute('data-theme') as 'dark' | 'light' || 'dark';
    setTheme(currentTheme);

    const observer = new MutationObserver(() => {
      const val = document.documentElement.getAttribute('data-theme') as 'dark' | 'light' || 'dark';
      setTheme(val);
    });

    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  // Form submission state
  const [formData, setFormData] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    sector: '',
    note: ''
  });
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Interactive Particle Canvas (matching html structure exactly)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let W = canvas.width = canvas.offsetWidth;
    let H = canvas.height = canvas.offsetHeight;
    let animId: number;

    const resize = () => {
      if (!canvas) return;
      W = canvas.width = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
    };

    window.addEventListener('resize', resize);

    const makeNodes = (n: number): Node[] => {
      return Array.from({ length: n }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r: Math.random() * 2 + 1,
        pulse: Math.random() * Math.PI * 2,
      }));
    };

    let nodes = makeNodes(60);

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const tSec = Date.now() * 0.001;

      nodes.forEach((nd) => {
        nd.x += nd.vx;
        nd.y += nd.vy;
        if (nd.x < 0) nd.x = W;
        if (nd.x > W) nd.x = 0;
        if (nd.y < 0) nd.y = H;
        if (nd.y > H) nd.y = 0;
      });

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 140) {
            const alpha = (1 - dist / 140) * 0.25;
            ctx.strokeStyle = theme === 'light' ? `rgba(217, 119, 6, ${alpha})` : `rgba(245, 158, 11, ${alpha})`;
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }

      nodes.forEach((nd) => {
        const pulseVal = 0.5 + 0.5 * Math.sin(tSec * 1.5 + nd.pulse);
        ctx.fillStyle = theme === 'light' 
          ? `rgba(217, 119, 6, ${0.3 + pulseVal * 0.5})` 
          : `rgba(245, 158, 11, ${0.3 + pulseVal * 0.5})`;
        ctx.beginPath();
        ctx.arc(nd.x, nd.y, nd.r * (1 + pulseVal * 0.4), 0, Math.PI * 2);
        ctx.fill();
      });

      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animId);
    };
  }, [theme]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      setErrorMsg(t('Please fill in at least your name and email.'));
      return;
    }
    setErrorMsg('');
    try {await submitToDatabase({formId:'form-partner',formName:'Sales partner application',data:Object.fromEntries(Object.entries(formData).map(([k,v])=>[k,String(v)]))});setIsSubmitted(true);}
    catch(error){setErrorMsg(error instanceof Error ? error.message : 'Başvuru kaydedilemedi.');}
  };

  const steps = [
    { num: '01', icon: '🤝', titleKey: 'Introduce the Client', descKey: 'You connect the company looking to purchase goods or services with us. You are registered as the source.' },
    { num: '02', icon: '🔍', titleKey: 'We Find the Supplier', descKey: 'We select the most suitable manufacturer or supplier from our verified network and conduct all negotiations.' },
    { num: '03', icon: '⚙️', titleKey: 'All Processes Managed', descKey: 'The entire operation, including quality control, insurance, logistics, customs clearance, and inland transport, is completed in full.' },
    { num: '04', icon: '📦', titleKey: 'Delivery and Turnover', descKey: 'The goods are turned over and delivered to the buyer via our company. The buyer knows us as the supplier, and the manufacturer knows us as the buyer.' },
    { num: '05', icon: '💰', titleKey: 'Earn Your Share', descKey: 'After the transaction is complete, your earnings are calculated based on the designated profit-sharing rate and transferred to you.' }
  ];

  const benefits = [
    { icon: Globe, titleKey: 'Global Supplier Network', descKey: 'Thanks to our international network of verified, approved suppliers, you can offer solutions to your clients in every industry.' },
    { icon: Shield, titleKey: 'Zero Operational Risk', descKey: 'All operational burdens like logistics, customs, insurance, and quality control belong entirely to our company. You just manage the relationship.' },
    { icon: TrendingUp, titleKey: 'Scalable Income', descKey: 'The more clients you bring, the more your income grows. Not a fixed salary, but performance-based profit sharing.' },
    { icon: Handshake, titleKey: 'Turnkey Support', descKey: 'We stand by you in your sales process, including proposal preparation, technical information, and presentation materials.' }
  ];

  return (
    <div className={cn(
      "relative overflow-hidden font-sans transition-colors duration-300",
      theme === 'light' ? "text-slate-900 bg-slate-50" : "text-slate-100 bg-slate-950"
    )}>
      {/* 🛸 CANVAS HERO BACKGROUND */}
      {mode !== 'form' && (
      <section className={cn(
        "relative min-h-[90vh] flex flex-col items-center justify-center text-center px-4 md:px-8 pt-40 md:pt-44 lg:pt-56 pb-24 md:pb-32 overflow-hidden border-b transition-colors duration-300",
        theme === 'light' ? "border-slate-200" : "border-slate-800"
      )}>
        <canvas ref={canvasRef} className="absolute inset-0 z-0 pointer-events-none opacity-40 w-full h-full" id="partner-hero-canvas" />
        
        <div className="relative z-10 max-w-5xl mx-auto flex flex-col items-center">
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex items-center gap-2 mb-6"
          >
            <span className={cn("h-1.5 w-1.5 rounded-full animate-pulse", theme === 'light' ? "bg-amber-600" : "bg-amber-500")} />
            <span className={cn("text-xs font-bold uppercase tracking-widest", theme === 'light' ? "text-amber-700" : "text-amber-500")}>
              {t('Sales Partnership Program')}
            </span>
            <span className={cn("h-1.5 w-1.5 rounded-full animate-pulse", theme === 'light' ? "bg-amber-600" : "bg-amber-500")} />
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-tight mb-6"
          >
            {language === 'tr' ? (
              <>Küresel Tedarik Zincirini <br /><span className={theme === 'light' ? "text-amber-700" : "text-amber-500"}>Birlikte Büyütelim</span></>
            ) : (
              <>{t("Let's Grow the Global Supply Chain Together")}</>
            )}
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className={cn(
              "text-base md:text-lg max-w-2xl mx-auto mb-10 leading-relaxed",
              theme === 'light' ? "text-slate-700 font-medium" : "text-slate-400 font-light"
            )}
          >
            {t('Join the sales partnership network of our supply chain management company that handles the entire process between buyers and sellers. Work with profit-sharing partnership, establish an unlimited income model.')}
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 mb-16"
          >
            <a href="#apply-partner" className="inline-flex items-center justify-center px-8 py-3.5 rounded-lg text-sm font-bold bg-amber-500 text-slate-950 transition-all hover:bg-amber-400 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-amber-500/10 active:translate-y-0">
              {t('Become Our Sales Partner Now')}
            </a>
            <a href="#how-partner" className={cn(
              "inline-flex items-center justify-center px-8 py-3.5 rounded-lg text-sm transition-all",
              theme === 'light' 
                ? "font-bold border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 hover:border-slate-400" 
                : "font-semibold border border-slate-700 bg-slate-900/60 text-slate-200 hover:bg-amber-500/5 hover:border-amber-500/30"
            )}>
              {t('How It Works?')}
            </a>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.4 }}
            className={cn(
              "grid grid-cols-1 sm:grid-cols-3 gap-8 md:gap-12 w-full max-w-4xl border-t pt-8 transition-colors duration-300",
              theme === 'light' ? "border-slate-200" : "border-slate-900"
            )}
          >
            <div className="text-center">
              <span className={cn("block text-3xl font-extrabold leading-none mb-1", theme === 'light' ? "text-amber-700" : "text-amber-500")}>%100</span>
              <span className={cn("text-xs uppercase tracking-wider font-semibold", theme === 'light' ? "text-slate-600" : "text-slate-500")}>{t('End-to-End Service')}</span>
            </div>
            <div className="text-center">
              <span className={cn("block text-3xl font-extrabold leading-none mb-1", theme === 'light' ? "text-amber-700" : "text-amber-500")}>7+</span>
              <span className={cn("text-xs uppercase tracking-wider font-semibold", theme === 'light' ? "text-slate-600" : "text-slate-500")}>{t('Integrated Process')}</span>
            </div>
            <div className="text-center">
              <span className={cn("block text-3xl font-extrabold leading-none mb-1", theme === 'light' ? "text-amber-700" : "text-amber-500")}>0_</span>
              <span className={cn("text-xs uppercase tracking-wider font-semibold", theme === 'light' ? "text-slate-600" : "text-slate-500")}>{t('Zero Startup Cost')}</span>
            </div>
          </motion.div>
        </div>
      </section>
      )}

      {mode !== 'form' && (
      <>
      {/* 🚀 HOW IT WORKS */}
      <section id="how-partner" className={cn(
        "py-24 px-4 md:px-8 relative z-10 border-b transition-colors duration-300",
        theme === 'light' ? "bg-slate-100/60 border-slate-200" : "bg-slate-900/40 border-slate-900"
      )}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className={cn("text-xs font-bold uppercase tracking-widest", theme === 'light' ? "text-amber-700" : "text-amber-500")}>{t('How We Work')}</span>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-2 tracking-tight">{t('How We Work')}</h2>
            <div className={cn("h-0.5 w-12 mx-auto mt-4 mb-2", theme === 'light' ? "bg-amber-600" : "bg-amber-500")} />
            <p className={cn("max-w-xl mx-auto text-sm leading-relaxed mt-4", theme === 'light' ? "text-slate-700 font-medium" : "text-slate-400")}>
              {t('You refer the client to us, and we handle the rest. Our company manages every step from procurement to delivery.')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
            {steps.map((st, i) => (
              <div 
                key={i} 
                className={cn(
                  "relative border rounded-xl p-6 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 block group",
                  theme === 'light' 
                    ? "bg-white border-slate-200 hover:border-amber-500/40 hover:shadow-slate-200/50" 
                    : "bg-slate-900/60 border-slate-800/80 hover:border-amber-500/30 hover:shadow-slate-950/40"
                )}
              >
                <div className={cn(
                  "absolute top-4 right-4 font-extrabold text-5xl pointer-events-none transition-all duration-300",
                  theme === 'light' 
                    ? "text-slate-200 opacity-60 group-hover:text-amber-500/10" 
                    : "text-slate-800 opacity-20 group-hover:text-amber-500/10 group-hover:opacity-60"
                )}>
                  {st.num}
                </div>
                <div className={cn(
                  "w-11 h-11 rounded-lg flex items-center justify-center mb-5 text-lg border",
                  theme === 'light' ? "bg-amber-500/10 border-amber-500/20" : "bg-amber-500/10 border-amber-500/20"
                )}>
                  {st.icon}
                </div>
                <h3 className={cn(
                  "text-base font-bold mb-2 group-hover:text-amber-600 transition-colors duration-300",
                  theme === 'light' ? "text-slate-900" : "text-slate-100"
                )}>
                  {t(st.titleKey)}
                </h3>
                <p className={cn(
                  "text-xs leading-relaxed transition-colors duration-300",
                  theme === 'light' ? "text-slate-700 font-medium" : "text-slate-400 font-light"
                )}>
                  {t(st.descKey)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 🚀 BENEFITS AND EARNING CARD */}
      <section className={cn(
        "py-24 px-4 md:px-8 relative z-10 border-b transition-colors duration-300",
        theme === 'light' ? "border-slate-200" : "border-slate-900"
      )}>
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left: Benefits list */}
            <div>
              <span className={cn("text-xs font-bold uppercase tracking-widest", theme === 'light' ? "text-amber-700" : "text-amber-500")}>{t('Partner Advantages')}</span>
              <h2 className="text-3xl md:text-4xl font-extrabold mt-2 mb-4 tracking-tight leading-tight">
                {t('Why Become Our Sales Partner?')}
              </h2>
              <div className={cn("h-0.5 w-12 mb-8", theme === 'light' ? "bg-amber-600" : "bg-amber-500")} />
              
              <div className={cn(
                "space-y-4 p-2 rounded-xl transition-colors duration-300",
                theme === 'light' ? "bg-white border border-slate-200" : ""
              )}>
                {benefits.map((bn, i) => {
                  const Icon = bn.icon;
                  return (
                    <div 
                      key={i} 
                      className={cn(
                        "flex gap-4 p-4 rounded-xl border border-transparent transition-all duration-300 cursor-default",
                        theme === 'light' 
                          ? "hover:bg-slate-100 hover:border-slate-200" 
                          : "hover:bg-amber-500/5 hover:border-amber-500/10"
                      )}
                    >
                      <div className={cn(
                        "flex-shrink-0 w-11 h-11 rounded-lg flex items-center justify-center border",
                        theme === 'light' 
                          ? "bg-amber-500/10 border-amber-500/20 text-amber-700" 
                          : "bg-amber-500/10 border-amber-500/20 text-amber-500"
                      )}>
                        <Icon size={20} />
                      </div>
                      <div>
                        <h4 className={cn(
                          "text-base font-semibold mb-1 transition-colors duration-300",
                          theme === 'light' ? "text-slate-900" : "text-slate-200"
                        )}>
                          {t(bn.titleKey)}
                        </h4>
                        <p className={cn(
                          "text-xs leading-relaxed transition-colors duration-300",
                          theme === 'light' ? "text-slate-700 font-medium" : "text-slate-400 font-light"
                        )}>
                          {t(bn.descKey)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Revenue model display card */}
            <div className="relative">
              <div className={cn("absolute inset-0 rounded-2xl blur-2xl opacity-40", theme === 'light' ? "bg-amber-100" : "bg-amber-500/5")} />
              <div className={cn(
                "relative border rounded-2xl p-8 md:p-10 shadow-2xl backdrop-blur-sm text-center transition-all duration-300",
                theme === 'light' 
                  ? "bg-white border-slate-200" 
                  : "bg-gradient-to-br from-amber-500/10 to-amber-500/0 border-amber-500/20"
              )}>
                <span className={cn("text-[10px] uppercase tracking-widest font-extrabold block mb-2", theme === 'light' ? "text-amber-700" : "text-amber-500")}>
                  {t('Earning Model')}
                </span>
                <span className={cn("block text-4xl md:text-5xl font-black leading-none", theme === 'light' ? "text-amber-700" : "text-amber-500")}>
                  {t('Profit Sharing')}
                </span>
                <span className={cn("text-xs mt-2 block font-medium", theme === 'light' ? "text-slate-700" : "text-slate-400")}>
                  {t('Revenue partnership on every transaction')}
                </span>
                
                <div className={cn("h-px max-w-xs mx-auto my-6", theme === 'light' ? "bg-slate-200" : "bg-amber-500/20")} />
                
                <p className={cn(
                  "text-sm md:text-base leading-relaxed mb-8 max-w-md mx-auto transition-colors duration-300",
                  theme === 'light' ? "text-slate-800 font-medium" : "text-slate-300 font-light"
                )}>
                  {t('You earn income based on the determined profit-sharing rate on purchases made by every client you bring. No capital required, no stock holding, no operations handling.')}
                </p>

                <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
                  {[
                    'No Capital', 'Remote Work', 'Unlimited Income', 'Full Support'
                  ].map((chipKey) => (
                    <div 
                      key={chipKey} 
                      className={cn(
                        "border rounded-lg py-2.5 px-3 text-center transition-colors duration-350",
                        theme === 'light' 
                          ? "bg-slate-50 border-slate-200 text-slate-800"
                          : "bg-amber-500/[0.04] border-amber-500/10 text-slate-300"
                      )}
                    >
                      <CheckCircle2 size={14} className={cn("mx-auto mb-1 opacity-80", theme === 'light' ? "text-amber-700" : "text-amber-500")} />
                      <span className="text-[10px] font-bold">{t(chipKey)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 🚀 SERVICES PORTFOLIO */}
      <section className={cn(
        "py-24 px-4 md:px-8 relative z-10 border-b transition-colors duration-300",
        theme === 'light' ? "bg-slate-100/60 border-slate-200" : "bg-slate-900/20 border-slate-900"
      )}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className={cn("text-xs font-bold uppercase tracking-widest", theme === 'light' ? "text-amber-700" : "text-amber-500")}>{t('Service Portfolio')}</span>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-2 tracking-tight">{t('Our Integrated Services')}</h2>
            <div className={cn("h-0.5 w-12 mx-auto mt-4 mb-2", theme === 'light' ? "bg-amber-600" : "bg-amber-500")} />
            <p className={cn("max-w-xl mx-auto text-sm leading-relaxed mt-4", theme === 'light' ? "text-slate-700 font-medium" : "text-slate-400")}>
              {t('Clients only contact us. We manage all these services under one roof.')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[
              { icon: '🔎', key: 'Supplier Sourcing & Verification' },
              { icon: '📋', key: 'Procurement Process Management' },
              { icon: '🏭', key: 'Production Quality Control' },
              { icon: '🔬', key: 'Independent Inspection Services' },
              { icon: '🚢', key: 'Loading & Logistics' },
              { icon: '🛡️', key: 'Cargo Insurance Operations' },
              { icon: '🌐', key: 'International Shipping' },
              { icon: '📑', key: 'Customs Clearance Services' },
              { icon: '🚛', key: 'Inland Transport & Distribution' },
              { icon: '🏢', key: 'Forwarder Services' },
              { icon: '📦', key: 'Warehousing & Handling' },
              { icon: '📊', key: 'Supply Chain Consulting' },
            ].map((srv, i) => (
              <div 
                key={i} 
                className={cn(
                  "flex items-center gap-3 border rounded-xl p-4 transition-all duration-300 hover:-translate-y-0.5",
                  theme === 'light' 
                    ? "bg-white border-slate-200 text-slate-950 font-semibold hover:border-amber-500/30" 
                    : "bg-slate-900/55 border-slate-800/80 text-slate-300 hover:bg-amber-500/[0.04] hover:border-amber-500/25"
                )}
              >
                <span className="text-lg">{srv.icon}</span>
                <span className="text-xs md:text-sm font-bold">{t(srv.key)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 🚀 TARGET AUDIENCE */}
      <section className={cn(
        "py-24 px-4 md:px-8 relative z-10 border-b transition-colors duration-300",
        theme === 'light' ? "border-slate-200" : "border-slate-900"
      )}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className={cn("text-xs font-bold uppercase tracking-widest", theme === 'light' ? "text-amber-700" : "text-amber-500")}>{t('Target Audience')}</span>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-2 tracking-tight">{t('Who Can Apply?')}</h2>
            <div className={cn("h-0.5 w-12 mx-auto mt-4 mb-2", theme === 'light' ? "bg-amber-600" : "bg-amber-500")} />
            <p className={cn("max-w-xl mx-auto text-sm leading-relaxed mt-4", theme === 'light' ? "text-slate-700 font-medium" : "text-slate-400")}>
              {t('Our doors are open to any professional with commercial relationships, industry experience, or a broad network.')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { titleKey: 'Trade & Export Consultants', descKey: 'Professionals experienced in foreign trade, with connections to import-export companies.' },
              { titleKey: 'Logistics Industry Professionals', descKey: 'People working in shipping, customs, or logistics industries, or possessing a network in these fields.' },
              { titleKey: 'Sales & BizDev Specialists', descKey: 'People with B2B sales experience, a corporate customer base, or strong corporate networks.' },
              { titleKey: 'Independent Trade Representatives', descKey: 'Entrepreneurial professionals looking to work independently and add a new revenue stream to their portfolio.' }
            ].map((aud, i) => (
              <div 
                key={i} 
                className={cn(
                  "border rounded-xl p-6 transition-all duration-300 hover:-translate-y-1 block",
                  theme === 'light' 
                    ? "bg-white border-slate-200 hover:border-amber-500/30 hover:shadow-slate-200/50" 
                    : "bg-slate-900/60 border-slate-800/80 hover:border-amber-500/25"
                )}
              >
                <span className={cn(
                  "inline-block px-2.5 py-0.5 rounded border font-bold text-[10px] tracking-widest uppercase mb-4",
                  theme === 'light' 
                    ? "bg-amber-100/60 border-amber-200 text-amber-700" 
                    : "bg-amber-500/10 border-amber-500/25 text-amber-500"
                )}>
                  {t('Suitable')}
                </span>
                <h3 className={cn("text-base font-bold mb-3", theme === 'light' ? "text-slate-900" : "text-slate-150")}>{t(aud.titleKey)}</h3>
                <p className={cn("text-xs md:text-sm leading-relaxed font-light", theme === 'light' ? "text-slate-750 font-medium" : "text-slate-405")}>{t(aud.descKey)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      </>
      )}

      {/* 🚀 FORM SECTION */}
      {mode !== 'header' && (
      <section id="apply-partner" className={cn(
        "py-24 px-4 md:px-8 relative z-10 transition-colors duration-300",
        theme === 'light' ? "bg-slate-50 border-t border-slate-200" : "bg-gradient-to-b from-slate-950 to-slate-900/60"
      )}>
        <div className="max-w-4xl mx-auto text-center">
          <span className={cn("text-xs font-bold uppercase tracking-widest", theme === 'light' ? "text-amber-700" : "text-amber-500")}>{t('Application')}</span>
          <h2 className="text-3xl md:text-4xl font-extrabold mt-2 tracking-tight">{t('Become Our Sales Partner')}</h2>
          <div className={cn("h-0.5 w-12 mx-auto mt-4 mb-2", theme === 'light' ? "bg-amber-600" : "bg-amber-500")} />
          <p className={cn("max-w-xl mx-auto text-sm leading-relaxed mt-4", theme === 'light' ? "text-slate-700 font-medium" : "text-slate-400")}>
            {t('Fill out the form, and our team will contact you as soon as possible.')}
          </p>

          <div className={cn(
            "max-w-2xl mx-auto rounded-2xl p-6 md:p-10 text-left mt-10 relative border transition-all duration-300",
            theme === 'light' 
              ? "bg-white border-slate-200 shadow-xl" 
              : "bg-slate-900/80 border-slate-800/80 shadow-2xl"
          )}>
            {!isSubmitted ? (
              <form onSubmit={handleFormSubmit} className="space-y-6">
                {errorMsg && (
                  <div className={cn(
                    "border p-3 rounded-lg text-xs font-bold",
                    theme === 'light' 
                      ? "bg-red-50 border-red-200 text-red-700" 
                      : "bg-red-500/15 border-red-500/30 text-red-150"
                  )}>
                    {errorMsg}
                  </div>
                )}
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={cn("block text-[10px] uppercase tracking-wider font-bold mb-2", theme === 'light' ? "text-slate-700" : "text-slate-400")}>
                      {t('Full Name *')}
                    </label>
                    <div className="relative">
                      <input 
                        type="text" 
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder={language === 'tr' ? 'Adınız Soyadınız' : 'Your Full Name'}
                        className={cn(
                          "w-full rounded-lg py-2.5 px-3.5 pl-10 text-sm outline-none transition-all duration-300 border",
                          theme === 'light' 
                            ? "bg-slate-50 border-slate-200 text-slate-900 focus:border-amber-500 focus:bg-white placeholder-slate-400" 
                            : "bg-slate-950 border-slate-800 text-slate-100 focus:border-amber-500/50 focus:bg-amber-500/[0.02]"
                        )}
                      />
                      <User size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    </div>
                  </div>

                  <div>
                    <label className={cn("block text-[10px] uppercase tracking-wider font-bold mb-2", theme === 'light' ? "text-slate-700" : "text-slate-400")}>
                      {t('Company / Title')}
                    </label>
                    <div className="relative">
                      <input 
                        type="text" 
                        value={formData.company}
                        onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                        placeholder={language === 'tr' ? 'Şirket adı veya pozisyon' : 'Company name or position'}
                        className={cn(
                          "w-full rounded-lg py-2.5 px-3.5 pl-10 text-sm outline-none transition-all duration-300 border",
                          theme === 'light' 
                            ? "bg-slate-50 border-slate-200 text-slate-900 focus:border-amber-500 focus:bg-white placeholder-slate-400" 
                            : "bg-slate-950 border-slate-800 text-slate-100 focus:border-amber-500/50 focus:bg-amber-500/[0.02]"
                        )}
                      />
                      <Briefcase size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={cn("block text-[10px] uppercase tracking-wider font-bold mb-2", theme === 'light' ? "text-slate-700" : "text-slate-400")}>
                      {t('Email *')}
                    </label>
                    <div className="relative">
                      <input 
                        type="email" 
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="ornek@sirket.com"
                        className={cn(
                          "w-full rounded-lg py-2.5 px-3.5 pl-10 text-sm outline-none transition-all duration-300 border",
                          theme === 'light' 
                            ? "bg-slate-50 border-slate-200 text-slate-900 focus:border-amber-500 focus:bg-white placeholder-slate-400" 
                            : "bg-slate-950 border-slate-800 text-slate-100 focus:border-amber-500/50 focus:bg-amber-500/[0.02]"
                        )}
                      />
                      <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    </div>
                  </div>

                  <div>
                    <label className={cn("block text-[10px] uppercase tracking-wider font-bold mb-2", theme === 'light' ? "text-slate-700" : "text-slate-400")}>
                      {t('Phone')}
                    </label>
                    <div className="relative">
                      <input 
                        type="tel" 
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+90 5XX XXX XX XX"
                        className={cn(
                          "w-full rounded-lg py-2.5 px-3.5 pl-10 text-sm outline-none transition-all duration-300 border",
                          theme === 'light' 
                            ? "bg-slate-50 border-slate-200 text-slate-900 focus:border-amber-500 focus:bg-white placeholder-slate-400" 
                            : "bg-slate-950 border-slate-800 text-slate-100 focus:border-amber-500/50 focus:bg-amber-500/[0.02]"
                        )}
                      />
                      <Phone size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className={cn("block text-[10px] uppercase tracking-wider font-bold mb-2", theme === 'light' ? "text-slate-700" : "text-slate-400")}>
                    {t('Your Industry Experience')}
                  </label>
                  <select 
                    value={formData.sector}
                    onChange={(e) => setFormData({ ...formData, sector: e.target.value })}
                    className={cn(
                      "w-full rounded-lg py-2.5 px-3.5 text-sm outline-none transition-all duration-300 border appearance-none cursor-pointer",
                      theme === 'light' 
                        ? "bg-slate-50 border-slate-200 text-slate-900 focus:border-amber-500 focus:bg-white" 
                        : "bg-slate-950 border-slate-800 text-slate-300 focus:border-amber-500/50 focus:bg-amber-500/[0.02]"
                    )}
                  >
                    <option value="">{t('Select...')}</option>
                    <option value="foreign_trade">{t('Foreign Trade / Import-Export')}</option>
                    <option value="logistics">{t('Logistics / Shipping')}</option>
                    <option value="customs">{t('Customs Clearance')}</option>
                    <option value="sales">{t('Sales & Business Development')}</option>
                    <option value="manufacturing">{t('Manufacturing / Industry')}</option>
                    <option value="consulting">{t('Consulting')}</option>
                    <option value="other">{t('Other')}</option>
                  </select>
                </div>

                <div>
                  <label className={cn("block text-[10px] uppercase tracking-wider font-bold mb-2", theme === 'light' ? "text-slate-700" : "text-slate-400")}>
                    {t('Briefly Introduce Yourself')}
                  </label>
                  <textarea 
                    rows={4}
                    value={formData.note}
                    onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                    placeholder={t('Short info about your experiences, industries you work in, customer portfolio...')}
                    className={cn(
                      "w-full rounded-lg py-2.5 px-3.5 text-sm outline-none transition-all duration-300 border resize-none",
                      theme === 'light' 
                        ? "bg-slate-50 border-slate-200 text-slate-900 focus:border-amber-500 focus:bg-white placeholder-slate-400" 
                        : "bg-slate-950 border-slate-800 text-slate-100 focus:border-amber-500/50 focus:bg-amber-500/[0.02]"
                    )}
                  />
                </div>

                <div className="pt-2">
                  <button 
                    type="submit" 
                    className={cn(
                      "w-full font-extrabold text-sm py-3.5 px-4 rounded-lg transition-all duration-350 flex items-center justify-center gap-2 cursor-pointer border-none shadow-md",
                      theme === 'light' 
                        ? "bg-amber-600 hover:bg-amber-500 text-white" 
                        : "bg-amber-500 text-slate-950 hover:bg-amber-400"
                    )}
                  >
                    <span>{t('Submit My Application →')}</span>
                  </button>
                  <span className={cn(
                    "block text-center text-[10px] mt-4 leading-normal font-medium",
                    theme === 'light' ? "text-slate-500" : "text-slate-500"
                  )}>
                    {t('Your information is kept confidential. We will get back to you within 48 hours.')}
                  </span>
                </div>
              </form>
            ) : (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-12"
              >
                <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle2 className="text-emerald-500" size={32} />
                </div>
                <h3 className={cn("text-xl font-bold mb-2", theme === 'light' ? "text-slate-900" : "text-slate-100")}>{t('Your Application Has Been Received!')}</h3>
                <p className={cn("text-sm leading-normal max-w-sm mx-auto", theme === 'light' ? "text-slate-700 font-medium" : "text-slate-400")}>
                  {t('Our team will contact you as soon as possible. Thank you for your interest.')}
                </p>
              </motion.div>
            )}
          </div>
        </div>
      </section>
      )}
    </div>
  );
}
