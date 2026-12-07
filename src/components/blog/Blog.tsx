import { databaseState, apiRequest, refreshDatabaseState } from '../../utils/databaseState';
/**
 * EXIMERA Blog & Content Hub — Modular Blog Component
 * Located in /src/components/blog/
 */

import React, { useState, useEffect } from 'react';
import { Sparkles, ArrowRight, Clock, Eye, Calendar } from 'lucide-react';
import { AnimatedSection } from '../ui/AnimatedSection';
import { SectionHeader } from '../ui/SectionHeader';
import { Button } from '../ui/Button';
import { useLanguage } from '../../utils/LanguageContext';
import { BlogPost, BlogCategory, BlogComment } from '../../wxm/types';
import { DEFAULT_BLOG_POSTS, DEFAULT_BLOG_CATEGORIES, DEFAULT_BLOG_COMMENTS } from '../../wxm/data/defaultBlog';
import { BlogCard } from './BlogCard';
import { BlogHeader } from './BlogHeader';
import { BlogArticleView } from './BlogArticleView';
import { categoryColors } from './categoryColors';
import { cn } from '../../utils/cn';

export function Blog() {
  const { t, language } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAll, setShowAll] = useState(false);

  // Active reading post (when set, renders the full-page BlogArticleView)
  const [activePost, setActivePost] = useState<BlogPost | null>(null);

  // Posts state from WXM CMS or fallback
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

  // Comments state
  const [comments, setComments] = useState<BlogComment[]>(() => {
    try {
      const saved = databaseState.getItem('wxm_blog_comments');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return DEFAULT_BLOG_COMMENTS;
  });

  // Categories state from WXM CMS or fallback
  const [categories, setCategories] = useState<BlogCategory[]>(() => {
    try {
      const saved = databaseState.getItem('wxm_blog_categories');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return DEFAULT_BLOG_CATEGORIES;
  });

  // Synchronize with WXM Admin Panel changes & PHP Backend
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
              featuredImage: item.featured_image || item.featuredImage || 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=1200',
              category: item.category_name || item.category || 'Quality Control',
              tags: Array.isArray(item.tags) ? item.tags : ['Global Trade'],
              author: item.author || 'Selim Arslan',
              authorRole: item.author_role || item.authorRole || 'Chief Quality Officer',
              authorAvatar: item.author_avatar || item.authorAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
              status: item.status || 'published',
              featured: Boolean(item.featured),
              views: Number(item.views) || 0,
              likes: Number(item.likes) || 0,
              readTime: item.read_time || item.readTime || '5 min',
              publishedAt: item.created_at ? item.created_at.substring(0, 10) : (item.publishedAt || '2026-01-15'),
              updatedAt: item.updated_at ? item.updated_at.substring(0, 10) : (item.updatedAt || '2026-01-15'),
              seoTitle: item.seo_title || item.seoTitle || item.title,
              seoDescription: item.seo_description || item.seoDescription || item.excerpt,
              seoKeywords: item.seo_keywords || item.seoKeywords || 'blog, dış ticaret, ihracat, kalite kontrol',
              emoji: item.emoji || '📝'
            }));
            setPosts(mappedPosts);
            try {

            } catch (e) {}
          }
        }
      } catch (e) {
        // Fallback to local state
      }
    };

    const fetchPHPCategories = async () => {
      try {
        const res = await fetch('/php/api.php?action=get_categories');
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data) && json.data.length > 0) {
            const mappedCats: BlogCategory[] = json.data.map((item: any) => ({
              id: String(item.id),
              name: item.name,
              slug: item.slug || item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
              description: item.description || '',
              color: item.color || 'bg-blue-500/10 text-blue-400 border-blue-500/20',
              icon: item.icon || '📁',
              postCount: Number(item.post_count) || 0
            }));
            setCategories(mappedCats);
          }
        }
      } catch (e) {
        // Fallback to local state
      }
    };

    fetchPHPPosts();
    fetchPHPCategories();

    const syncBlog = () => {
      try {
        const savedPosts = databaseState.getItem('wxm_blog_posts');
        if (savedPosts) {
          const parsed = JSON.parse(savedPosts);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setPosts(parsed);
          }
        }

        const savedCategories = databaseState.getItem('wxm_blog_categories');
        if (savedCategories) {
          const parsed = JSON.parse(savedCategories);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setCategories(parsed);
          }
        }

        const savedComments = databaseState.getItem('wxm_blog_comments');
        if (savedComments) {
          const parsed = JSON.parse(savedComments);
          if (Array.isArray(parsed)) setComments(parsed);
        }
      } catch (e) {}
    };

    syncBlog();

    window.addEventListener('wxm_data_updated', syncBlog);
    window.addEventListener('storage', syncBlog);
    return () => {
      window.removeEventListener('wxm_data_updated', syncBlog);
      window.removeEventListener('storage', syncBlog);
    };
  }, []);

  // Deep linking for blog post URLs (/blog/post-slug)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/blog/')) {
      const slug = decodeURIComponent(window.location.pathname.replace('/blog/', '')).trim();
      if (slug) {
        const found = posts.find((p) => p.slug === slug || p.id === slug);
        if (found) {
          setActivePost(found);
        }
      }
    }
  }, [posts]);

  const handleClosePost = () => {
    setActivePost(null);
    if (window.location.pathname.startsWith('/blog/')) {
      window.history.pushState(null, '', '/blog');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Open Post Reader (Seamless Page View) & Increase View Count
  const handleOpenPost = (post: BlogPost) => {
    setActivePost(post);

    if (post.slug) {
      window.history.pushState(null, '', `/blog/${post.slug}`);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Increment views
    const updated = posts.map((p) => {
      if (p.id === post.id) {
        return { ...p, views: (p.views || 0) + 1 };
      }
      return p;
    });
    setPosts(updated);
    void apiRequest(`/api/storage/blog/${encodeURIComponent(post.id)}/view`, {method:'POST',body:'{}'}).then(() => refreshDatabaseState()).catch(error => console.error(error));
    window.dispatchEvent(new Event('wxm_data_updated'));
  };

  // Like Article
  const handleLikePost = (postId: string) => {
    const updated = posts.map((p) => {
      if (p.id === postId) {
        return { ...p, likes: (p.likes || 0) + 1 };
      }
      return p;
    });
    setPosts(updated);
    if (activePost && activePost.id === postId) {
      setActivePost({ ...activePost, likes: (activePost.likes || 0) + 1 });
    }
    void apiRequest(`/api/storage/blog/${encodeURIComponent(postId)}/like`, {method:'POST',body:'{}'}).then(() => refreshDatabaseState()).catch(error => alert(error.message));
    window.dispatchEvent(new Event('wxm_data_updated'));
  };

  // Handle Add Comment
  const handleAddComment = async (newComment: BlogComment) => {
    try {
      await apiRequest(`/api/storage/blog/${encodeURIComponent(newComment.postId)}/comment`,{method:'POST',body:JSON.stringify(newComment)});
      alert(language === 'tr' ? 'Yorumunuz kaydedildi. Yönetici onayından sonra yayınlanacaktır.' : 'Your comment has been saved. It will be published after moderator approval.');
    } catch(error) {alert(error instanceof Error ? error.message : (language === 'tr' ? 'Yorum kaydedilemedi.' : 'The comment could not be saved.'));}
  };

  // Filter published posts
  const publishedPosts = posts.filter((p) => p.status === 'published' || !p.status);

  // Dynamic categories with real-time post counts, preserving all categories added in Blog Settings
  const categoriesWithCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    publishedPosts.forEach((p) => {
      const cat = p.category || 'General';
      counts[cat] = (counts[cat] || 0) + 1;
    });

    const seenNames = new Set<string>();
    const result: BlogCategory[] = categories.map((cat) => {
      seenNames.add(cat.name);
      return {
        ...cat,
        postCount: counts[cat.name] || 0
      };
    });

    // Also include any category from posts that wasn't explicitly added to settings
    Object.keys(counts).forEach((catName) => {
      if (!seenNames.has(catName)) {
        result.push({
          id: `cat-${catName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          name: catName,
          slug: catName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          description: '',
          color: categoryColors[catName] || 'bg-slate-100 text-slate-700 border-slate-200',
          icon: '📁',
          postCount: counts[catName] || 0
        });
      }
    });

    return result;
  }, [categories, publishedPosts]);

  // Categories list
  const categoriesList = ['all', ...categoriesWithCounts.map((c) => c.name)];

  // Filtered posts
  const filteredPosts = publishedPosts.filter((p) => {
    if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q) ||
        p.tags?.some((t) => t.toLowerCase().includes(q))
      );
    }
    return true;
  });

  // Spotlight / Featured post for top banner
  const featuredArticle = publishedPosts.find((p) => p.featured) || publishedPosts[0];
  const regularArticles = filteredPosts.filter((p) => p.id !== featuredArticle?.id || selectedCategory !== 'all' || searchQuery !== '');
  const displayedArticles = showAll ? regularArticles : regularArticles.slice(0, 8);

  // If an article is active, render the dedicated Light-Theme Blog Article View (NO IFRAME, NO MODAL)
  if (activePost) {
    return (
      <BlogArticleView
        article={activePost}
        allPosts={posts}
        categories={categoriesWithCounts}
        onBack={handleClosePost}
        onSelectArticle={handleOpenPost}
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          handleClosePost();
        }}
        onLike={handleLikePost}
        comments={comments}
        onAddComment={handleAddComment}
        t={t}
      />
    );
  }

  // Otherwise, render the Main Blog Listing in clean Light Theme
  return (
    <section id="blog" className="py-20 md:py-28 bg-slate-50 min-h-screen text-slate-900 relative">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
          <span className="inline-block px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-blue-100 text-blue-800 border border-blue-200">
            {t('EXIMERA Bilgi Merkezi')}
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 tracking-tight">
            {t('Dış Ticaret, Lojistik &')} <span className="text-blue-600">{t('Tedarik Rehberi')}</span>
          </h2>
          <p className="text-sm md:text-base text-slate-600 leading-relaxed font-normal">
            {t('Saha tecrübesine sahip uzman ekibimizden tedarikçi denetimi, Incoterms kuralları, kalite kontrol ve küresel lojistik analizleri.')}
          </p>
        </div>

        {/* Search & Category Filter Bar */}
        <BlogHeader
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          categories={categoriesWithCounts}
          categoriesList={categoriesList}
          totalPostsCount={publishedPosts.length}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          t={t}
        />

        {/* Featured Hero Article (Spotlight) - Shown when no specific search query */}
        {!searchQuery && selectedCategory === 'all' && featuredArticle && (
          <div
            onClick={() => handleOpenPost(featuredArticle)}
            className="mb-12 bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer group grid grid-cols-1 lg:grid-cols-12"
          >
            <div className="lg:col-span-7 h-64 sm:h-80 lg:h-auto relative overflow-hidden bg-slate-100">
              {featuredArticle.featuredImage ? (
                <img
                  src={featuredArticle.featuredImage}
                  alt={featuredArticle.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-7xl bg-blue-50">
                  {featuredArticle.emoji || '📰'}
                </div>
              )}
              <span className="absolute top-4 left-4 bg-amber-400 text-slate-950 font-black text-xs uppercase px-3 py-1 rounded-full shadow-md">
                ★ {t('Editörün Seçimi')}
              </span>
            </div>

            <div className="lg:col-span-5 p-6 sm:p-8 md:p-10 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <span className={cn('inline-block px-3 py-1 rounded-lg text-xs font-bold border', categoryColors[featuredArticle.category] || 'text-blue-700 bg-blue-50 border-blue-200')}>
                  {featuredArticle.category}
                </span>

                <h3 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 group-hover:text-blue-600 transition leading-snug">
                  {featuredArticle.title}
                </h3>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                  {featuredArticle.excerpt}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-2.5">
                  {featuredArticle.authorAvatar ? (
                    <img src={featuredArticle.authorAvatar} alt="" className="w-8 h-8 rounded-full object-cover border border-slate-200" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs">
                      {featuredArticle.author.charAt(0)}
                    </div>
                  )}
                  <div>
                    <div className="font-bold text-slate-800">{featuredArticle.author}</div>
                    <div className="text-[11px] text-slate-400">{featuredArticle.publishedAt}</div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 font-bold text-blue-600 group-hover:translate-x-1 transition-transform">
                  <span>{t('Yazıyı Oku')}</span>
                  <ArrowRight size={14} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Articles Grid */}
        {filteredPosts.length === 0 ? (
          <div className="text-center py-20 bg-white border border-slate-200 rounded-3xl p-8 shadow-xs">
            <Sparkles size={36} className="mx-auto text-slate-400 mb-3" />
            <h3 className="text-lg font-bold text-slate-800">{t('Makale bulunamadı')}</h3>
            <p className="text-slate-500 text-xs mt-1">{t('Arama teriminizi veya kategori filtrenizi değiştirmeyi deneyin.')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedArticles.map((article, idx) => (
              <AnimatedSection key={article.id || idx} delay={idx * 30}>
                <BlogCard
                  article={article}
                  onClick={() => handleOpenPost(article)}
                />
              </AnimatedSection>
            ))}
          </div>
        )}

        {/* Load More Button */}
        {regularArticles.length > 8 && (
          <AnimatedSection className="text-center mt-12" delay={150}>
            {!showAll ? (
              <Button variant="ghost" size="lg" onClick={() => setShowAll(true)}>
                {t('Tüm Makaleleri Göster')} ({regularArticles.length})
              </Button>
            ) : (
              <Button size="lg" showArrow href="#contact">
                {t('Haftalık Bültenimize Katılın')}
              </Button>
            )}
          </AnimatedSection>
        )}
      </div>
    </section>
  );
}

export default Blog;

