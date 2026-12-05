/**
 * Global Hubs — Interactive network cards replacing the previous geographic world map.
 * Showcases EXIMERA's strategic gateways, operational services, and global transit routes.
 */

import { useState } from 'react';
import { AnimatedSection } from '../ui/AnimatedSection';
import { SectionHeader } from '../ui/SectionHeader';
import { cn } from '../../utils/cn';
import { useLanguage } from '../../utils/LanguageContext';
import { Globe, MapPin, ArrowRight, Activity, Wifi, Shield, ArrowUpRight } from 'lucide-react';

interface CountryHub {
  id: string;
  name: string;
  services: number;
  region: 'asia' | 'europe' | 'middle-east';
  transitTime: string;
  status: string;
  capabilities: string[];
}

const countries: CountryHub[] = [
  { id: 'germany',    name: 'Germany',    services: 8,  region: 'europe',      transitTime: '2-4 Days',  status: 'Direct Channel Active', capabilities: ['Customs Clearance', 'Warehousing', 'Last-mile Delivery'] },
  { id: 'italy',      name: 'Italy',      services: 7,  region: 'europe',      transitTime: '3-5 Days',  status: 'Optimal Routing',       capabilities: ['Sea/Land Intermodal', 'Local Storage', 'Local Brokerage'] },
  { id: 'poland',     name: 'Poland',     services: 6,  region: 'europe',      transitTime: '3-6 Days',  status: 'Clearing Route Active', capabilities: ['Express Freight', 'Borders Clearing', 'Consolidation'] },
  { id: 'china',      name: 'China',      services: 10, region: 'asia',        transitTime: '5-8 Days',  status: 'Express Route Active',  capabilities: ['Sourcing Audit', 'Export License Handling', 'Quality Control'] },
  { id: 'vietnam',    name: 'Vietnam',    services: 8,  region: 'asia',        transitTime: '6-9 Days',  status: 'Standard Routing',      capabilities: ['Manufacturing Compliance', 'Port Lodging', 'Container Loading'] },
  { id: 'india',      name: 'India',      services: 9,  region: 'asia',        transitTime: '4-7 Days',  status: 'Optimal Channel',       capabilities: ['Supplier Vetting', 'Sea Freight Forwarding', 'Intermodal Rail'] },
  { id: 'pakistan',   name: 'Pakistan',   services: 7,  region: 'asia',        transitTime: '4-6 Days',  status: 'Hub Channel Active',    capabilities: ['Origin Certificate Handling', 'Bulk Carrier Sourcing', 'Customs'] },
  { id: 'bangladesh', name: 'Bangladesh', services: 6,  region: 'asia',        transitTime: '5-7 Days',  status: 'Direct Route Active',   capabilities: ['Vessel Booking', 'Apparel Logistics Specialization', 'Export Docs'] },
  { id: 'uae',        name: 'UAE',        services: 8,  region: 'middle-east', transitTime: '2-4 Days',  status: 'VIP Express Route',     capabilities: ['Freezone Entry Management', 'Transshipment Sourcing', 'Air cargo'] },
];

const regionColors = {
  'asia':        { dot: '#60A5FA', border: 'border-blue-500/30',  bg: 'bg-blue-500/5',  text: 'text-blue-400',  glow: 'shadow-blue-500/10' },
  'europe':      { dot: '#34D399', border: 'border-emerald-500/30', bg: 'bg-emerald-500/5', text: 'text-emerald-400', glow: 'shadow-emerald-500/10' },
  'middle-east': { dot: '#FBBF24', border: 'border-amber-500/30',  bg: 'bg-amber-500/5',  text: 'text-amber-400',  glow: 'shadow-amber-500/10' },
};

export function WorldMap() {
  const [active, setActive] = useState<string>('germany');
  const [regionFilter, setRegionFilter] = useState<'all' | 'europe' | 'asia' | 'middle-east'>('all');
  const { t } = useLanguage();

  const activeCountry = countries.find((c) => c.id === active) || countries[0];

  const filteredCountries = regionFilter === 'all' 
    ? countries 
    : countries.filter(c => c.region === regionFilter);

  return (
    <section id="countries" className="py-24 md:py-32 bg-slate-950 relative overflow-hidden transition-all duration-300">
      {/* Background elegant lighting highlights */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-blue-500/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] rounded-full bg-emerald-500/5 blur-[120px] pointer-events-none" />

      <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
        <SectionHeader
          eyebrow={t('Global Presence')}
          title={t('Operating in')}
          titleHighlight={t('50+ Countries')}
          description={t('Strategic offices in key manufacturing hubs with vetted local agents across 50 countries for on-the-ground coverage.')}
          dark
        />

        {/* Region filter and interactive controllers */}
        <AnimatedSection className="flex flex-wrap gap-2 md:gap-3 mb-12 justify-center">
          <button
            onClick={() => setRegionFilter('all')}
            className={cn(
              "px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all duration-200 border",
              regionFilter === 'all'
                ? "bg-white/10 border-white/20 text-white shadow-lg"
                : "bg-white/[0.02] border-white/5 text-slate-400 hover:text-white hover:bg-white/5"
            )}
          >
            {t('All Fields')}
          </button>
          <button
            onClick={() => setRegionFilter('europe')}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all duration-200 border",
              regionFilter === 'europe'
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-md shadow-emerald-500/5"
                : "bg-white/[0.02] border-white/5 text-slate-400 hover:text-white hover:bg-white/5"
            )}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            {t('Europe')}
          </button>
          <button
            onClick={() => setRegionFilter('asia')}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all duration-200 border",
              regionFilter === 'asia'
                ? "bg-blue-500/10 border-blue-500/30 text-blue-400 shadow-md shadow-blue-500/5"
                : "bg-white/[0.02] border-white/5 text-slate-400 hover:text-white hover:bg-white/5"
            )}
          >
            <span className="w-2 h-2 rounded-full bg-blue-400" />
            {t('Asia')}
          </button>
          <button
            onClick={() => setRegionFilter('middle-east')}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all duration-200 border",
              regionFilter === 'middle-east'
                ? "bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-md shadow-amber-500/5"
                : "bg-white/[0.02] border-white/5 text-slate-400 hover:text-white hover:bg-white/5"
            )}
          >
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            {t('Middle East')}
          </button>
        </AnimatedSection>

        {/* Global Logistics Network Grid */}
        <AnimatedSection>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            
            {/* Left Side: Headquarters Control & Connection Visualizer */}
            <div className="lg:col-span-5 xl:col-span-4 bg-slate-900/60 backdrop-blur-md border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden shadow-2xl">
              <div className="absolute inset-x-0 top-0 h-[100px] bg-gradient-to-b from-blue-500/10 to-transparent opacity-30 pointer-events-none" />
              
              <div>
                <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-blue-500 animate-pulse" />
                    <span className="text-xs font-mono tracking-widest text-slate-400 uppercase">{t('SYSTEM GATEWAY')}</span>
                  </div>
                  <Wifi className="w-4 h-4 text-emerald-400" />
                </div>

                {/* HQ Gateway Information Card */}
                <div className="bg-slate-950/70 border border-white/5 rounded-2xl p-5 mb-6 shadow-inner">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <span className="text-xs text-blue-500 font-mono tracking-wider uppercase font-medium">{t('Global HQ')}</span>
                      <h3 className="text-xl font-bold text-white mt-1">{t('Turkey Hub')}</h3>
                    </div>
                    <div className="bg-blue-600/10 border border-blue-500/20 text-xs px-2.5 py-1 rounded-md text-blue-400 font-mono">
                      IST-01
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {t('Central clearance gateway routing supply streams between continents. Unified monitoring, secure audits, and direct partner allocation.')}
                  </p>
                </div>

                {/* Animated Connection Arc and Particle representation */}
                <div className="relative py-12 flex justify-center items-center">
                  <div className="absolute inset-0 flex justify-center items-center pointer-events-none">
                    <div className="w-40 h-40 rounded-full border border-dashed border-white/10 animate-spin" style={{ animationDuration: '30s' }} />
                    <div className="w-32 h-32 rounded-full border border-dashed border-white/5 animate-spin" style={{ animationDuration: '15s', animationDirection: 'reverse' }} />
                  </div>

                  {/* SVG Animated Transmission Waveforms */}
                  <svg className="w-full h-24 relative z-10" viewBox="0 0 200 80">
                    <defs>
                      <linearGradient id="waveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#2563EB" />
                        <stop offset="50%" stopColor={regionColors[activeCountry.region].dot} />
                        <stop offset="100%" stopColor="#2563EB" stopOpacity="0.2" />
                      </linearGradient>
                    </defs>
                    
                    {/* Pulsing visual connection wave */}
                    <path
                      d="M 20,40 Q 60,10 100,40 T 180,40"
                      fill="none"
                      stroke="url(#waveGrad)"
                      strokeWidth="2"
                      strokeDasharray="4 4"
                    >
                      <animate attributeName="stroke-dashoffset" from="0" to="-20" dur="1.2s" repeatCount="indefinite" />
                    </path>
                    <path
                      d="M 20,40 Q 60,70 100,40 T 180,40"
                      fill="none"
                      stroke="url(#waveGrad)"
                      strokeWidth="1.2"
                      opacity="0.4"
                      strokeDasharray="6 3"
                    >
                      <animate attributeName="stroke-dashoffset" from="0" to="24" dur="1.8s" repeatCount="indefinite" />
                    </path>

                    {/* Nodes representing the link */}
                    <circle cx="20" cy="40" r="5" fill="#2563EB" className="animate-pulse" />
                    <circle cx="180" cy="40" r="5" fill={regionColors[activeCountry.region].dot} className="animate-pulse" />
                  </svg>
                  
                  {/* Floating labels */}
                  <span className="absolute left-2 top-8 text-[10px] font-mono text-blue-500 font-bold bg-blue-500/5 border border-blue-500/15 px-2 py-0.5 rounded">{t('Turkey Hub').toUpperCase()}</span>
                  <span className="absolute right-2 bottom-6 text-[10px] font-mono text-slate-400 font-bold bg-white/5 px-2 py-0.5 rounded" style={{ color: regionColors[activeCountry.region].dot }}>{t(activeCountry.name).toUpperCase()}</span>
                </div>
              </div>

              {/* Connected Telemetry */}
              <div className="mt-6 pt-6 border-t border-white/5">
                <span className="text-[10px] font-mono text-slate-400 tracking-wider block mb-3">{t('CONNECTION TELEMETRY')}</span>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span className="flex items-center gap-1.5 text-slate-400"><Activity className="w-3.5 h-3.5 text-slate-500" /> {t('Ping Transit')}</span>
                    <span className="font-mono font-medium text-white">{t(activeCountry.transitTime)} {t('Transit')}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span className="flex items-center gap-1.5 text-slate-400"><Shield className="w-3.5 h-3.5 text-slate-500" /> {t('Link Protocol')}</span>
                    <span className="font-mono font-medium text-emerald-400">{t(activeCountry.status)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span className="flex items-center gap-1.5 text-slate-400"><Globe className="w-3.5 h-3.5 text-slate-500" /> {t('Active Operations')}</span>
                    <span className="font-mono font-medium text-blue-400">{activeCountry.services} {t('Flagship Services')}</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Right Side: Animated Hubs grid */}
            <div className="lg:col-span-7 xl:col-span-8 flex flex-col justify-between">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredCountries.map((c) => {
                  const isActive = active === c.id;
                  const col = regionColors[c.region];
                  
                  return (
                    <div
                      key={c.id}
                      onClick={() => setActive(c.id)}
                      className={cn(
                        "group p-5 rounded-2xl border cursor-pointer transition-all duration-300 relative overflow-hidden select-none",
                        isActive
                          ? `bg-slate-900 border-white/10 shadow-lg ${col.glow}`
                          : "bg-slate-950/50 border-white/[0.04] hover:bg-slate-900/40 hover:border-white/[0.08]"
                      )}
                    >
                      {/* Active glowing indicator light */}
                      <div className="absolute top-0 left-0 w-full h-[2px] overflow-hidden">
                        <div 
                          className={cn(
                            "h-full w-full transition-all duration-500", 
                            isActive ? "opacity-100" : "opacity-0"
                          )}
                          style={{
                            background: `linear-gradient(90deg, transparent, ${col.dot}, transparent)`
                          }}
                        />
                      </div>

                      {/* Header containing name and active dot */}
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <span 
                            className="w-2 h-2 rounded-full flex-shrink-0 animate-ping"
                            style={{ backgroundColor: col.dot }}
                          />
                          <h4 className="font-bold text-white group-hover:text-white transition-colors duration-200">
                            {t(c.name)}
                          </h4>
                        </div>
                        <span 
                          className={cn("text-[10px] font-mono font-semibold px-2 py-0.5 rounded", col.text, col.bg)}
                        >
                          {t(c.region === 'middle-east' ? 'Middle East' : c.region.charAt(0).toUpperCase() + c.region.slice(1)).toUpperCase()}
                        </span>
                      </div>

                      {/* Capabilities tag preview */}
                      <div className="space-y-1.5 mb-5">
                        <div className="text-[10px] font-mono text-slate-500 tracking-wider">{t('CAPABILITIES')}</div>
                        <div className="flex flex-wrap gap-1">
                          {c.capabilities.slice(0, 2).map((cap, idx) => (
                            <span key={idx} className="text-[10px] text-slate-400 bg-white/[0.03] border border-white/5 px-2 py-0.5 rounded-md">
                              {t(cap)}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Connection specs inside card */}
                      <div className="flex items-center justify-between pt-3 border-t border-white/5 text-[11px] text-slate-500 font-mono">
                        <span className="flex items-center gap-1">
                          <Activity className="w-3 h-3" /> {t(c.transitTime)}
                        </span>
                        <span 
                          className={cn(
                            "flex items-center gap-1 transition-all duration-300", 
                            isActive ? col.text : "text-slate-500 group-hover:text-slate-400"
                          )}
                        >
                          {t('Connected')} <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>

                    </div>
                  );
                })}
              </div>

              {/* Detailed Active Gateway Route specs */}
              <div className="mt-8 bg-white/[0.02] border border-white/[0.06] rounded-2xl p-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-[150px] h-[150px] bg-emerald-500/5 rounded-full blur-[60px] pointer-events-none" />
                
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                      <span>{t('Active Route Details: Turkey HQ ➔')} {t(activeCountry.name)} {t('Portal')}</span>
                    </div>
                    <div className="text-sm font-semibold text-white">
                      {t('Full-scope coverage with')} {activeCountry.services} {t('registered local networks & verified customs brokers')}
                    </div>
                  </div>
                  <a
                    href="#contact"
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white transition-all duration-200 shadow-lg shadow-blue-600/10 hover:shadow-blue-600/20 group-hover:translate-x-1"
                  >
                    {t('Establish Contact Route')}
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-white/5">
                  {activeCountry.capabilities.map((cap, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-slate-400">
                      <span className="text-emerald-400 font-bold">✓</span>
                      <span>{t(cap)}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>
        </AnimatedSection>
      </div>
    </section>
  );
}
