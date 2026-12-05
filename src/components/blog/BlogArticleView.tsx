import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowLeft, Calendar, Clock, Eye, ThumbsUp, Share2, 
  Check, MessageSquare, Send, Tag as TagIcon, Bookmark,
  ChevronRight, ExternalLink, ShieldCheck, Download,
  Sparkles, Mail, UserCheck, Home, LayoutGrid, ChevronDown,
  BookOpen
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { BlogPost, BlogCategory, BlogComment } from '../../wxm/types';
import { categoryColors } from './categoryColors';
import { FormattedArticleContent } from './FormattedArticleContent';

interface BlogArticleViewProps {
  article: BlogPost;
  allPosts: BlogPost[];
  categories?: BlogCategory[];
  onBack: () => void;
  onSelectArticle: (post: BlogPost) => void;
  onSelectCategory?: (category: string) => void;
  onLike: (postId: string) => void;
  comments: BlogComment[];
  onAddComment: (comment: BlogComment) => void;
  t: (text: string) => string;
}

export function BlogArticleView({
  article,
  allPosts,
  categories,
  onBack,
  onSelectArticle,
  onSelectCategory,
  onLike,
  comments,
  onAddComment,
  t,
}: BlogArticleViewProps) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [commentName, setCommentName] = useState('');
  const [commentEmail, setCommentEmail] = useState('');
  const [commentText, setCommentText] = useState('');
  const [commentSuccess, setCommentSuccess] = useState(false);
  const [hasLiked, setHasLiked] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSuccess, setNewsletterSuccess] = useState(false);
  const [categoriesDropdownOpen, setCategoriesDropdownOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [mainHeaderHeight, setMainHeaderHeight] = useState(() => {
    if (typeof window !== 'undefined') {
      const el = document.querySelector('header.fixed') || document.querySelector('header');
      if (el) {
        const rect = el.getBoundingClientRect();
        const bottom = Math.round(rect.bottom > 0 ? rect.bottom : rect.height);
        if (bottom > 0) return bottom;
      }
    }
    return 72;
  });
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Measure and track the main site's fixed navigation bar height/bottom edge
  useEffect(() => {
    const updateHeaderHeight = () => {
      const el = document.querySelector('header.fixed') || document.querySelector('header');
      if (el) {
        const rect = el.getBoundingClientRect();
        const bottom = Math.round(rect.bottom > 0 ? rect.bottom : rect.height);
        if (bottom > 0) {
          setMainHeaderHeight(bottom);
        }
      }
    };

    updateHeaderHeight();
    window.addEventListener('resize', updateHeaderHeight);
    window.addEventListener('scroll', updateHeaderHeight, { passive: true });

    let observer: ResizeObserver | null = null;
    const el = document.querySelector('header.fixed') || document.querySelector('header');
    if (el && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => updateHeaderHeight());
      observer.observe(el);
    }

    return () => {
      window.removeEventListener('resize', updateHeaderHeight);
      window.removeEventListener('scroll', updateHeaderHeight);
      if (observer) observer.disconnect();
    };
  }, []);

  // Close categories dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setCategoriesDropdownOpen(false);
      }
    };
    if (categoriesDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [categoriesDropdownOpen]);

  // Scroll reading progress & sticky header state
  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      const currentScroll = window.scrollY;
      if (totalHeight > 0) {
        setScrollProgress(Math.min(100, Math.max(0, (currentScroll / totalHeight) * 100)));
      }
      setIsScrolled(currentScroll > 50);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Unique categories with counts, synchronized with settings and posts
  const categoriesList = React.useMemo(() => {
    if (categories && categories.length > 0) {
      return categories.map((c) => ({
        name: c.name,
        count: c.postCount,
        icon: c.icon || '📁'
      }));
    }
    const counts: Record<string, number> = {};
    allPosts.forEach((p) => {
      const cat = p.category || 'Genel';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return Object.entries(counts).map(([name, count]) => ({ name, count, icon: '📁' }));
  }, [categories, allPosts]);

  // Parse H2 headings for Table of Contents
  const headings = React.useMemo(() => {
    if (!article.content) return [];
    return article.content
      .split('\n')
      .filter((line) => line.trim().startsWith('## '))
      .map((line) => {
        const text = line.trim().replace('## ', '');
        const slug = text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        return { text, slug };
      });
  }, [article.content]);

  // Related articles from same category or published articles
  const relatedArticles = React.useMemo(() => {
    const others = allPosts.filter((p) => p.id !== article.id && (p.status === 'published' || !p.status));
    const sameCat = others.filter((p) => p.category === article.category);
    if (sameCat.length >= 3) return sameCat.slice(0, 4);
    // Fill remaining with other posts
    const diff = others.filter((p) => p.category !== article.category);
    return [...sameCat, ...diff].slice(0, 4);
  }, [allPosts, article]);

  // Approved comments for this post
  const activePostComments = comments.filter(
    (c) => c.postId === article.id && (c.status === 'approved' || !c.status)
  );

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentName.trim() || !commentText.trim()) return;

    const newComment: BlogComment = {
      id: `comm-${Date.now()}`,
      postId: article.id,
      postTitle: article.title,
      authorName: commentName.trim(),
      authorEmail: commentEmail.trim() || 'visitor@eximeratrade.com',
      content: commentText.trim(),
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status: 'approved',
      likes: 0,
    };

    onAddComment(newComment);
    setCommentText('');
    setCommentSuccess(true);
    setTimeout(() => setCommentSuccess(false), 5000);
  };

  const handleLikeClick = () => {
    if (!hasLiked) {
      onLike(article.id);
      setHasLiked(true);
    }
  };

  const handleShare = (platform: 'copy' | 'whatsapp' | 'linkedin' | 'twitter') => {
    const url = window.location.href;
    const title = article.title;

    if (platform === 'copy') {
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } else if (platform === 'whatsapp') {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(title + ' - ' + url)}`, '_blank');
    } else if (platform === 'linkedin') {
      window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, '_blank');
    } else if (platform === 'twitter') {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`, '_blank');
    }
  };

  const catBadgeColor = categoryColors[article.category] || 'text-blue-700 bg-blue-50 border-blue-200';

  return (
    <div 
      className="min-h-screen bg-slate-50 text-slate-900 antialiased pb-28 transition-all"
      style={{ paddingTop: `${mainHeaderHeight}px` }}
    >
      {/* Top Breadcrumbs Bar */}
      <div className="bg-white border-b border-slate-200/80">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500 truncate max-w-2xl">
            <button 
              onClick={onBack}
              className="hover:text-blue-600 font-bold flex items-center gap-1.5 cursor-pointer text-slate-700"
            >
              <ArrowLeft size={14} />
              <span>{t('Blog')}</span>
            </button>
            <ChevronRight size={12} className="text-slate-400" />
            <button
              onClick={() => onSelectCategory ? onSelectCategory(article.category) : onBack()}
              className="text-blue-600 font-semibold hover:underline cursor-pointer"
            >
              {article.category}
            </button>
            <ChevronRight size={12} className="text-slate-400" />
            <span className="text-slate-800 font-medium truncate">{article.title}</span>
          </nav>

          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400 font-mono">
            <span>{article.readTime}</span>
            <span>•</span>
            <span>{article.views || 0} Okunma</span>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* SABİT BAŞLIK VE BLOG NAVİGASYON BARI (STICKY CONTAINER)  */}
      {/* Ana sitenin navigasyon barının hemen altına sabitlenir    */}
      {/* ========================================================= */}
      <div 
        className="sticky z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs transition-all duration-200"
        style={{ top: `${mainHeaderHeight}px` }}
      >
        {/* Entegre Okuma İlerleme Çubuğu */}
        <div className="h-1 bg-slate-100 w-full overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-all duration-100 ease-out"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>

        {/* 1. BAŞLIK BÖLÜMÜ (HEADER SECTION) */}
        <header className={cn(
          "transition-all duration-200 border-b border-slate-100",
          isScrolled ? "py-2 sm:py-2.5 bg-slate-50/90" : "pt-6 pb-6 bg-white"
        )}>
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
            {!isScrolled ? (
              /* Sayfa Başındayken Geniş Başlık Görünümü */
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <span className={cn('px-2.5 py-0.5 rounded-lg text-xs font-bold border shadow-xs', catBadgeColor)}>
                    {article.category}
                  </span>
                  <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                    <Calendar size={13} className="text-slate-400" />
                    {article.publishedAt}
                  </span>
                  <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                    <Clock size={13} className="text-slate-400" />
                    {article.readTime}
                  </span>
                  <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                    <Eye size={13} className="text-slate-400" />
                    {article.views} Okunma
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 tracking-tight leading-tight">
                  {article.title}
                </h1>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 flex-wrap gap-3">
                  <div className="flex items-center gap-3">
                    {article.authorAvatar ? (
                      <img
                        src={article.authorAvatar}
                        alt={article.author}
                        className="w-10 h-10 rounded-full object-cover border-2 border-blue-500/30 shadow-xs"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-black flex items-center justify-center text-sm shadow-sm">
                        {article.author.charAt(0)}
                      </div>
                    )}
                    <div>
                      <div className="text-sm font-bold text-slate-900 leading-tight">{article.author}</div>
                      <div className="text-xs text-blue-600 font-medium">{article.authorRole || 'Dış Ticaret Uzmanı'}</div>
                    </div>
                  </div>

                  {article.excerpt && (
                    <p className="text-xs sm:text-sm text-slate-500 line-clamp-1 max-w-xl hidden lg:block">
                      {article.excerpt}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              /* Aşağı Kaydırıldıkça Sabit Kalan Kompakt Başlık Görünümü */
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className={cn('px-2.5 py-0.5 rounded-md text-[11px] font-bold border shadow-xs shrink-0', catBadgeColor)}>
                    {article.category}
                  </span>
                  <h1 className="text-sm sm:text-base md:text-lg font-black text-slate-900 tracking-tight truncate">
                    {article.title}
                  </h1>
                </div>

                <div className="flex items-center gap-2 shrink-0 text-xs">
                  <div className="hidden sm:flex items-center gap-1.5 font-medium text-slate-700">
                    {article.authorAvatar ? (
                      <img
                        src={article.authorAvatar}
                        alt={article.author}
                        className="w-5 h-5 rounded-full object-cover border border-slate-300"
                      />
                    ) : (
                      <div className="w-5 h-5 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px]">
                        {article.author.charAt(0)}
                      </div>
                    )}
                    <span className="font-bold text-xs">{article.author}</span>
                  </div>
                  <span className="hidden sm:inline text-slate-300">•</span>
                  <span className="text-[11px] font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                    {article.readTime}
                  </span>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* 2. BLOG NAVİGASYON BARI */}
        <nav aria-label="Blog gezintisi" className="bg-white/95 relative z-30">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-3">
            {/* Sol Kısım: Blog Anasayfa Butonu & Kategoriler Butonu & Hızlı Kategori Hapları */}
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap">
              {/* 1. Blog Anasayfa Butonu */}
              <button
                onClick={onBack}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-blue-700 transition cursor-pointer border border-slate-200 hover:border-blue-300 shadow-xs"
                title={t('Blog Ana Sayfasına Dön')}
              >
                <Home size={15} className="text-blue-600" />
                <span>{t('Blog Ana Sayfa')}</span>
              </button>

              {/* 2. Kategoriler Butonu (Dropdown ile Tüm Kategoriler) */}
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setCategoriesDropdownOpen(!categoriesDropdownOpen)}
                  className={cn(
                    "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer border shadow-xs",
                    categoriesDropdownOpen
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white hover:bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300"
                  )}
                >
                  <LayoutGrid size={15} className={categoriesDropdownOpen ? "text-white" : "text-blue-600"} />
                  <span>{t('Tüm Kategoriler')}</span>
                  <ChevronDown size={14} className={cn("transition-transform duration-200", categoriesDropdownOpen ? "rotate-180" : "")} />
                </button>

                {/* Kategoriler Açılır Menüsü */}
                {categoriesDropdownOpen && (
                  <div className="absolute left-0 top-full mt-2 w-72 bg-white rounded-2xl border border-slate-200 shadow-xl p-3 z-50">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 px-3 py-1.5 border-b border-slate-100 mb-1 flex items-center justify-between">
                      <span>{t('Konu Başlıkları')}</span>
                      <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold">
                        {categoriesList.length} Kategori
                      </span>
                    </div>

                    <div className="max-h-72 overflow-y-auto space-y-1 py-1">
                      <button
                        onClick={() => {
                          setCategoriesDropdownOpen(false);
                          if (onSelectCategory) onSelectCategory('all');
                          else onBack();
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-slate-800 hover:bg-blue-50 hover:text-blue-700 transition text-left cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-slate-400" />
                          {t('Tüm Makaleler')}
                        </span>
                        <span className="text-[10px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md font-mono">
                          {allPosts.length}
                        </span>
                      </button>

                      {categoriesList.map((cat) => (
                        <button
                          key={cat.name}
                          onClick={() => {
                            setCategoriesDropdownOpen(false);
                            if (onSelectCategory) onSelectCategory(cat.name);
                            else onBack();
                          }}
                          className={cn(
                            "w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition text-left cursor-pointer",
                            article.category === cat.name
                              ? "bg-blue-50 text-blue-700 font-extrabold"
                              : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                          )}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <span className="w-2 h-2 rounded-full bg-blue-600" />
                            <span className="truncate">{cat.name}</span>
                          </span>
                          <span className="text-[10px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md font-mono shrink-0 ml-2">
                            {cat.count}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Hızlı Kategori Butonları (Geniş ekranlarda yatay haplar) */}
              <div className="hidden lg:flex items-center gap-1.5 overflow-x-auto max-w-md xl:max-w-lg scrollbar-none py-0.5">
                {categoriesList.slice(0, 4).map((cat) => {
                  const isActive = article.category === cat.name;
                  return (
                    <button
                      key={cat.name}
                      onClick={() => {
                        if (onSelectCategory) onSelectCategory(cat.name);
                        else onBack();
                      }}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer border",
                        isActive
                          ? "bg-blue-50 text-blue-700 border-blue-200 font-bold"
                          : "bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 border-slate-200/70"
                      )}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sağ Kısım: Paylaş & Beğen Araçları */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => handleShare('copy')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer border border-slate-200/80"
                title="Bağlantıyı Kopyala"
              >
                {copiedLink ? <Check size={14} className="text-emerald-600" /> : <Share2 size={14} />}
                <span className="hidden sm:inline">{copiedLink ? t('Kopyalandı') : t('Paylaş')}</span>
              </button>

              <button
                onClick={handleLikeClick}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer",
                  hasLiked
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200/80"
                )}
                title="Makaleyi Beğen"
              >
                <ThumbsUp size={13} className={hasLiked ? "fill-white" : ""} />
                <span>{article.likes || 0}</span>
              </button>
            </div>
          </div>
        </nav>
      </div>

      {/* Main 2-Column Container: Article Content (8 cols) + Unified Right Sidebar (4 cols) */}
      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* ========================================================= */}
          {/* GENİŞLETİLMİŞ BLOG İÇERİK KISMI (lg:col-span-8)           */}
          {/* ========================================================= */}
          <article className="lg:col-span-8 bg-white p-6 sm:p-8 md:p-12 rounded-3xl border border-slate-200 shadow-sm space-y-8">
            
            {/* Featured Hero Image */}
            {article.featuredImage && (
              <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
                <img
                  src={article.featuredImage}
                  alt={article.title}
                  className="w-full max-h-[480px] object-cover"
                />
              </div>
            )}

            {/* Quick Key Takeaways / Hızlı Özet Box */}
            <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-700 uppercase tracking-wide">
                <Sparkles size={14} />
                <span>Öne Çıkan Notlar</span>
              </div>
              <p className="text-xs md:text-sm text-slate-700 leading-relaxed font-medium">
                {article.excerpt || 'Bu rehber; tedarikçi seçimi, lojistik maliyet optimizasyonu ve sözleşme güvencesi adımlarını uluslararası standartlar ışığında ele almaktadır.'}
              </p>
            </div>

            {/* Formatted Article Body */}
            <FormattedArticleContent content={article.content} />

            {/* Tags Cloud */}
            {article.tags && article.tags.length > 0 && (
              <div className="pt-6 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <TagIcon size={14} className="text-slate-400 mr-1" />
                {article.tags.map((tTag, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-200 transition cursor-default"
                  >
                    #{tTag}
                  </span>
                ))}
              </div>
            )}

            {/* Like & Reaction Box */}
            <div className="p-5 bg-blue-50/50 border border-blue-100 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Bu makaleyi faydalı buldunuz mu?</h4>
                <p className="text-xs text-slate-500">Görüşleriniz içerik kalitemizi artırmamıza yardımcı olur.</p>
              </div>
              <button
                onClick={handleLikeClick}
                className={cn(
                  'flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer shadow-xs',
                  hasLiked 
                    ? 'bg-blue-600 text-white shadow-blue-500/20' 
                    : 'bg-white hover:bg-blue-50 text-blue-600 border border-blue-200'
                )}
              >
                <ThumbsUp size={15} className={hasLiked ? 'fill-white' : ''} />
                <span>{hasLiked ? 'Teşekkürler!' : 'Beğendim'} ({article.likes || 0})</span>
              </button>
            </div>

            {/* Yorumlar & Tartışma Bölümü */}
            <section className="pt-8 border-t border-slate-200 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <MessageSquare size={18} className="text-blue-600" />
                  <span>Yorumlar & Görüşler ({activePostComments.length})</span>
                </h3>
              </div>

              {/* Yorum Gönderme Formu */}
              <form onSubmit={handleCommentSubmit} className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3.5">
                <span className="text-xs font-bold text-slate-800 block">Soru veya Düşüncenizi Paylaşın</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Adınız Soyadınız *"
                    value={commentName}
                    onChange={(e) => setCommentName(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                  />
                  <input
                    type="email"
                    placeholder="E-posta Adresiniz (Yayınlanmaz)"
                    value={commentEmail}
                    onChange={(e) => setCommentEmail(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <textarea
                  rows={3}
                  required
                  placeholder="Yorumunuzu buraya yazın..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  className="w-full p-3.5 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                />

                {commentSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2 font-medium">
                    <Check size={16} className="text-emerald-600" /> Yorumunuz başarıyla yayınlandı!
                  </div>
                )}

                <button
                  type="submit"
                  className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-sm shadow-blue-500/20"
                >
                  <Send size={14} /> Yorum Gönder
                </button>
              </form>

              {/* Yorum Listesi */}
              <div className="space-y-3">
                {activePostComments.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-2">
                    Bu makaleye henüz yorum yapılmamış. İlk değerlendirmeyi siz yapın!
                  </p>
                ) : (
                  activePostComments.map((comm) => (
                    <div key={comm.id} className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs">
                            {comm.authorName.charAt(0)}
                          </div>
                          <span className="font-bold text-xs text-slate-800">{comm.authorName}</span>
                        </div>
                        <span className="text-[11px] text-slate-400 font-mono">{comm.createdAt}</span>
                      </div>
                      <p className="text-xs text-slate-700 pl-9 leading-relaxed">{comm.content}</p>

                      {comm.reply && (
                        <div className="ml-9 mt-2 p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs space-y-1">
                          <div className="font-bold text-blue-800 text-[11px]">
                            EXIMERA Editör Yanıtı:
                          </div>
                          <p className="text-slate-700 text-[11px]">{comm.reply}</p>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </article>

          {/* ========================================================= */}
          {/* SAĞ SIDEBAR (lg:col-span-4) - TÜM YAN BİLEŞENLER           */}
          {/* ========================================================= */}
          <aside 
            className="lg:col-span-4 space-y-6 lg:sticky transition-all duration-200"
            style={{ top: `${mainHeaderHeight + (isScrolled ? 96 : 180)}px` }}
          >
            
            {/* 1. Yazar Bilgi Kartı */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <UserCheck size={14} className="text-emerald-600" />
                <span>Yazar Hakkında</span>
              </div>
              <div className="flex items-center gap-3">
                {article.authorAvatar ? (
                  <img
                    src={article.authorAvatar}
                    alt={article.author}
                    className="w-12 h-12 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-sm">
                    {article.author.charAt(0)}
                  </div>
                )}
                <div>
                  <h4 className="text-sm font-bold text-slate-900 leading-tight">{article.author}</h4>
                  <p className="text-xs text-blue-600 font-medium">{article.authorRole || 'Dış Ticaret Danışmanı'}</p>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Uluslararası tedarik zinciri, gümrük mevzuatı, fabrika kalite denetimleri ve Incoterms kuralları üzerine sektörel saha analizleri hazırlar.
              </p>
            </div>

            {/* 2. İçindekiler / Table of Contents */}
            {headings.length > 0 && (
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                  <Bookmark size={14} className="text-blue-600" />
                  <span>İçindekiler</span>
                </div>
                <ul className="space-y-2 text-xs">
                  {headings.map((h, i) => (
                    <li key={i}>
                      <a
                        href={`#${h.slug}`}
                        className="block py-1 text-slate-600 hover:text-blue-600 hover:translate-x-1 transition-all leading-snug line-clamp-2"
                      >
                        • {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 3. Sosyal Medyada Paylaş */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                Makaleyi Paylaş
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleShare('whatsapp')}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-xs font-bold transition cursor-pointer border border-emerald-200"
                >
                  <span>WhatsApp</span>
                </button>
                <button
                  onClick={() => handleShare('linkedin')}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold transition cursor-pointer border border-blue-200"
                >
                  <span>LinkedIn</span>
                </button>
                <button
                  onClick={() => handleShare('twitter')}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition cursor-pointer border border-slate-200"
                >
                  <span>X (Twitter)</span>
                </button>
                <button
                  onClick={() => handleShare('copy')}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition cursor-pointer border border-slate-200"
                >
                  <span>{copiedLink ? 'Kopyalandı' : 'Linki Kopyala'}</span>
                </button>
              </div>
            </div>

            {/* 4. KONUYLA ALAKALI YAZILARIN KARTLARI */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-600" />
                  Konuyla Alakalı Yazılar
                </h3>
                <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                  {relatedArticles.length} Yazı
                </span>
              </div>

              <div className="space-y-3.5">
                {relatedArticles.map((rel) => (
                  <div
                    key={rel.id}
                    onClick={() => {
                      onSelectArticle(rel);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="group flex gap-3 items-start p-2 rounded-xl hover:bg-slate-50 transition cursor-pointer border border-transparent hover:border-slate-200"
                  >
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                      {rel.featuredImage ? (
                        <img
                          src={rel.featuredImage}
                          alt={rel.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xl bg-blue-50">
                          {rel.emoji || '📰'}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-bold text-blue-600 block mb-0.5 truncate">
                        {rel.category}
                      </span>
                      <h4 className="text-xs font-bold text-slate-800 group-hover:text-blue-600 leading-snug line-clamp-2 transition-colors">
                        {rel.title}
                      </h4>
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        {rel.readTime} • {rel.author}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 5. REKLAM BÖLÜMÜ 1: EXIMERA B2B İHRACAT & TEDARİK DANIŞMANLIĞI */}
            <div className="relative overflow-hidden bg-gradient-to-br from-blue-900 via-slate-900 to-indigo-950 p-6 rounded-3xl text-white shadow-md">
              <div className="absolute -top-12 -right-12 w-32 h-32 bg-blue-500/20 rounded-full blur-2xl pointer-events-none" />
              
              <span className="inline-block px-2.5 py-0.5 bg-blue-500/30 text-blue-300 border border-blue-400/30 text-[10px] font-extrabold uppercase rounded-full mb-3">
                EXIMERA Çözümleri
              </span>

              <h4 className="text-base font-extrabold text-white leading-snug mb-2">
                Küresel Tedarik & İhracatta Sıfır Risk
              </h4>

              <p className="text-xs text-slate-300 leading-relaxed mb-4">
                120+ ülkede doğrulanmış üreticiler, gümrükleme, akredite gözetim ve anahtar teslim dış ticaret operasyonu.
              </p>

              <a
                href="#contact"
                className="inline-flex items-center justify-center w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-600/30 transition text-center"
              >
                Ücretsiz Keşif Görüşmesi Alın
              </a>
            </div>

            {/* 6. REKLAM BÖLÜMÜ 2: SPONSORLU AKREDİTE GÖZETİM & TEST ALANI */}
            <div className="bg-white p-5 rounded-2xl border-2 border-dashed border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <span className="flex items-center gap-1 text-slate-500">
                  <ShieldCheck size={14} className="text-emerald-600" />
                  Sponsorlu İlan
                </span>
                <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-500 font-mono">REKLAM</span>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-slate-900 leading-snug">
                  Akredite Gözetim & Laboratuvar Analizi
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Üretim öncesi, konteyner yükleme ve fabrika denetimlerinde ISO 17020 akrediteli küresel gözetim güvencesi.
                </p>
              </div>

              <a
                href="#contact"
                className="block text-center py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition"
              >
                Denetim Teklifi İsteyin →
              </a>
            </div>

            {/* 7. REKLAM BÖLÜMÜ 3: 2026 DIŞ TİCARET & INCOTERMS REHBERİ (E-KİTAP İNDİR) */}
            <div className="bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-transparent p-5 rounded-2xl border border-amber-200 shadow-xs space-y-3">
              <div className="flex items-center gap-1.5 text-amber-800 text-xs font-black uppercase">
                <Download size={14} className="text-amber-600" />
                <span>Ücretsiz Saha Rehberi (PDF)</span>
              </div>

              <h4 className="text-xs font-bold text-slate-900 leading-tight">
                2026 Incoterms & Dış Ticaret Sözleşmeleri Rehberi
              </h4>

              <p className="text-[11px] text-slate-600 leading-relaxed">
                Uluslararası ticarette en sık karşılaşılan 10 risk ve korunma yöntemleri 42 sayfalık kapsamlı raporda.
              </p>

              <button
                onClick={() => {
                  window.open('/Sistem_Teknoloji_ve_Mimari_Raporu.pdf', '_blank');
                }}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
              >
                <Download size={13} />
                <span>Rehberi İndir</span>
              </button>
            </div>

            {/* 8. Bülten Aboneliği Kutusu */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50/50 p-5 rounded-2xl border border-blue-100 shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-blue-700 font-bold text-xs">
                <Mail size={16} />
                <span>Haftalık Dış Ticaret Bülteni</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Her hafta küresel tedarik zinciri trendlerini ve mevzuat değişikliklerini e-postanıza gönderelim.
              </p>
              {newsletterSuccess ? (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-semibold flex items-center gap-1.5">
                  <Check size={14} /> Aboneliğiniz tamamlandı!
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (newsletterEmail) {
                      setNewsletterSuccess(true);
                      setTimeout(() => setNewsletterSuccess(false), 5000);
                    }
                  }}
                  className="space-y-2"
                >
                  <input
                    type="email"
                    required
                    placeholder="E-posta adresiniz"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs"
                  >
                    Ücretsiz Abone Ol
                  </button>
                </form>
              )}
            </div>

          </aside>

        </div>
      </main>
    </div>
  );
}

export default BlogArticleView;

