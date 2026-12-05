import React from 'react';
import { Clock, Eye } from 'lucide-react';
import { cn } from '../../utils/cn';
import { BlogPost } from '../../wxm/types';
import { categoryColors } from './categoryColors';

interface BlogCardProps {
  article: BlogPost;
  onClick: () => void;
}

export function BlogCard({ article, onClick }: BlogCardProps) {
  const catBadgeColor = categoryColors[article.category] || 'text-blue-700 bg-blue-50 border-blue-200';

  return (
    <article
      onClick={onClick}
      className={cn(
        'group flex flex-col h-full rounded-2xl overflow-hidden',
        'bg-white border border-slate-200 hover:border-blue-500/50',
        'hover:-translate-y-1.5 transition-all duration-300 cursor-pointer shadow-sm hover:shadow-xl'
      )}
    >
      {/* Featured Image or Gradient Badge */}
      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
        {article.featuredImage ? (
          <img
            src={article.featuredImage}
            alt={article.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-100 via-slate-100 to-indigo-100 text-5xl">
            {article.emoji || '📝'}
          </div>
        )}

        {/* Featured Star Badge */}
        {article.featured && (
          <span className="absolute top-3 right-3 bg-amber-400 text-slate-950 font-black text-[10px] uppercase px-2.5 py-1 rounded-full shadow-md">
            ★ Öne Çıkan
          </span>
        )}

        {/* Category Badge */}
        <span className={cn('absolute bottom-3 left-3 px-2.5 py-1 rounded-lg text-[11px] font-bold border shadow-sm backdrop-blur-md', catBadgeColor)}>
          {article.category}
        </span>
      </div>

      {/* Card Content */}
      <div className="p-6 flex flex-col flex-1">
        <h3 className="font-extrabold text-base md:text-lg text-slate-900 leading-snug mb-3 group-hover:text-blue-600 transition-colors line-clamp-2">
          {article.title}
        </h3>

        <p className="text-slate-600 text-xs md:text-sm leading-relaxed mb-6 line-clamp-3 flex-1">
          {article.excerpt}
        </p>

        {/* Author & Footer Meta */}
        <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            {article.authorAvatar ? (
              <img src={article.authorAvatar} alt="" className="w-6 h-6 rounded-full object-cover border border-slate-200" />
            ) : (
              <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10px] font-bold">
                {article.author.charAt(0)}
              </div>
            )}
            <span className="font-medium text-slate-700 truncate max-w-[120px]">{article.author}</span>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-mono text-slate-500">
            <span className="flex items-center gap-1">
              <Clock size={12} className="text-slate-400" />
              {article.readTime}
            </span>
            <span className="flex items-center gap-1">
              <Eye size={12} className="text-slate-400" />
              {article.views || 0}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

