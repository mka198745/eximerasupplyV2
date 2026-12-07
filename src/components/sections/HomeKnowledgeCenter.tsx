import { databaseState } from '../../utils/databaseState';
import { BLOG_LINES, BLOG_SUBTITLE } from '../../wxm/data/homepageContent';
import type { SectionInstance } from '../../wxm/types';
/**
 * HomeKnowledgeCenter — "EXIMERA Bilgi Merkezi" Homepage Showcase Section
 * 
 * Placed immediately below "EXIMERA Ağ Geçidi" (GatewayCards) on the homepage.
 * Features a 4-card grid:
 * - Cards 1-3: The 3 latest published blog posts.
 * - Card 4: "Bilgi Merkezine Göz At" call-to-action card linking to the full blog hub.
 */

import { useState, useEffect } from 'react';
import { BookOpen, ArrowRight, ArrowUpRight, Clock, Calendar, Sparkles, CheckCircle2, User } from 'lucide-react';
import { useLanguage } from '../../utils/LanguageContext';
import { cn } from '../../utils/cn';
import { AnimatedSection } from '../ui/AnimatedSection';
import { BlogPost } from '../../wxm/types';
import { DEFAULT_BLOG_POSTS } from '../../wxm/data/defaultBlog';
import { categoryColors } from '../blog/categoryColors';

export function HomeKnowledgeCenter({ cms }: { cms?: Partial<SectionInstance> } = {}) {
  const { language, t } = useLanguage();
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Track global theme
  useEffect(() => {
    const currentTheme = (document.documentElement.getAttribute('data-theme') as 'dark' | 'light') || 'dark';
    setTheme(currentTheme);

    const observer = new MutationObserver(() => {
      const val = (document.documentElement.getAttribute('data-theme') as 'dark' | 'light') || 'dark';
      setTheme(val);
    });

    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  // Posts state synchronized with CMS & PHP API & local cache
  const [posts, setPosts] = useState<BlogPost[]>(() => {
    try {
      const saved = databaseState.getItem('wxm_blog_posts');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return DEFAULT_BLOG_POSTS;
  });

  useEffect(() => {
    const fetchPHPPosts = async () => {
      try {
        const res = await fetch('/php/api.php?action=get_posts');
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data) && json.data.length > 0) {
            const mappedPosts: BlogPost[] = json.data.map((item: any) => ({
              id: String(item.id),
              slug: item.slug,
              title: item.title,
              excerpt: item.excerpt || '',
              content: item.content || '',
              featuredImage: item.featured_image || 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=1200',
              category: item.category_name || item.category || 'Quality Control',
              tags: Array.isArray(item.tags) ? item.tags : ['Global Trade'],
              author: item.author || 'Selim Arslan',
              authorRole: 'Dış Ticaret Uzmanı',
              authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
              status: item.status || 'published',
              featured: false,
              views: Number(item.views) || 0,
              likes: Number(item.likes) || 0,
              readTime: '5 min',
              publishedAt: item.created_at ? item.created_at.substring(0, 10) : '2026-01-15',
              updatedAt: item.updated_at ? item.updated_at.substring(0, 10) : '2026-01-15',
              seoTitle: item.title,
              seoDescription: item.excerpt,
              seoKeywords: 'blog, dış ticaret, tedarik',
              emoji: '📝'
            }));
            setPosts(mappedPosts);
          }
        }
      } catch (e) {
        // Keep current state
      }
    };

    fetchPHPPosts();

    const syncBlog = () => {
      try {
        const savedPosts = databaseState.getItem('wxm_blog_posts');
        if (savedPosts) {
          const parsed = JSON.parse(savedPosts);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setPosts(parsed);
          }
        }
        const savedEnabled = databaseState.getItem('wxm_blog_enabled');
        if (savedEnabled !== null) {
          setIsBlogEnabled(savedEnabled === 'true');
        }
      } catch (e) {}
    };

    window.addEventListener('wxm_data_updated', syncBlog);
    window.addEventListener('storage', syncBlog);
    return () => {
      window.removeEventListener('wxm_data_updated', syncBlog);
      window.removeEventListener('storage', syncBlog);
    };
  }, []);

  // Blog Enabled / Disabled mode state
  const [isBlogEnabled, setIsBlogEnabled] = useState<boolean>(() => {
    try {
      const saved = databaseState.getItem('wxm_blog_enabled');
      return saved !== null ? saved === 'true' : true;
    } catch (e) {
      return true;
    }
  });

  // Filter published posts and take the 3 most recent articles
  const publishedPosts = posts.filter((p) => p.status !== 'draft');
  const latestThree = publishedPosts.slice(0, 3);

  // If blog is disabled (passive mode), hide from homepage
  if (!isBlogEnabled) {
    return null;
  }

  return (
    <section 
      id="sec-home-knowledge-center"
      className={cn(
        "py-16 md:py-24 relative overflow-hidden transition-colors duration-300",
        theme === 'light' 
          ? "bg-slate-50/80 border-t border-slate-200/80" 
          : "bg-[#040814] border-t border-white/5"
      )}
    >
      {/* Decorative ambient background */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden>
        <div className={cn(
          "absolute top-1/3 left-1/2 -translate-x-1/2 w-[900px] h-[400px] rounded-full blur-[140px] opacity-15",
          theme === 'light' ? "bg-blue-400/25" : "bg-blue-600/10"
        )} />
      </div>

      <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16 relative z-10">
        
        {/* Section Header */}
        <AnimatedSection direction="up" className="flex flex-col md:flex-row md:items-end justify-between mb-12 md:mb-16 gap-6">
          <div className="max-w-3xl space-y-3">
            <div className="flex items-center gap-2">
              <span className={cn(
                "inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider px-3.5 py-1 rounded-full border shadow-xs",
                theme === 'light' 
                  ? "bg-blue-50 border-blue-200 text-blue-700" 
                  : "bg-blue-500/10 border-blue-500/20 text-blue-400"
              )}>
                <BookOpen size={13} className="text-blue-600 dark:text-blue-400" />
                <span>{cms?.content?.tagline === undefined || cms.content.tagline === 'EXIMERA Sourcing & Delivery Hub' ? (language === 'tr' ? 'EXIMERA Tedarik & Teslimat Rehberi' : 'EXIMERA Sourcing & Delivery Hub') : t(cms.content.tagline)}</span>
              </span>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {publishedPosts.length} {language === 'tr' ? 'Uzman Rehber & Analiz' : 'Articles & Guides'}
              </span>
            </div>

            <h2 className={cn(
              "text-3xl sm:text-4xl md:text-5xl font-black tracking-tight",
              theme === 'light' ? "text-slate-900" : "text-white"
            )}>
              {cms?.title === undefined || cms.title === BLOG_LINES.join(' ') ? (language === 'tr' ? 'Kapı Teslimi İthalat, Kalite &' : BLOG_LINES[0]) : t(cms.title)}{' '}
              <span className="text-blue-600 dark:text-blue-400">
                {cms?.title === undefined || cms.title === BLOG_LINES.join(' ') ? (language === 'tr' ? 'Tedarik Rehberi' : BLOG_LINES[1]) : null}
              </span>
            </h2>

            <p className={cn(
              "text-sm sm:text-base leading-relaxed font-normal max-w-2xl",
              theme === 'light' ? "text-slate-600" : "text-slate-400"
            )}>
              {cms?.subtitle !== undefined && cms.subtitle !== BLOG_SUBTITLE ? t(cms.subtitle) : language === 'tr'
                ? 'Fabrika çıkışından deponuzun kapısına kadar DDP/DAP teslim modelleri, bağımsız AQL kalite denetimleri, gümrükleme maliyetleri ve güvenli ürün tedariki rehberleri.'
                : 'Field guides on DDP/DAP doorstep delivery terms, independent AQL quality inspections, customs clearance costs, and risk-free product sourcing.'}
            </p>
          </div>

          <div className="flex-shrink-0">
            <a
              href="/blog"
              className={cn(
                "inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 border shadow-xs group",
                theme === 'light'
                  ? "bg-white hover:bg-blue-50 text-slate-800 hover:text-blue-700 border-slate-200 hover:border-blue-300"
                  : "bg-white/5 hover:bg-white/10 text-white border-white/10 hover:border-blue-400/40"
              )}
            >
              <span>{language === 'tr' ? 'Tüm Rehberleri Gör' : 'View All Guides'}</span>
              <ArrowRight size={16} className="text-blue-500 transition-transform duration-200 group-hover:translate-x-1" />
            </a>
          </div>
        </AnimatedSection>

        {/* 4-Card Grid System */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          
          {/* CARDS 1, 2, 3: The 3 Latest Articles */}
          {latestThree.map((post, idx) => {
            const badgeClass = categoryColors[post.category] || 'text-blue-700 bg-blue-50 border-blue-200';
            const postUrl = `/blog/${post.slug || post.id}`;

            return (
              <AnimatedSection 
                key={post.id} 
                direction="up" 
                delay={idx * 75}
                className="h-full"
              >
                <a
                  href={postUrl}
                  className={cn(
                    "group flex flex-col h-full rounded-2xl border overflow-hidden transition-all duration-300",
                    "hover:-translate-y-2 hover:shadow-xl cursor-pointer select-none",
                    theme === 'light'
                      ? "bg-white border-slate-200/80 hover:border-blue-300 shadow-sm hover:shadow-blue-900/5"
                      : "bg-[#080e22] border-white/10 hover:border-blue-500/40 hover:bg-[#0c1430] shadow-sm hover:shadow-blue-500/10"
                  )}
                >
                  {/* Article Thumbnail */}
                  <div className="relative h-48 w-full overflow-hidden bg-slate-950/20">
                    <img
                      src={post.featuredImage}
                      alt={post.title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />

                    {/* Category badge */}
                    <div className="absolute top-3 left-3">
                      <span className={cn('px-2.5 py-0.5 rounded-lg text-xs font-bold border shadow-xs backdrop-blur-xs', badgeClass)}>
                        {post.category}
                      </span>
                    </div>

                    {/* Reading time */}
                    <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-xs text-white text-[11px] font-mono px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Clock size={11} className="text-slate-300" />
                      <span>{post.readTime}</span>
                    </div>

                    {/* Date */}
                    <div className="absolute bottom-3 left-3 text-[11px] text-white/90 font-medium flex items-center gap-1.5">
                      <Calendar size={11} className="text-blue-300" />
                      <span>{post.publishedAt}</span>
                    </div>
                  </div>

                  {/* Article Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-2">
                      <h3 className={cn(
                        "text-base sm:text-lg font-black tracking-tight line-clamp-2 leading-snug transition-colors duration-200",
                        theme === 'light'
                          ? "text-slate-900 group-hover:text-blue-600"
                          : "text-white group-hover:text-blue-400"
                      )}>
                        {post.title}
                      </h3>

                      <p className={cn(
                        "text-xs sm:text-sm line-clamp-2 leading-relaxed font-normal",
                        theme === 'light' ? "text-slate-600" : "text-slate-400"
                      )}>
                        {post.excerpt || (language === 'tr' ? 'Uluslararası dış ticaret ve lojistik süreçlerine yönelik kapsamlı saha analizleri ve rehber içerik.' : 'Comprehensive field analyses and guides on international trade and logistics.')}
                      </p>
                    </div>

                    {/* Author info & Read More Link */}
                    <div className={cn(
                      "pt-3 border-t flex items-center justify-between text-xs",
                      theme === 'light' ? "border-slate-100" : "border-white/5"
                    )}>
                      <div className="flex items-center gap-2">
                        {post.authorAvatar ? (
                          <img
                            src={post.authorAvatar}
                            alt={post.author}
                            className="w-6 h-6 rounded-full object-cover border border-slate-300/40"
                          />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px]">
                            {post.author.charAt(0)}
                          </div>
                        )}
                        <span className={cn(
                          "font-bold truncate max-w-[110px]",
                          theme === 'light' ? "text-slate-700" : "text-slate-300"
                        )}>
                          {post.author}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 font-bold text-blue-600 dark:text-blue-400 group-hover:underline">
                        <span>{language === 'tr' ? 'Oku' : 'Read'}</span>
                        <ArrowUpRight size={14} className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>
                  </div>
                </a>
              </AnimatedSection>
            );
          })}

          {/* CARD 4: "Bilgi Merkezine Göz At" (Browse Knowledge Center CTA Card) */}
          <AnimatedSection direction="up" delay={250} className="h-full">
            <a
              href="/blog"
              className={cn(
                "group relative flex flex-col justify-between h-full rounded-2xl p-6 sm:p-7 overflow-hidden transition-all duration-300",
                "hover:-translate-y-2 hover:shadow-2xl cursor-pointer select-none",
                "bg-gradient-to-br from-blue-700 via-blue-800 to-slate-950 text-white border border-blue-500/40 shadow-xl shadow-blue-950/30"
              )}
            >
              {/* Background ambient accents */}
              <div className="absolute top-0 right-0 w-44 h-44 bg-blue-400/20 rounded-full blur-3xl pointer-events-none group-hover:scale-125 transition-transform duration-500" />
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-cyan-400/10 rounded-full blur-2xl pointer-events-none" />
              <div className="absolute inset-0 bg-[radial-gradient(#ffffff0d_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

              {/* Top Badge */}
              <div className="relative z-10 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-white/15 text-blue-200 backdrop-blur-xs border border-white/20">
                  <Sparkles size={13} className="text-cyan-300" />
                  <span>{language === 'tr' ? 'Tedarik Kütüphanesi' : 'Sourcing Library'}</span>
                </div>

                <div className="space-y-2">
                  <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight group-hover:text-blue-100 transition-colors">
                    {language === 'tr' ? 'Kapı Teslimi Tedarik Rehberleri' : 'Doorstep Sourcing Guides'}
                  </h3>

                  <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed font-medium">
                    {language === 'tr'
                      ? 'DDP/DAP kapı teslim modelleri, fabrika kalite kontrolleri, gümrük süreçleri ve sektörel hammadde tedarik analizlerini keşfedin.'
                      : 'Explore DDP/DAP doorstep delivery models, factory quality audits, customs procedures, and sectoral commodity sourcing analyses.'}
                  </p>
                </div>

                {/* Key Benefits List */}
                <div className="space-y-2 pt-2 text-xs font-semibold text-blue-100/95">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-cyan-400 shrink-0" />
                    <span>{language === 'tr' ? 'DDP & DAP Kapı Teslimat Rehberleri' : 'DDP & DAP Doorstep Delivery Guides'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-cyan-400 shrink-0" />
                    <span>{language === 'tr' ? 'Fabrika & Yükleme Denetim Standartları' : 'Factory & Loading Inspection Standards'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-cyan-400 shrink-0" />
                    <span>{language === 'tr' ? 'Sektörel Ürün & Hammadde Analizleri' : 'Sectoral Product & Commodity Analyses'}</span>
                  </div>
                </div>
              </div>

              {/* Bottom CTA Button */}
              <div className="relative z-10 pt-6 mt-auto">
                <div className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl font-black text-xs sm:text-sm bg-white text-blue-900 group-hover:bg-blue-50 transition-all duration-200 shadow-md group-hover:shadow-lg">
                  <span>{language === 'tr' ? 'Tüm İçerikleri İncele' : 'Browse All Articles'}</span>
                  <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1.5 text-blue-700" />
                </div>
              </div>
            </a>
          </AnimatedSection>

        </div>
      </div>
    </section>
  );
}
