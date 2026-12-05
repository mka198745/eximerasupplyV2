import React from 'react';
import { cn } from '../../utils/cn';

export function FormattedArticleContent({ content }: { content: string }) {
  if (!content) return null;

  const lines = content.split('\n');
  return (
    <div className="space-y-5 text-slate-700 text-base md:text-lg leading-relaxed font-sans">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-2" />;

        if (trimmed.startsWith('## ')) {
          const headingText = trimmed.replace('## ', '');
          const slug = headingText.toLowerCase().replace(/[^a-z0-9]+/g, '-');
          return (
            <h2
              key={idx}
              id={slug}
              className="text-2xl md:text-3xl font-black text-slate-900 mt-10 mb-4 pt-4 flex items-center gap-3 border-b border-slate-200 pb-3 scroll-mt-28"
            >
              <span className="w-2.5 h-6 rounded-full bg-blue-600 shrink-0" />
              <span>{headingText}</span>
            </h2>
          );
        }

        if (trimmed.startsWith('### ')) {
          return (
            <h3 key={idx} className="text-xl md:text-2xl font-bold text-slate-900 mt-7 mb-3">
              {trimmed.replace('### ', '')}
            </h3>
          );
        }

        if (trimmed.startsWith('#### ')) {
          return (
            <h4 key={idx} className="text-lg font-bold text-slate-800 mt-5 mb-2">
              {trimmed.replace('#### ', '')}
            </h4>
          );
        }

        if (trimmed.startsWith('- [ ] ') || trimmed.startsWith('- [x] ')) {
          const isChecked = trimmed.startsWith('- [x] ');
          const text = trimmed.replace(/- \[[ x]\] /, '');
          return (
            <div key={idx} className="flex items-start gap-3 p-3.5 bg-slate-50 hover:bg-blue-50/40 rounded-xl border border-slate-200 my-2 text-sm md:text-base transition-colors">
              <span className={cn('w-5 h-5 rounded-md mt-0.5 flex items-center justify-center text-xs font-bold shrink-0 transition-colors', isChecked ? 'bg-emerald-600 text-white' : 'border-2 border-slate-300 text-transparent')}>
                ✓
              </span>
              <span className="text-slate-800 font-medium">{text}</span>
            </div>
          );
        }

        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <li key={idx} className="ml-6 list-disc text-slate-700 my-1.5 pl-1 leading-relaxed">
              {trimmed.substring(2)}
            </li>
          );
        }

        if (trimmed.startsWith('> ')) {
          return (
            <blockquote key={idx} className="p-5 my-6 bg-blue-50/70 border-l-4 border-blue-600 rounded-r-2xl text-slate-800 font-medium text-base md:text-lg leading-relaxed shadow-sm">
              <div className="flex items-start gap-3">
                <span className="text-3xl text-blue-500 font-serif leading-none">“</span>
                <p className="italic text-slate-700">{trimmed.replace('> ', '')}</p>
              </div>
            </blockquote>
          );
        }

        return (
          <p key={idx} className="text-slate-700 leading-relaxed font-normal">
            {trimmed}
          </p>
        );
      })}
    </div>
  );
}

