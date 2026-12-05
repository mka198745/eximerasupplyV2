/**
 * Careers — Open positions with apply flow
 */

import { MapPin, Clock, Briefcase, ArrowRight } from 'lucide-react';
import { AnimatedSection } from '../ui/AnimatedSection';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';

const positions = [
  { id: 1, title: 'Supply Chain Specialist',     location: 'Istanbul, TR',   type: 'Full-time', dept: 'Operations',   urgent: true  },
  { id: 2, title: 'Quality Control Inspector',   location: 'Shanghai, CN',   type: 'Full-time', dept: 'Quality',      urgent: true  },
  { id: 3, title: 'Logistics Coordinator',       location: 'Istanbul, TR',   type: 'Full-time', dept: 'Logistics',    urgent: false },
  { id: 4, title: 'Import/Export Specialist',    location: 'Istanbul, TR',   type: 'Full-time', dept: 'Compliance',   urgent: false },
  { id: 5, title: 'Procurement Specialist',      location: 'Remote',         type: 'Full-time', dept: 'Procurement',  urgent: false },
  { id: 6, title: 'Business Development Manager',location: 'London / Remote',type: 'Full-time', dept: 'Sales',        urgent: true  },
];

const deptColors: Record<string, string> = {
  Operations:  'bg-blue-500/10 text-blue-400',
  Quality:     'bg-emerald-500/10 text-emerald-400',
  Logistics:   'bg-sky-500/10 text-sky-400',
  Compliance:  'bg-violet-500/10 text-violet-400',
  Procurement: 'bg-orange-500/10 text-orange-400',
  Sales:       'bg-rose-500/10 text-rose-400',
};

export function Careers() {
  return (
    <section id="careers" className="py-24 md:py-32 bg-slate-950 relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      <div className="absolute left-0 bottom-0 w-[400px] h-[400px] rounded-full bg-blue-900/10 blur-[100px] pointer-events-none" />

      <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
        <div className="grid lg:grid-cols-5 gap-16 items-start">

          {/* Left — Header */}
          <div className="lg:col-span-2">
            <AnimatedSection direction="left">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 mb-6">
                <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
                <span className="text-xs font-semibold text-orange-300 uppercase tracking-widest">We're Hiring</span>
              </div>
            </AnimatedSection>

            <AnimatedSection direction="left" delay={100}>
              <h2 className="text-5xl md:text-6xl font-extrabold text-white tracking-tight leading-[1.05] mb-6">
                Build Your Career in{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-orange-600">
                  Global Trade.
                </span>
              </h2>
            </AnimatedSection>

            <AnimatedSection direction="left" delay={200}>
              <p className="text-lg text-slate-400 leading-relaxed mb-8">
                Join a team of supply chain professionals working with clients across 50 countries.
                We offer competitive compensation, remote-friendly roles, and real career progression.
              </p>
            </AnimatedSection>

            {/* Perks */}
            <AnimatedSection direction="left" delay={300}>
              <div className="space-y-3 mb-8">
                {[
                  '🌍 International client exposure',
                  '📈 Performance bonuses',
                  '🎓 Training & certification budget',
                  '🏠 Flexible & remote options',
                  '✈️ Travel opportunities',
                ].map((perk) => (
                  <div key={perk} className="flex items-center gap-3 text-sm text-slate-300">
                    <span>{perk}</span>
                  </div>
                ))}
              </div>
            </AnimatedSection>

            <AnimatedSection direction="left" delay={400}>
              <Button variant="accent" size="lg" showArrow href="#contact">
                Send Open Application
              </Button>
            </AnimatedSection>
          </div>

          {/* Right — Job listings */}
          <div className="lg:col-span-3 space-y-3">
            {positions.map((pos, i) => (
              <AnimatedSection key={pos.id} direction="right" delay={i * 80}>
                <div className={cn(
                  'group flex items-center gap-4 p-5 rounded-2xl cursor-pointer',
                  'bg-white/[0.03] border border-white/[0.07]',
                  'hover:bg-white/[0.07] hover:border-white/[0.15]',
                  'transition-all duration-250'
                )}>
                  {/* Dept icon */}
                  <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0', deptColors[pos.dept])}>
                    <Briefcase size={20} aria-hidden />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-base font-bold text-white truncate">{pos.title}</h3>
                      {pos.urgent && (
                        <span className="flex-shrink-0 px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-400 text-[10px] font-bold uppercase tracking-wide">
                          Urgent
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><MapPin size={11} aria-hidden />{pos.location}</span>
                      <span className="flex items-center gap-1"><Clock size={11} aria-hidden />{pos.type}</span>
                      <span className={cn('px-2 py-0.5 rounded-full', deptColors[pos.dept])}>{pos.dept}</span>
                    </div>
                  </div>

                  {/* Arrow */}
                  <ArrowRight
                    size={18}
                    className="flex-shrink-0 text-slate-600 group-hover:text-white group-hover:translate-x-1 transition-all duration-200"
                    aria-hidden
                  />
                </div>
              </AnimatedSection>
            ))}

            <AnimatedSection delay={600}>
              <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-600/10 to-blue-900/10 border border-blue-500/20 text-center">
                <p className="text-sm text-slate-400 mb-3">Don't see your role? We're always looking for exceptional talent.</p>
                <Button variant="ghost" size="sm" href="#contact">Send Spontaneous Application</Button>
              </div>
            </AnimatedSection>
          </div>
        </div>
      </div>
    </section>
  );
}
