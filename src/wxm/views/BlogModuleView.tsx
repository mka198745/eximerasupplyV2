import { DatabaseModuleView } from './DatabaseModuleView';
import { databaseState, flushDatabaseState } from '../../utils/databaseState';
import React, { useState, useRef } from 'react';
import { BlogPost, BlogCategory, BlogTag, BlogComment, MediaItem } from '../types';
import { CLASSIC_THEME } from '../../data/wpTemplates';
import {
  FileText,
  Plus,
  Search,
  Filter,
  Edit3,
  Trash2,
  Eye,
  CheckCircle2,
  Clock,
  MessageSquare,
  Tag,
  FolderTree,
  Settings,
  Sparkles,
  Image as ImageIcon,
  Check,
  X,
  Link as LinkIcon,
  PlusCircle,
  AlertCircle,
  TrendingUp,
  Share2,
  Globe,
  CornerUpLeft,
  ThumbsUp,
  Send,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  BarChart2,
  List,
  Grid,
  Palette,
  Puzzle,
  Upload,
  Code,
  Power,
  Play,
  Layers,
  Zap,
  RefreshCw,
  FileCode,
  Sliders,
  ShieldCheck,
  Package,
  Wrench,
  CheckSquare,
  Terminal,
  FileCheck,
  FilePlus,
  Download,
  Laptop,
  Server,
  Activity,
  Database
} from 'lucide-react';
import { cn } from '../../utils/cn';

export interface WPTheme {
  id: string;
  name: string;
  version: string;
  author: string;
  description: string;
  thumbnail: string;
  active: boolean;
  tags: string[];
  templateType: 'classic' | 'block' | 'fse';
}

export interface WPPlugin {
  id: string;
  name: string;
  version: string;
  author: string;
  description: string;
  active: boolean;
  category: string;
  icon: string;
  hasSettings?: boolean;
}

const DEFAULT_WP_THEMES: WPTheme[] = [
  {
    id: 'wp-companion-starter',
    name: 'EXIMERA WP Companion Starter',
    version: '1.0.0',
    author: 'Eximera AI Core',
    description: 'WordPress tema standartlarına %100 uyumlu, yüksek performanslı, SEO odaklı ve responsive başlangıç teması.',
    thumbnail: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=600',
    active: true,
    tags: ['Gutenberg', 'Responsive', 'Custom Colors', 'SEO Optimized'],
    templateType: 'classic'
  },
  {
    id: 'astra-pro',
    name: 'Astra Pro Multi-Purpose',
    version: '4.6.0',
    author: 'Brainstorm Force',
    description: 'Hızlı, özelleştirilebilir ve hafif WordPress teması. Dış ticaret portalı ve kurumsal bloglar için uygundur.',
    thumbnail: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&q=80&w=600',
    active: false,
    tags: ['Fast', 'E-commerce Ready', 'Page Builders'],
    templateType: 'block'
  },
  {
    id: 'neve-theme',
    name: 'Neve Premium Trade Edition',
    version: '3.8.1',
    author: 'ThemeIsle',
    description: 'AMP uyumlu, ultra hızlı yüklenen modern WordPress kurumsal teması.',
    thumbnail: 'https://images.unsplash.com/photo-1522542550221-31fd19575a2d?auto=format&fit=crop&q=80&w=600',
    active: false,
    tags: ['AMP', 'Mobile First', 'Gutenberg'],
    templateType: 'fse'
  },
  {
    id: 'oceanwp',
    name: 'OceanWP Global Logistics',
    version: '3.5.2',
    author: 'OceanWP Team',
    description: 'Gelişmiş navigasyon, üst bilgi düzenleyicisi ve dil desteğine sahip çok yönlü WordPress teması.',
    thumbnail: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&q=80&w=600',
    active: false,
    tags: ['Multilingual', 'Clean Code', 'WooCommerce'],
    templateType: 'classic'
  }
];

const DEFAULT_WP_PLUGINS: WPPlugin[] = [
  {
    id: 'yoast-seo-pro',
    name: 'Yoast SEO Premium',
    version: '21.5',
    author: 'Team Yoast',
    description: 'Arama motoru optimizasyonu, otomatik sitemap üretimi ve sosyal medya meta etiket yönetimi.',
    active: true,
    category: 'SEO & İndeksleme',
    icon: '🔍',
    hasSettings: true
  },
  {
    id: 'elementor-builder',
    name: 'Elementor Website Builder',
    version: '3.18.2',
    author: 'Elementor.com',
    description: 'Sürükle-bırak yöntemiyle görsel sayfa ve blok tasarım eklentisi.',
    active: true,
    category: 'Sayfa Düzenleyici',
    icon: '🎨',
    hasSettings: true
  },
  {
    id: 'wp-rocket-cache',
    name: 'WP Rocket Speed Engine',
    version: '3.15.4',
    author: 'WP Media',
    description: 'Önbellekleme, CSS/JS sıkıştırma, Görsel Lazy Load ve CDN entegrasyonu.',
    active: true,
    category: 'Performans & Hız',
    icon: '⚡',
    hasSettings: true
  },
  {
    id: 'contact-form-7-pro',
    name: 'Contact Form 7 Pro',
    version: '5.8.5',
    author: 'Takayuki Miyoshi',
    description: 'Esnek iletişim formları, reCAPTCHA v3 spam koruması ve SMTP e-posta bildirimi.',
    active: true,
    category: 'Formlar',
    icon: '✉️',
    hasSettings: true
  },
  {
    id: 'akismet-anti-spam',
    name: 'Akismet Anti-Spam Protection',
    version: '5.3.1',
    author: 'Automattic',
    description: 'Blog yorumlarındaki spam ve otomatik bot gönderimlerini otomatik engeller.',
    active: true,
    category: 'Güvenlik',
    icon: '🛡️',
    hasSettings: true
  },
  {
    id: 'eximera-trade-bridge',
    name: 'Eximera Global Trade Bridge',
    version: '1.2.0',
    author: 'Eximera Development',
    description: 'Gümrük tarife kodları (GTİP), döviz kuru senkronizasyonu ve lojistik hesaplayıcı eklentisi.',
    active: true,
    category: 'Entegrasyon',
    icon: '🌐',
    hasSettings: true
  }
];

export type BlogTabType = 'posts' | 'editor' | 'categories' | 'tags' | 'appearance' | 'plugins' | 'settings' | 'database';

interface BlogModuleViewProps {
  posts: BlogPost[];
  setPosts: React.Dispatch<React.SetStateAction<BlogPost[]>>;
  categories: BlogCategory[];
  setCategories: React.Dispatch<React.SetStateAction<BlogCategory[]>>;
  tags: BlogTag[];
  setTags: React.Dispatch<React.SetStateAction<BlogTag[]>>;
  comments: BlogComment[];
  setComments: React.Dispatch<React.SetStateAction<BlogComment[]>>;
  media: MediaItem[];
  onAddAuditLog: (action: string, module: string, status?: 'success' | 'warning' | 'error') => void;
  activeTab?: BlogTabType;
  setActiveTab?: (tab: BlogTabType) => void;
  blogEnabled?: boolean;
  setBlogEnabled?: (enabled: boolean) => void;
}

export function BlogModuleView({
  posts,
  setPosts,
  categories,
  setCategories,
  tags,
  setTags,
  comments,
  setComments,
  media,
  onAddAuditLog,
  activeTab: controlledActiveTab,
  setActiveTab: controlledSetActiveTab,
  blogEnabled: controlledBlogEnabled,
  setBlogEnabled: controlledSetBlogEnabled
}: BlogModuleViewProps) {
  const [internalActiveTab, setInternalActiveTab] = useState<BlogTabType>('posts');
  const activeTab = controlledActiveTab !== undefined ? controlledActiveTab : internalActiveTab;
  const setActiveTab = controlledSetActiveTab || setInternalActiveTab;

  // Blog Enabled / Disabled (Active / Passive) mode state
  const [internalBlogEnabled, setInternalBlogEnabled] = useState<boolean>(() => {
    try {
      const saved = databaseState.getItem('wxm_blog_enabled');
      return saved !== null ? saved === 'true' : true;
    } catch (e) {
      return true;
    }
  });

  const blogEnabled = controlledBlogEnabled !== undefined ? controlledBlogEnabled : internalBlogEnabled;
  const setBlogEnabled = controlledSetBlogEnabled || setInternalBlogEnabled;
  
  // WordPress Themes State
  const [themes, setThemes] = useState<WPTheme[]>(() => {
    try {
      const saved = databaseState.getItem('wxm_wp_themes');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return DEFAULT_WP_THEMES;
  });

  const [themeFiles, setThemeFiles] = useState<Record<string, string>>(() => {
    try {
      const saved = databaseState.getItem('wxm_wp_theme_files');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return CLASSIC_THEME;
  });

  const [appearanceSubTab, setAppearanceSubTab] = useState<'themes' | 'customizer' | 'editor'>('themes');
  const [selectedThemeFile, setSelectedThemeFile] = useState<string>('style.css');
  const [fileCodeContent, setFileCodeContent] = useState<string>(CLASSIC_THEME['style.css'] || '');
  const [uploadThemeModalOpen, setUploadThemeModalOpen] = useState(false);
  const [newThemeZipName, setNewThemeZipName] = useState('');

  // Theme Customizer State
  const [customizerState, setCustomizerState] = useState({
    siteTitle: 'EXIMERA TRADE Portal',
    tagline: 'Global Dış Ticaret & Tedarik Zinciri Yönetimi',
    primaryColor: '#2563eb',
    headerType: 'sticky',
    customCss: '/* WordPress Özel CSS */\n.wp-starter-post { transition: all 0.2s ease; }\n.wp-starter-post:hover { transform: translateY(-2px); }'
  });

  // WordPress Plugins State
  const [plugins, setPlugins] = useState<WPPlugin[]>(() => {
    try {
      const saved = databaseState.getItem('wxm_wp_plugins');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return DEFAULT_WP_PLUGINS;
  });

  // PHP Hosting Tab State
  const [pluginSearch, setPluginSearch] = useState('');
  const [pluginCategoryFilter, setPluginCategoryFilter] = useState('all');
  const [uploadPluginModalOpen, setUploadPluginModalOpen] = useState(false);
  const [newPluginZipName, setNewPluginZipName] = useState('');
  const [activePluginSettings, setActivePluginSettings] = useState<WPPlugin | null>(null);

  // Theme Handlers
  const handleActivateTheme = (themeId: string) => {
    const updated = themes.map((t) => ({
      ...t,
      active: t.id === themeId
    }));
    setThemes(updated);
    databaseState.setItem('wxm_wp_themes', JSON.stringify(updated));
    const activeOne = updated.find((t) => t.id === themeId);
    onAddAuditLog(`WordPress teması etkinleştirildi: ${activeOne?.name}`, 'WordPress CMS', 'success');
    showToast(`"${activeOne?.name}" teması etkinleştirildi.`);
  };

  const handleUploadThemeZip = () => {
    if (!newThemeZipName.trim()) {
      alert('Lütfen bir tema .zip dosya adı veya başlığı giriniz.');
      return;
    }
    const cleanName = newThemeZipName.replace(/\.zip$/i, '').trim();
    const newTheme: WPTheme = {
      id: `theme-${Date.now()}`,
      name: `${cleanName} WordPress Theme`,
      version: '1.0.0',
      author: 'Yüklenen Özel Tema',
      description: 'Dışarıdan yüklenen WordPress ZIP arşivinden çıkarılan tema şablonu.',
      thumbnail: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&q=80&w=600',
      active: false,
      tags: ['Uploaded ZIP', 'Custom Theme', 'PHP Templates'],
      templateType: 'classic'
    };
    const updated = [newTheme, ...themes];
    setThemes(updated);
    databaseState.setItem('wxm_wp_themes', JSON.stringify(updated));
    setNewThemeZipName('');
    setUploadThemeModalOpen(false);
    onAddAuditLog(`Yeni WordPress teması yüklendi: ${newTheme.name}`, 'WordPress CMS', 'success');
    showToast(`"${newTheme.name}" WordPress teması başarıyla yüklendi!`);
  };

  const handleSelectThemeFile = (fileName: string) => {
    setSelectedThemeFile(fileName);
    setFileCodeContent(themeFiles[fileName] || '');
  };

  const handleSaveThemeFileCode = () => {
    const updatedFiles = {
      ...themeFiles,
      [selectedThemeFile]: fileCodeContent
    };
    setThemeFiles(updatedFiles);
    databaseState.setItem('wxm_wp_theme_files', JSON.stringify(updatedFiles));
    onAddAuditLog(`WordPress şablon dosyası güncellendi: ${selectedThemeFile}`, 'WordPress Editor', 'success');
    showToast(`"${selectedThemeFile}" şablon dosyası başarıyla kaydedildi!`);
  };

  const handleResetThemeFileCode = () => {
    if (confirm(`"${selectedThemeFile}" dosyasını orijinal WordPress başlangıç kodlarına sıfırlamak istiyor musunuz?`)) {
      const defaultCode = (CLASSIC_THEME as Record<string, string>)[selectedThemeFile] || '';
      setFileCodeContent(defaultCode);
      const updatedFiles = {
        ...themeFiles,
        [selectedThemeFile]: defaultCode
      };
      setThemeFiles(updatedFiles);
      databaseState.setItem('wxm_wp_theme_files', JSON.stringify(updatedFiles));
      showToast(`"${selectedThemeFile}" varsayılan kodlarına sıfırlandı.`);
    }
  };

  // Plugin Handlers
  const handleTogglePluginActive = (pluginId: string) => {
    const updated = plugins.map((p) => {
      if (p.id === pluginId) {
        return { ...p, active: !p.active };
      }
      return p;
    });
    setPlugins(updated);
    databaseState.setItem('wxm_wp_plugins', JSON.stringify(updated));
    const target = updated.find((p) => p.id === pluginId);
    const statusMsg = target?.active ? 'etkinleştirildi' : 'devre dışı bırakıldı';
    onAddAuditLog(`WordPress eklentisi ${statusMsg}: ${target?.name}`, 'WordPress Plugins', 'warning');
    showToast(`"${target?.name}" eklentisi ${statusMsg}.`);
  };

  const handleDeletePlugin = (pluginId: string) => {
    const target = plugins.find((p) => p.id === pluginId);
    if (confirm(`"${target?.name}" eklentisini kaldırmak ve silmek istediğinize emin misiniz?`)) {
      const updated = plugins.filter((p) => p.id !== pluginId);
      setPlugins(updated);
      databaseState.setItem('wxm_wp_plugins', JSON.stringify(updated));
      showToast(`"${target?.name}" eklentisi kaldırıldı.`);
      onAddAuditLog(`WordPress eklentisi silindi: ${target?.name}`, 'WordPress Plugins', 'error');
    }
  };

  const handleUploadPluginZip = () => {
    if (!newPluginZipName.trim()) {
      alert('Lütfen bir eklenti .zip dosya adı veya eklenti adı giriniz.');
      return;
    }
    const cleanName = newPluginZipName.replace(/\.zip$/i, '').trim();
    const newPlugin: WPPlugin = {
      id: `plugin-${Date.now()}`,
      name: `${cleanName}`,
      version: '1.0.0',
      author: 'Yüklenen Eklenti',
      description: 'Dışarıdan yüklenen .zip paketinden yüklenen WordPress eklentisi.',
      active: true,
      category: 'Özel Yükleme',
      icon: '📦',
      hasSettings: true
    };
    const updated = [newPlugin, ...plugins];
    setPlugins(updated);
    databaseState.setItem('wxm_wp_plugins', JSON.stringify(updated));
    setNewPluginZipName('');
    setUploadPluginModalOpen(false);
    onAddAuditLog(`Yeni WordPress eklentisi yüklendi: ${newPlugin.name}`, 'WordPress Plugins', 'success');
    showToast(`"${newPlugin.name}" WordPress eklentisi yüklendi ve etkinleştirildi!`);
  };
  
  // Post List Filters
  const [postStatusFilter, setPostStatusFilter] = useState<'all' | 'published' | 'draft' | 'trash'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPostIds, setSelectedPostIds] = useState<string[]>([]);

  // Editing state
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);

  // Form states for Editor
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Quality Control');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [featuredImage, setFeaturedImage] = useState('');
  const [status, setStatus] = useState<'published' | 'draft' | 'trash' | 'scheduled'>('published');
  const [featured, setFeatured] = useState(false);
  const [author, setAuthor] = useState('Selim Arslan');
  const [authorRole, setAuthorRole] = useState('Chief Quality Officer');
  const [readTime, setReadTime] = useState('5 min');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [seoKeywords, setSeoKeywords] = useState('');
  const [emoji, setEmoji] = useState('📝');

  // Category Form, Edit & Search States
  const [editingCategory, setEditingCategory] = useState<BlogCategory | null>(null);
  const [categorySearch, setCategorySearch] = useState('');
  const [categoryToDelete, setCategoryToDelete] = useState<BlogCategory | null>(null);
  const [editingModalCategory, setEditingModalCategory] = useState<BlogCategory | null>(null);
  const [modalCatName, setModalCatName] = useState('');
  const [modalCatSlug, setModalCatSlug] = useState('');
  const [modalCatDesc, setModalCatDesc] = useState('');
  const [modalCatColor, setModalCatColor] = useState('bg-blue-500/10 text-blue-400 border-blue-500/20');
  const [modalCatIcon, setModalCatIcon] = useState('📁');
  const categoryFormRef = useRef<HTMLDivElement>(null);
  const [newCatName, setNewCatName] = useState('');
  const [newCatSlug, setNewCatSlug] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatColor, setNewCatColor] = useState('bg-blue-500/10 text-blue-400 border-blue-500/20');
  const [newCatIcon, setNewCatIcon] = useState('📁');

  // Tag Form
  const [newTagName, setNewTagName] = useState('');
  const [newTagSlug, setNewTagSlug] = useState('');
  const [newTagDesc, setNewTagDesc] = useState('');

  // Comment reply state
  const [replyingCommentId, setReplyingCommentId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  // Media selector modal
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [mediaPickerTarget, setMediaPickerTarget] = useState<'content' | 'featured'>('content');
  const [mediaPickerTab, setMediaPickerTab] = useState<'library' | 'url'>('library');
  const [customImageUrl, setCustomImageUrl] = useState('');

  const handleApplyImage = (url: string) => {
    if (!url.trim()) return;
    if (mediaPickerTarget === 'content') {
      setContent((prev) => prev + `\n![Görsel](${url.trim()})\n`);
      showToast('Görsel makale içeriğine eklendi.');
    } else {
      setFeaturedImage(url.trim());
      showToast('Öne çıkan görsel güncellendi.');
    }
    setShowMediaPicker(false);
    setCustomImageUrl('');
  };

  // Success Notification banner
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Toggle Blog Active / Passive Mode
  const handleToggleBlogEnabled = (newStatus: boolean) => {
    setBlogEnabled(newStatus);
    try {
      databaseState.setItem('wxm_blog_enabled', JSON.stringify(newStatus));
      window.dispatchEvent(new Event('wxm_data_updated'));
      window.dispatchEvent(new Event('storage'));
    } catch (e) {}

    onAddAuditLog(
      newStatus
        ? 'Blog sistemi AKTİF moduna alındı (Anasayfada yayında)'
        : 'Blog sistemi PASİF moduna alındı (Anasayfada gizlendi)',
      'Blog CMS',
      newStatus ? 'success' : 'warning'
    );

    showToast(
      newStatus
        ? 'Blog sistemi AKTİF edildi! Anasayfa altında yayına alındı.'
        : 'Blog sistemi PASİF edildi! Anasayfa altından gizlendi.'
    );
  };

  // Switch to Editor for creating new post
  const handleOpenNewEditor = () => {
    setEditingPost(null);
    setTitle('');
    setSlug('');
    setExcerpt('');
    setContent('');
    setCategory(categories[0]?.name || 'Quality Control');
    setSelectedTags([]);
    setFeaturedImage(media[0]?.url || 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=1200');
    setStatus('published');
    setFeatured(false);
    setAuthor('Selim Arslan');
    setAuthorRole('Chief Quality Officer');
    setReadTime('6 min');
    setSeoTitle('');
    setSeoDescription('');
    setSeoKeywords('');
    setEmoji('📝');
    setActiveTab('editor');
  };

  // Switch to Editor for editing an existing post
  const handleEditPost = (post: BlogPost) => {
    setEditingPost(post);
    setTitle(post.title);
    setSlug(post.slug);
    setExcerpt(post.excerpt);
    setContent(post.content);
    setCategory(post.category);
    setSelectedTags(post.tags || []);
    setFeaturedImage(post.featuredImage);
    setStatus(post.status);
    setFeatured(post.featured);
    setAuthor(post.author);
    setAuthorRole(post.authorRole);
    setReadTime(post.readTime);
    setSeoTitle(post.seoTitle || post.title);
    setSeoDescription(post.seoDescription || post.excerpt);
    setSeoKeywords(post.seoKeywords || '');
    setEmoji(post.emoji || '📝');
    setActiveTab('editor');
  };

  // Helper for Turkish slugification
  const slugify = (text: string) => {
    if (!text) return '';
    return text
      .toString()
      .trim()
      .replace(/Ğ/g, 'g')
      .replace(/ğ/g, 'g')
      .replace(/Ü/g, 'u')
      .replace(/ü/g, 'u')
      .replace(/Ş/g, 's')
      .replace(/ş/g, 's')
      .replace(/İ/g, 'i')
      .replace(/I/g, 'i')
      .replace(/ı/g, 'i')
      .replace(/Ö/g, 'o')
      .replace(/ö/g, 'o')
      .replace(/Ç/g, 'c')
      .replace(/ç/g, 'c')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  };

  // Auto generate slug from title
  const handleTitleChange = (newTitle: string) => {
    setTitle(newTitle);
    if (!editingPost) {
      setSlug(slugify(newTitle));
    }
  };

  // Toggle tag selection in editor
  const handleToggleTag = (tagName: string) => {
    if (selectedTags.includes(tagName)) {
      setSelectedTags(selectedTags.filter((t) => t !== tagName));
    } else {
      setSelectedTags([...selectedTags, tagName]);
    }
  };

  // Add tag via input in editor
  const handleAddTagInEditor = () => {
    if (!tagInput.trim()) return;
    const tagClean = tagInput.trim();
    if (!selectedTags.includes(tagClean)) {
      setSelectedTags([...selectedTags, tagClean]);
    }
    // Also add to global tags if missing
    if (!tags.some((t) => t.name.toLowerCase() === tagClean.toLowerCase())) {
      const newTag: BlogTag = {
        id: `tag-${Date.now()}`,
        name: tagClean,
        slug: slugify(tagClean),
        postCount: 1
      };
      const nextTags = [...tags, newTag];
      setTags(nextTags);
      databaseState.setItem('wxm_blog_tags', JSON.stringify(nextTags));
    }
    setTagInput('');
  };

  // Save or Publish Post
  const handleSavePost = (publishStatus: 'published' | 'draft' = 'published') => {
    if (!title.trim()) {
      alert('Lütfen yazı başlığını girin.');
      return;
    }

    const finalSlug = slug.trim() ? slugify(slug) : slugify(title);
    let updatedList: BlogPost[] = [];

    if (editingPost) {
      // Update
      const updatedPost: BlogPost = {
        ...editingPost,
        title,
        slug: finalSlug,
        excerpt: excerpt || title,
        content: content || title,
        category,
        tags: selectedTags,
        featuredImage: featuredImage || 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=1200',
        status: publishStatus,
        featured,
        author: author || 'Admin',
        authorRole: authorRole || 'Editör',
        readTime: readTime || '5 min',
        updatedAt: new Date().toISOString().split('T')[0],
        seoTitle: seoTitle || title,
        seoDescription: seoDescription || excerpt,
        seoKeywords,
        emoji: emoji || '📝'
      };

      updatedList = posts.map((p) => (p.id === editingPost.id ? updatedPost : p));
      setPosts(updatedList);
      databaseState.setItem('wxm_blog_posts', JSON.stringify(updatedList));

      // Asynchronously sync to backend
      void flushDatabaseState().catch(error => showToast('SQLite kayıt hatası: ' + error.message));

      onAddAuditLog(`Blog yazısı güncellendi: "${title}"`, 'Blog Module');
      showToast('Yazı başarıyla güncellendi ve site ile senkronize edildi!');
    } else {
      // Create
      const newPost: BlogPost = {
        id: `post-${Date.now()}`,
        title,
        slug: finalSlug,
        excerpt: excerpt || title,
        content: content || title,
        category,
        tags: selectedTags,
        featuredImage: featuredImage || 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=1200',
        status: publishStatus,
        featured,
        author: author || 'Admin',
        authorRole: authorRole || 'Editör',
        views: 0,
        likes: 0,
        readTime: readTime || '5 min',
        publishedAt: new Date().toISOString().split('T')[0],
        updatedAt: new Date().toISOString().split('T')[0],
        seoTitle: seoTitle || title,
        seoDescription: seoDescription || excerpt,
        seoKeywords,
        emoji: emoji || '📝'
      };
      updatedList = [newPost, ...posts];
      setPosts(updatedList);
      databaseState.setItem('wxm_blog_posts', JSON.stringify(updatedList));

      // Asynchronously sync to backend
      void flushDatabaseState().catch(error => showToast('SQLite kayıt hatası: ' + error.message));

      onAddAuditLog(`Yeni blog yazısı yayınlandı: "${title}"`, 'Blog Module');
      showToast('Yeni blog yazısı başarıyla oluşturuldu ve siteye eklendi!');
    }

    // Trigger global storage update
    window.dispatchEvent(new Event('wxm_data_updated'));
    setActiveTab('posts');
  };

  // Delete Post (Move to Trash / Remove)
  const handleDeletePost = (id: string, permanent = false) => {
    let updatedList: BlogPost[] = [];
    if (permanent) {
      if (confirm('Bu yazıyı kalıcı olarak silmek istediğinizden emin misiniz?')) {
        updatedList = posts.filter((p) => p.id !== id);
        setPosts(updatedList);
        databaseState.setItem('wxm_blog_posts', JSON.stringify(updatedList));
        void flushDatabaseState().catch(error => showToast('SQLite kayıt hatası: ' + error.message));
        onAddAuditLog(`Blog yazısı kalıcı olarak silindi`, 'Blog Module', 'warning');
        showToast('Yazı kalıcı olarak silindi ve siteden kaldırıldı.');
      } else {
        return;
      }
    } else {
      updatedList = posts.map((p) => {
        if (p.id === id) return { ...p, status: 'trash' as const };
        return p;
      });
      setPosts(updatedList);
      databaseState.setItem('wxm_blog_posts', JSON.stringify(updatedList));
      void flushDatabaseState().catch(error => showToast('SQLite kayıt hatası: ' + error.message));
      showToast('Yazı çöpe taşındı.');
    }
    window.dispatchEvent(new Event('wxm_data_updated'));
  };

  // Bulk actions
  const handleBulkAction = (action: 'publish' | 'draft' | 'trash' | 'delete') => {
    if (selectedPostIds.length === 0) return;

    let updatedList: BlogPost[] = [];
    if (action === 'delete') {
      if (confirm(`${selectedPostIds.length} adet yazıyı silmek istediğinize emin misiniz?`)) {
        updatedList = posts.filter((p) => !selectedPostIds.includes(p.id));
        setPosts(updatedList);
        databaseState.setItem('wxm_blog_posts', JSON.stringify(updatedList));
        void flushDatabaseState().catch(error => showToast('SQLite kayıt hatası: ' + error.message));
        showToast(`${selectedPostIds.length} yazı silindi.`);
      } else {
        return;
      }
    } else {
      const targetStatus = action === 'publish' ? 'published' : action;
      updatedList = posts.map((p) => {
        if (selectedPostIds.includes(p.id)) {
          return { ...p, status: targetStatus as any };
        }
        return p;
      });
      setPosts(updatedList);
      databaseState.setItem('wxm_blog_posts', JSON.stringify(updatedList));
      void flushDatabaseState().catch(error => showToast('SQLite kayıt hatası: ' + error.message));
      showToast(`${selectedPostIds.length} yazının durumu güncellendi.`);
    }
    setSelectedPostIds([]);
    window.dispatchEvent(new Event('wxm_data_updated'));
  };

  // Category Actions: Add, Edit, Delete
  const handleStartEditCategory = (cat: BlogCategory) => {
    setEditingCategory(cat);
    setNewCatName(cat.name);
    setNewCatSlug(cat.slug || slugify(cat.name));
    setNewCatDesc(cat.description || '');
    setNewCatColor(cat.color || 'bg-blue-500/10 text-blue-400 border-blue-500/20');
    setNewCatIcon(cat.icon || '📁');
    showToast(`"${cat.name}" düzenleme formu yüklendi.`);
    categoryFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleOpenEditModal = (cat: BlogCategory) => {
    setEditingModalCategory(cat);
    setModalCatName(cat.name);
    setModalCatSlug(cat.slug || slugify(cat.name));
    setModalCatDesc(cat.description || '');
    setModalCatColor(cat.color || 'bg-blue-500/10 text-blue-400 border-blue-500/20');
    setModalCatIcon(cat.icon || '📁');
    // Also sync the left form for full consistency
    setEditingCategory(cat);
    setNewCatName(cat.name);
    setNewCatSlug(cat.slug || slugify(cat.name));
    setNewCatDesc(cat.description || '');
    setNewCatColor(cat.color || 'bg-blue-500/10 text-blue-400 border-blue-500/20');
    setNewCatIcon(cat.icon || '📁');
  };

  const handleSaveModalCategory = () => {
    if (!editingModalCategory) return;
    if (!modalCatName.trim()) {
      showToast('Lütfen kategori adını giriniz.');
      return;
    }
    const catSlug = modalCatSlug.trim() ? slugify(modalCatSlug) : slugify(modalCatName);
    const updatedCat: BlogCategory = {
      ...editingModalCategory,
      name: modalCatName.trim(),
      slug: catSlug,
      description: modalCatDesc.trim(),
      color: modalCatColor,
      icon: modalCatIcon.trim() || '📁'
    };

    const updatedList = categories.map((c) => (c.id === editingModalCategory.id ? updatedCat : c));
    setCategories(updatedList);
    databaseState.setItem('wxm_blog_categories', JSON.stringify(updatedList));

    if (editingModalCategory.name !== updatedCat.name) {
      const updatedPosts = posts.map((p) =>
        p.category === editingModalCategory.name ? { ...p, category: updatedCat.name } : p
      );
      setPosts(updatedPosts);
      databaseState.setItem('wxm_blog_posts', JSON.stringify(updatedPosts));
      void flushDatabaseState().catch(error => showToast('SQLite kayıt hatası: ' + error.message));
    } else {
      void flushDatabaseState().catch(error => showToast('SQLite kayıt hatası: ' + error.message));
    }

    if (editingCategory?.id === editingModalCategory.id) {
      handleCancelEditCategory();
    }
    setEditingModalCategory(null);
    onAddAuditLog(`Kategori güncellendi: ${updatedCat.name}`, 'Blog Module');
    showToast(`"${updatedCat.name}" kategorisi başarıyla güncellendi.`);
    window.dispatchEvent(new Event('wxm_data_updated'));
  };

  const handleCancelEditCategory = () => {
    setEditingCategory(null);
    setNewCatName('');
    setNewCatSlug('');
    setNewCatDesc('');
    setNewCatColor('bg-blue-500/10 text-blue-400 border-blue-500/20');
    setNewCatIcon('📁');
  };

  const handleSaveCategory = () => {
    if (!newCatName.trim()) {
      showToast('Lütfen kategori adını giriniz.');
      return;
    }
    const catSlug = newCatSlug.trim() ? slugify(newCatSlug) : slugify(newCatName);

    if (editingCategory) {
      // Update existing category
      const updatedCat: BlogCategory = {
        ...editingCategory,
        name: newCatName.trim(),
        slug: catSlug,
        description: newCatDesc.trim(),
        color: newCatColor,
        icon: newCatIcon.trim() || '📁'
      };

      const updatedList = categories.map((c) => (c.id === editingCategory.id ? updatedCat : c));
      setCategories(updatedList);
      databaseState.setItem('wxm_blog_categories', JSON.stringify(updatedList));

      // If category name changed, update corresponding posts as well
      if (editingCategory.name !== updatedCat.name) {
        const updatedPosts = posts.map((p) =>
          p.category === editingCategory.name ? { ...p, category: updatedCat.name } : p
        );
        setPosts(updatedPosts);
        databaseState.setItem('wxm_blog_posts', JSON.stringify(updatedPosts));
        void flushDatabaseState().catch(error => showToast('SQLite kayıt hatası: ' + error.message));
      } else {
        void flushDatabaseState().catch(error => showToast('SQLite kayıt hatası: ' + error.message));
      }

      handleCancelEditCategory();
      onAddAuditLog(`Kategori güncellendi: ${updatedCat.name}`, 'Blog Module');
      showToast(`"${updatedCat.name}" kategorisi başarıyla güncellendi ve site ile senkronize edildi.`);
      window.dispatchEvent(new Event('wxm_data_updated'));
    } else {
      // Add new category
      const newCat: BlogCategory = {
        id: `cat-${Date.now()}`,
        name: newCatName.trim(),
        slug: catSlug,
        description: newCatDesc.trim(),
        color: newCatColor,
        icon: newCatIcon.trim() || '📁',
        postCount: 0
      };
      const updated = [...categories, newCat];
      setCategories(updated);
      databaseState.setItem('wxm_blog_categories', JSON.stringify(updated));

      void flushDatabaseState().catch(error => showToast('SQLite kayıt hatası: ' + error.message));

      handleCancelEditCategory();
      showToast(`"${newCat.name}" kategorisi oluşturuldu ve siteye eklendi.`);
      onAddAuditLog(`Kategori eklendi: ${newCat.name}`, 'Blog Module');
      window.dispatchEvent(new Event('wxm_data_updated'));
    }
  };

  const handleConfirmDeleteCategory = () => {
    if (!categoryToDelete) return;
    const catId = categoryToDelete.id;
    const catName = categoryToDelete.name;

    const updated = categories.filter((c) => c.id !== catId);
    setCategories(updated);
    databaseState.setItem('wxm_blog_categories', JSON.stringify(updated));

    void flushDatabaseState().catch(error => showToast('SQLite kayıt hatası: ' + error.message));

    if (editingCategory?.id === catId) {
      handleCancelEditCategory();
    }

    setCategoryToDelete(null);
    onAddAuditLog(`Kategori silindi: ${catName}`, 'Blog Module', 'warning');
    showToast(`"${catName}" kategorisi başarıyla silindi ve siteden kaldırıldı.`);
    window.dispatchEvent(new Event('wxm_data_updated'));
  };

  // Tag Add
  const handleAddTag = () => {
    if (!newTagName.trim()) {
      showToast('Lütfen etiket adını giriniz.');
      return;
    }
    const tSlug = newTagSlug.trim() ? slugify(newTagSlug) : slugify(newTagName);
    const newTag: BlogTag = {
      id: `tag-${Date.now()}`,
      name: newTagName.trim(),
      slug: tSlug,
      description: newTagDesc,
      postCount: 0
    };
    const updated = [...tags, newTag];
    setTags(updated);
    databaseState.setItem('wxm_blog_tags', JSON.stringify(updated));

    void flushDatabaseState().catch(error => showToast('SQLite kayıt hatası: ' + error.message));

    setNewTagName('');
    setNewTagSlug('');
    setNewTagDesc('');
    showToast('Yeni etiket eklendi.');
    window.dispatchEvent(new Event('wxm_data_updated'));
  };

  const handleDeleteTag = (id: string) => {
    const updated = tags.filter((t) => t.id !== id);
    setTags(updated);
    databaseState.setItem('wxm_blog_tags', JSON.stringify(updated));
    void flushDatabaseState().catch(error => showToast('SQLite kayıt hatası: ' + error.message));
    showToast('Etiket silindi.');
    window.dispatchEvent(new Event('wxm_data_updated'));
  };

  // Comment Actions
  const handleUpdateCommentStatus = (commentId: string, newStatus: 'approved' | 'pending' | 'spam' | 'trash') => {
    const updated = comments.map((c) => {
      if (c.id === commentId) return { ...c, status: newStatus };
      return c;
    });
    setComments(updated);
    databaseState.setItem('wxm_blog_comments', JSON.stringify(updated));

    void flushDatabaseState().catch(error => showToast('SQLite kayıt hatası: ' + error.message));

    showToast('Yorum durumu güncellendi.');
    window.dispatchEvent(new Event('wxm_data_updated'));
  };

  const handleDeleteComment = (commentId: string) => {
    if (confirm('Bu yorumu kalıcı olarak silmek istediğinize emin misiniz?')) {
      const updated = comments.filter((c) => c.id !== commentId);
      setComments(updated);
      databaseState.setItem('wxm_blog_comments', JSON.stringify(updated));
      showToast('Yorum silindi.');
      window.dispatchEvent(new Event('wxm_data_updated'));
    }
  };

  const handleReplyComment = (commentId: string) => {
    if (!replyText.trim()) return;
    const updated = comments.map((c) => {
      if (c.id === commentId) return { ...c, reply: replyText, status: 'approved' as const };
      return c;
    });
    setComments(updated);
    databaseState.setItem('wxm_blog_comments', JSON.stringify(updated));

    void flushDatabaseState().catch(error => showToast('SQLite kayıt hatası: ' + error.message));

    setReplyingCommentId(null);
    setReplyText('');
    showToast('Yanıt kaydedildi ve yorum onaylandı.');
    window.dispatchEvent(new Event('wxm_data_updated'));
  };

  // Manual Full Synchronization between WXM and Public Site
  const handleFullSyncToServer = async () => {
    try { await flushDatabaseState(); showToast('Blog verileri SQLite veritabanına kaydedildi.'); }
    catch(error) {showToast('Kayıt başarısız: '+(error instanceof Error ? error.message : 'Sunucu hatası'));}
  };

  // Filtered Posts List
  const filteredPosts = posts.filter((p) => {
    if (postStatusFilter !== 'all' && p.status !== postStatusFilter) return false;
    if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return p.title.toLowerCase().includes(q) || p.excerpt.toLowerCase().includes(q) || p.author.toLowerCase().includes(q);
    }
    return true;
  });

  // Calculate counts
  const publishedCount = posts.filter((p) => p.status === 'published').length;
  const draftCount = posts.filter((p) => p.status === 'draft').length;
  const trashCount = posts.filter((p) => p.status === 'trash').length;
  const totalViews = posts.reduce((sum, p) => sum + (p.views || 0), 0);
  const pendingCommentsCount = comments.filter((c) => c.status === 'pending').length;

  return (
    <div className="space-y-6">
      {/* Toast alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[9999] bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 font-medium text-sm animate-bounce">
          <CheckCircle2 size={18} />
          {toastMessage}
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
              <FileText size={22} />
            </span>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Blog Yönetimi (CMS Modülü)
            </h1>
            <span className="bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
              WordPress Stili
            </span>
            <span className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Blog CMS DB: SQLite
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Makaleler, kategoriler, etiketler, görünüm ve yerleşik SEO ayarları.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Blog Aktif / Pasif Modu Toggle Butonu */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 pl-2 hidden lg:inline">
              Anasayfa:
            </span>
            <button
              type="button"
              onClick={() => handleToggleBlogEnabled(true)}
              className={cn(
                "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                blogEnabled
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
              title="Blog'u aktif et (Anasayfada alt bölümde göster)"
            >
              <span className={cn("w-2 h-2 rounded-full", blogEnabled ? "bg-white animate-pulse" : "bg-emerald-500")} />
              <span>Aktif</span>
            </button>
            <button
              type="button"
              onClick={() => handleToggleBlogEnabled(false)}
              className={cn(
                "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                !blogEnabled
                  ? "bg-rose-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
              title="Blog'u pasife al (Anasayfada alt bölümde gizle)"
            >
              <span className={cn("w-2 h-2 rounded-full", !blogEnabled ? "bg-white" : "bg-rose-500")} />
              <span>Pasif</span>
            </button>
          </div>

          <button
            onClick={handleFullSyncToServer}
            className="flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all border border-slate-200 dark:border-slate-700 cursor-pointer"
            title="Tüm blog verilerini ve değişiklikleri site veritabanı ile eşitle"
          >
            <RefreshCw size={14} />
            Siteyle Senkronize Et
          </button>
          <a
            href="/blog"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 px-3.5 py-2 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-xl text-xs font-bold transition-all cursor-pointer"
            title="Canlı blog sayfasını yeni sekmede aç"
          >
            <ExternalLink size={14} />
            Siteyi Canlı Gör
          </a>
          <button
            onClick={handleOpenNewEditor}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-600/20 cursor-pointer"
          >
            <Plus size={16} />
            Yeni Yazı Ekle
          </button>
        </div>
      </div>

      {/* Blog Pasif Durum Bildirim Banner'ı */}
      {!blogEnabled && (
        <div className="p-4 bg-gradient-to-r from-rose-500/10 via-amber-500/10 to-transparent border border-rose-500/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-slate-800 dark:text-slate-200 shadow-sm animate-in fade-in duration-200">
          <div className="flex items-start sm:items-center gap-3">
            <span className="p-2 bg-rose-500 text-white rounded-xl shrink-0 mt-0.5 sm:mt-0">
              <Power size={18} />
            </span>
            <div>
              <div className="text-xs font-black text-rose-600 dark:text-rose-400 uppercase tracking-wider flex items-center gap-2">
                <span>Blog Şu Anda Pasif Modda</span>
                <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-rose-500/20 text-rose-700 dark:text-rose-300">
                  Anasayfada Gizli
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Blog pasif moduna getirildiği için anasayfanın en altındaki blog vitrini (EXIMERA Bilgi Merkezi) ziyaretçilere gösterilmez. Admin panelinden makale hazırlamaya devam edebilirsiniz.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleToggleBlogEnabled(true)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20 cursor-pointer whitespace-nowrap self-start sm:self-auto shrink-0"
          >
            Blog'u Şimdi Aktif Et
          </button>
        </div>
      )}

      {/* Module Sub-Navigation Tab Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
        {[
          { id: 'posts', label: 'Tüm Yazılar', icon: List },
          { id: 'editor', label: 'Yazı Editörü', icon: PlusCircle },
          { id: 'categories', label: 'Kategoriler', icon: FolderTree },
          { id: 'tags', label: 'Etiketler', icon: Tag },
          { id: 'database', label: 'SQLite & Yedekleme', icon: Server, badge: 'SQLite' },
          { id: 'appearance', label: 'Görünüm', icon: Palette, badge: 'WP' },
          { id: 'plugins', label: 'Eklentiler', icon: Puzzle, badge: 'WP' },
          { id: 'settings', label: 'Ayarlar', icon: Settings },
        ].map((tab) => {
          const TabIcon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as BlogTabType)}
              className={cn(
                "w-full flex items-center justify-center gap-1.5 px-2 py-2 rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer whitespace-nowrap text-center",
                isActive
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60"
              )}
            >
              <TabIcon size={15} className="shrink-0" />
              <span className="truncate">{tab.label}</span>
              {tab.badge && (
                <span className={cn(
                  "text-[9px] font-black px-1.5 py-0.2 rounded-full shrink-0",
                  isActive ? "bg-white/20 text-white" : "bg-blue-500/10 text-blue-500 dark:text-blue-400"
                )}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ALL POSTS LIST VIEW */}
      {activeTab === 'posts' && (
        <div className="space-y-4">
          {/* Status Sub-Filters & Search */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            {/* Status pills */}
            <div className="flex items-center gap-2 text-xs font-medium">
              <button
                onClick={() => setPostStatusFilter('all')}
                className={cn(
                  'px-3 py-1.5 rounded-lg transition-colors cursor-pointer',
                  postStatusFilter === 'all'
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold'
                    : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                )}
              >
                Tümü ({posts.length})
              </button>
              <button
                onClick={() => setPostStatusFilter('published')}
                className={cn(
                  'px-3 py-1.5 rounded-lg transition-colors cursor-pointer',
                  postStatusFilter === 'published'
                    ? 'bg-emerald-600 text-white font-bold'
                    : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                )}
              >
                Yayında ({publishedCount})
              </button>
              <button
                onClick={() => setPostStatusFilter('draft')}
                className={cn(
                  'px-3 py-1.5 rounded-lg transition-colors cursor-pointer',
                  postStatusFilter === 'draft'
                    ? 'bg-amber-600 text-white font-bold'
                    : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                )}
              >
                Taslak ({draftCount})
              </button>
              <button
                onClick={() => setPostStatusFilter('trash')}
                className={cn(
                  'px-3 py-1.5 rounded-lg transition-colors cursor-pointer',
                  postStatusFilter === 'trash'
                    ? 'bg-rose-600 text-white font-bold'
                    : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                )}
              >
                Çöp ({trashCount})
              </button>
            </div>

            {/* Right Search & Category filter */}
            <div className="flex items-center gap-3 w-full md:w-auto">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-300 focus:outline-none"
              >
                <option value="all">Tüm Kategoriler</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>

              <div className="relative flex-1 md:w-64">
                <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Yazılarda ara..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Bulk Action Controls */}
          {selectedPostIds.length > 0 && (
            <div className="flex items-center justify-between bg-blue-50 dark:bg-blue-950/40 p-3 rounded-xl border border-blue-200 dark:border-blue-900/50 text-xs">
              <span className="font-bold text-blue-900 dark:text-blue-200">
                {selectedPostIds.length} yazı seçildi
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleBulkAction('publish')}
                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold cursor-pointer"
                >
                  Yayına Al
                </button>
                <button
                  onClick={() => handleBulkAction('draft')}
                  className="px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg font-bold cursor-pointer"
                >
                  Taslağa Çek
                </button>
                <button
                  onClick={() => handleBulkAction('trash')}
                  className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-bold cursor-pointer"
                >
                  Çöpe Taşı
                </button>
                <button
                  onClick={() => handleBulkAction('delete')}
                  className="px-3 py-1 bg-slate-800 text-white rounded-lg font-bold cursor-pointer"
                >
                  Kalıcı Sil
                </button>
              </div>
            </div>
          )}

          {/* Posts Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="p-4 w-10">
                      <input
                        type="checkbox"
                        checked={selectedPostIds.length === filteredPosts.length && filteredPosts.length > 0}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedPostIds(filteredPosts.map((p) => p.id));
                          } else {
                            setSelectedPostIds([]);
                          }
                        }}
                        className="rounded cursor-pointer"
                      />
                    </th>
                    <th className="p-4">Başlık & Görsel</th>
                    <th className="p-4">Yazar</th>
                    <th className="p-4">Kategori</th>
                    <th className="p-4">Etiketler</th>
                    <th className="p-4">Okunma</th>
                    <th className="p-4">Durum</th>
                    <th className="p-4">Tarih</th>
                    <th className="p-4 text-right">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredPosts.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-400">
                        Hiç blog yazısı bulunamadı.
                      </td>
                    </tr>
                  ) : (
                    filteredPosts.map((post) => {
                      const isSelected = selectedPostIds.includes(post.id);
                      return (
                        <tr
                          key={post.id}
                          className={cn(
                            'hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group',
                            isSelected && 'bg-blue-50/50 dark:bg-blue-900/10'
                          )}
                        >
                          <td className="p-4">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedPostIds([...selectedPostIds, post.id]);
                                } else {
                                  setSelectedPostIds(selectedPostIds.filter((id) => id !== post.id));
                                }
                              }}
                              className="rounded cursor-pointer"
                            />
                          </td>
                          <td className="p-4 max-w-sm">
                            <div className="flex items-start gap-3">
                              {post.featuredImage ? (
                                <img
                                  src={post.featuredImage}
                                  alt=""
                                  className="w-12 h-10 object-cover rounded-lg flex-shrink-0 border border-slate-200 dark:border-slate-800"
                                />
                              ) : (
                                <div className="w-12 h-10 bg-slate-100 dark:bg-slate-800 rounded-lg flex items-center justify-center text-lg flex-shrink-0">
                                  {post.emoji || '📝'}
                                </div>
                              )}
                              <div className="space-y-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-slate-900 dark:text-slate-100 text-sm hover:text-blue-600 transition-colors line-clamp-1">
                                    {post.title}
                                  </span>
                                  {post.featured && (
                                    <span className="bg-amber-500/10 text-amber-500 text-[10px] font-extrabold px-1.5 py-0.2 rounded border border-amber-500/20">
                                      ★ Öne Çıkan
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono truncate">
                                  /blog/{post.slug}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 whitespace-nowrap">
                            <div className="font-medium text-slate-800 dark:text-slate-200">
                              {post.author}
                            </div>
                            <div className="text-[10px] text-slate-400">{post.authorRole}</div>
                          </td>
                          <td className="p-4 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {post.category}
                            </span>
                          </td>
                          <td className="p-4 max-w-xs">
                            <div className="flex flex-wrap gap-1">
                              {post.tags?.map((t, idx) => (
                                <span
                                  key={idx}
                                  className="px-1.5 py-0.2 rounded text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-500"
                                >
                                  #{t}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="p-4 whitespace-nowrap font-mono text-slate-600 dark:text-slate-400">
                            <div className="flex items-center gap-1">
                              <Eye size={12} />
                              {post.views || 0}
                            </div>
                          </td>
                          <td className="p-4 whitespace-nowrap">
                            {post.status === 'published' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                Yayında
                              </span>
                            )}
                            {post.status === 'draft' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                Taslak
                              </span>
                            )}
                            {post.status === 'trash' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                Çöp
                              </span>
                            )}
                          </td>
                          <td className="p-4 whitespace-nowrap text-slate-500 text-[11px]">
                            {post.publishedAt}
                          </td>
                          <td className="p-4 whitespace-nowrap text-right space-x-1">
                            <button
                              onClick={() => handleEditPost(post)}
                              className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg cursor-pointer transition-colors"
                              title="Düzenle"
                            >
                              <Edit3 size={15} />
                            </button>
                            <a
                              href={`/blog/${post.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer transition-colors inline-block"
                              title="Sitede Canlı Önizle"
                            >
                              <ExternalLink size={15} />
                            </a>
                            <button
                              onClick={() => handleDeletePost(post.id, post.status === 'trash')}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg cursor-pointer transition-colors"
                              title={post.status === 'trash' ? 'Kalıcı Sil' : 'Çöpe Taşı'}
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: RICH GUTENBERG-STYLE EDITOR */}
      {activeTab === 'editor' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column (2 Cols): Main Editor Content */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
              {/* Title input */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Yazı Başlığı *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Örn: AQL Sampling in Quality Control: The Complete 2026 Guide"
                  className="w-full px-4 py-3 text-lg font-bold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Slug editor */}
              <div className="flex items-center gap-2 text-xs text-slate-500 font-mono bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <Globe size={14} className="text-blue-500 flex-shrink-0" />
                <span className="text-slate-400">Kalıcı Bağlantı: https://eximeratrade.com/blog/</span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="flex-1 bg-transparent border-b border-dashed border-slate-400 text-slate-900 dark:text-white font-bold focus:outline-none"
                />
              </div>

              {/* Excerpt */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Özet (Kısa Açıklama)
                </label>
                <textarea
                  rows={2}
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Yazının listelerde ve kartlarda görünecek kısa açıklaması..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none"
                />
              </div>

              {/* Content Formatting Toolbar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Yazı İçeriği (Rich Content)
                  </label>
                  <span className="text-[10px] text-slate-400 font-mono">Markdown & HTML Destekli</span>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-950">
                  {/* Fake rich toolbar */}
                  <div className="flex items-center gap-1 p-2 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                    <button
                      type="button"
                      onClick={() => setContent((prev) => prev + '\n## Başlık 2\n')}
                      className="px-2 py-1 bg-white dark:bg-slate-800 rounded font-bold hover:bg-blue-50 cursor-pointer"
                    >
                      H2
                    </button>
                    <button
                      type="button"
                      onClick={() => setContent((prev) => prev + '\n### Başlık 3\n')}
                      className="px-2 py-1 bg-white dark:bg-slate-800 rounded font-bold hover:bg-blue-50 cursor-pointer"
                    >
                      H3
                    </button>
                    <button
                      type="button"
                      onClick={() => setContent((prev) => prev + ' **koyu metin** ')}
                      className="px-2 py-1 bg-white dark:bg-slate-800 rounded font-black hover:bg-blue-50 cursor-pointer"
                    >
                      B
                    </button>
                    <button
                      type="button"
                      onClick={() => setContent((prev) => prev + ' *italik metin* ')}
                      className="px-2 py-1 bg-white dark:bg-slate-800 rounded italic hover:bg-blue-50 cursor-pointer"
                    >
                      I
                    </button>
                    <button
                      type="button"
                      onClick={() => setContent((prev) => prev + '\n- Madde 1\n- Madde 2\n')}
                      className="px-2 py-1 bg-white dark:bg-slate-800 rounded hover:bg-blue-50 cursor-pointer"
                    >
                      • Liste
                    </button>
                    <button
                      type="button"
                      onClick={() => setContent((prev) => prev + '\n> Alıntı metni...\n')}
                      className="px-2 py-1 bg-white dark:bg-slate-800 rounded hover:bg-blue-50 cursor-pointer"
                    >
                      " Alıntı
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMediaPickerTarget('content');
                        setShowMediaPicker(true);
                      }}
                      className="px-2.5 py-1 bg-blue-600 text-white rounded font-bold hover:bg-blue-500 cursor-pointer ml-auto flex items-center gap-1"
                    >
                      <ImageIcon size={12} /> Medya Ekle
                    </button>
                  </div>

                  <textarea
                    rows={14}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Detaylı makale içeriğinizi buraya yazın..."
                    className="w-full p-4 text-xs font-mono bg-transparent text-slate-800 dark:text-slate-200 focus:outline-none resize-y"
                  />
                </div>
              </div>
            </div>

            {/* SEO Settings Accordion */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles size={18} className="text-blue-500" />
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                    Yerleşik SEO Ayarları (Search Engine Optimization)
                  </h3>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-500/10 text-emerald-600 rounded-full">
                  Yoast SEO Uyumlu
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500">
                    Meta Title (Google Başlığı)
                  </label>
                  <input
                    type="text"
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder={title || 'Google başlığı...'}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500">
                    Odak Anahtar Kelimeler (Keywords)
                  </label>
                  <input
                    type="text"
                    value={seoKeywords}
                    onChange={(e) => setSeoKeywords(e.target.value)}
                    placeholder="AQL sampling, quality inspection, procurement..."
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500">
                  Meta Description (Arama Sonucu Açıklaması)
                </label>
                <textarea
                  rows={2}
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  placeholder={excerpt || 'Meta açıklama...'}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
                />
              </div>

              {/* Live Google Search Preview Card */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">
                  Google Arama Sonucu Önizlemesi
                </span>
                <div className="text-blue-600 dark:text-blue-400 text-sm font-bold truncate">
                  {seoTitle || title || 'Makale Başlığı'} | EXIMERA
                </div>
                <div className="text-emerald-700 dark:text-emerald-400 text-[11px] font-mono">
                  https://eximeratrade.com/blog/{slug || 'makale-slug'}
                </div>
                <div className="text-slate-600 dark:text-slate-400 text-xs line-clamp-2">
                  {seoDescription || excerpt || 'Arama motorlarında bu açıklama görünecektir.'}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column (1 Col): Publishing Meta & Category Settings */}
          <div className="space-y-6">
            {/* Yayınla Box */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center justify-between">
                <span>Yayınla Ayarları</span>
                <span className="text-[10px] font-mono text-slate-400">
                  {editingPost ? 'ID: ' + editingPost.id : 'Yeni Taslak'}
                </span>
              </h3>

              <div className="space-y-3 text-xs">
                {/* Status select */}
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-500">Yayın Durumu:</span>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="px-2.5 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 font-bold"
                  >
                    <option value="published">Yayında (Published)</option>
                    <option value="draft">Taslak (Draft)</option>
                    <option value="trash">Çöp (Trash)</option>
                  </select>
                </div>

                {/* Featured Checkbox */}
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-500">Öne Çıkarılan Yazı:</span>
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                  />
                </div>

                {/* Read time */}
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-500">Okuma Süresi:</span>
                  <input
                    type="text"
                    value={readTime}
                    onChange={(e) => setReadTime(e.target.value)}
                    className="w-24 px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 font-bold text-right"
                  />
                </div>

                {/* Emoji Selector */}
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-500">Simge / Emoji:</span>
                  <input
                    type="text"
                    value={emoji}
                    onChange={(e) => setEmoji(e.target.value)}
                    className="w-16 px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 font-bold text-center text-base"
                  />
                </div>
              </div>

              {/* Publish / Save Buttons */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleSavePost('draft')}
                  className="flex-1 py-2 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Taslak Kaydet
                </button>
                <button
                  type="button"
                  onClick={() => handleSavePost('published')}
                  className="flex-1 py-2 px-3 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-md shadow-blue-600/20"
                >
                  {status === 'published' ? 'Yayınla / Güncelle' : 'Yayına Al'}
                </button>
              </div>
              <div className="pt-1">
                <a
                  href={`/blog/${slug.trim() ? slugify(slug) : slugify(title || 'yazi-onizleme')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold rounded-xl transition-colors border border-emerald-500/20 cursor-pointer"
                >
                  <ExternalLink size={13} />
                  Sitede Canlı Önizle
                </a>
              </div>
            </div>

            {/* Author Info */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2">
                Yazar Bilgisi
              </h3>
              <div className="space-y-2 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-slate-400">Yazar Adı</label>
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400">Yazar Unvanı</label>
                  <input
                    type="text"
                    value={authorRole}
                    onChange={(e) => setAuthorRole(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>
            </div>

            {/* Category Box */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2">
                Kategori Seçimi
              </h3>
              <div className="space-y-1.5 max-h-48 overflow-y-auto text-xs">
                {categories.map((c) => (
                  <label
                    key={c.id}
                    className="flex items-center gap-2 p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="postCategory"
                      checked={category === c.name}
                      onChange={() => setCategory(c.name)}
                      className="text-blue-600"
                    />
                    <span className="font-medium text-slate-800 dark:text-slate-200">{c.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Tags Selector Box */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2">
                Etiket Seçimi
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTagInEditor();
                    }
                  }}
                  placeholder="Etiket ekle..."
                  className="flex-1 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddTagInEditor}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-500 cursor-pointer"
                >
                  Ekle
                </button>
              </div>

              {/* Selected & Available Tags */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Seçili Etiketler:</div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTags.length === 0 ? (
                    <span className="text-xs text-slate-400 italic">Etiket seçilmedi</span>
                  ) : (
                    selectedTags.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-md text-xs font-medium border border-blue-500/20"
                      >
                        #{t}
                        <button
                          type="button"
                          onClick={() => handleToggleTag(t)}
                          className="hover:text-rose-500 cursor-pointer ml-1 font-bold"
                        >
                          ✕
                        </button>
                      </span>
                    ))
                  )}
                </div>

                <div className="text-[10px] font-bold text-slate-400 uppercase pt-2 border-t border-slate-100 dark:border-slate-800">
                  Önerilen Etiketler:
                </div>
                <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto">
                  {tags.map((tg) => {
                    const isSelected = selectedTags.includes(tg.name);
                    return (
                      <button
                        type="button"
                        key={tg.id}
                        onClick={() => handleToggleTag(tg.name)}
                        className={cn(
                          'px-2 py-0.5 rounded text-[11px] transition-colors cursor-pointer border',
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-600 font-bold'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200'
                        )}
                      >
                        {tg.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Featured Image Selector */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2">
                Öne Çıkan Görsel
              </h3>
              {featuredImage ? (
                <div className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
                  <img src={featuredImage} alt="Featured" className="w-full h-36 object-cover" />
                  <button
                    onClick={() => setFeaturedImage('')}
                    className="absolute top-2 right-2 p-1 bg-rose-600 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => {
                    setMediaPickerTarget('featured');
                    setShowMediaPicker(true);
                  }}
                  className="h-32 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-950 transition-colors text-slate-400"
                >
                  <ImageIcon size={24} />
                  <span className="text-xs font-bold">Görsel Seç / Yükle</span>
                </div>
              )}
              <input
                type="text"
                placeholder="veya Görsel URL yapıştırın..."
                value={featuredImage}
                onChange={(e) => setFeaturedImage(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CATEGORIES MODULE */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full items-start">
          {/* Add / Edit Category Form */}
          <div ref={categoryFormRef} className="lg:col-span-5 xl:col-span-4 w-full bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm lg:sticky lg:top-4">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <FolderTree size={16} className="text-blue-500" />
                {editingCategory ? 'Kategoriyi Düzenle' : 'Yeni Kategori Ekle'}
              </h3>
              {editingCategory && (
                <button
                  type="button"
                  onClick={handleCancelEditCategory}
                  className="flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 px-2 py-0.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X size={12} />
                  İptal
                </button>
              )}
            </div>

            {editingCategory && (
              <div className="p-2.5 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-xl text-xs text-blue-700 dark:text-blue-300">
                Şu an <strong>"{editingCategory.name}"</strong> kategorisini düzenliyorsunuz.
              </div>
            )}

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-500 dark:text-slate-400">Kategori Adı *</label>
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => {
                    setNewCatName(e.target.value);
                    if (!editingCategory && !newCatSlug) {
                      setNewCatSlug(slugify(e.target.value));
                    }
                  }}
                  placeholder="Örn: Sürdürülebilirlik & ESG"
                  className="w-full mt-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>

              <div>
                <label className="font-bold text-slate-500 dark:text-slate-400">Slug (URL)</label>
                <input
                  type="text"
                  value={newCatSlug}
                  onChange={(e) => setNewCatSlug(e.target.value)}
                  placeholder="surdurulebilirlik-esg"
                  className="w-full mt-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 font-mono text-[11px] focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>

              <div>
                <label className="font-bold text-slate-500 dark:text-slate-400">Açıklama</label>
                <textarea
                  rows={3}
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  placeholder="Kategori hakkında kısa açıklama..."
                  className="w-full mt-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500 resize-none transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-500 dark:text-slate-400">Simge / Emoji</label>
                  <input
                    type="text"
                    value={newCatIcon}
                    onChange={(e) => setNewCatIcon(e.target.value)}
                    placeholder="📁"
                    className="w-full mt-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-center text-lg focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-500 dark:text-slate-400">Hızlı Simgeler</label>
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    {['📁', '🚀', '💡', '🌱', '⚡', '📊', '🌐', '🛡️'].map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setNewCatIcon(em)}
                        className={`w-7 h-7 flex items-center justify-center rounded-lg border text-sm transition-all cursor-pointer ${
                          newCatIcon === em
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-500 dark:text-slate-400">Renk Teması</label>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  {[
                    { label: 'Mavi', value: 'bg-blue-500/10 text-blue-400 border-blue-500/20', dot: 'bg-blue-500' },
                    { label: 'Mor', value: 'bg-violet-500/10 text-violet-400 border-violet-500/20', dot: 'bg-violet-500' },
                    { label: 'Zümrüt', value: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', dot: 'bg-emerald-500' },
                    { label: 'Turuncu', value: 'bg-orange-500/10 text-orange-400 border-orange-500/20', dot: 'bg-orange-500' },
                    { label: 'Gök Mavi', value: 'bg-sky-500/10 text-sky-400 border-sky-500/20', dot: 'bg-sky-500' },
                    { label: 'Pembe', value: 'bg-pink-500/10 text-pink-400 border-pink-500/20', dot: 'bg-pink-500' },
                    { label: 'Amber', value: 'bg-amber-500/10 text-amber-400 border-amber-500/20', dot: 'bg-amber-500' },
                    { label: 'Kırmızı', value: 'bg-rose-500/10 text-rose-400 border-rose-500/20', dot: 'bg-rose-500' },
                  ].map((colorPreset) => (
                    <button
                      key={colorPreset.label}
                      type="button"
                      onClick={() => setNewCatColor(colorPreset.value)}
                      title={colorPreset.label}
                      className={`w-6 h-6 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                        colorPreset.dot
                      } ${
                        newCatColor === colorPreset.value
                          ? 'ring-2 ring-offset-2 ring-blue-500 scale-110'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      {newCatColor === colorPreset.value && <Check size={12} className="text-white" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center gap-2">
                {editingCategory && (
                  <button
                    type="button"
                    onClick={handleCancelEditCategory}
                    className="w-1/3 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-xl cursor-pointer transition-colors"
                  >
                    Vazgeç
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSaveCategory}
                  className={`flex-1 py-2.5 ${
                    editingCategory
                      ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20'
                      : 'bg-blue-600 hover:bg-blue-500 shadow-blue-600/20'
                  } text-white font-bold rounded-xl cursor-pointer shadow-md transition-colors flex items-center justify-center gap-1.5`}
                >
                  {editingCategory ? (
                    <>
                      <Check size={15} />
                      Değişiklikleri Kaydet
                    </>
                  ) : (
                    <>
                      <Plus size={15} />
                      Kategori Oluştur
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Categories List Table - Responsive & Screen Fitted */}
          <div className="lg:col-span-7 xl:col-span-8 w-full min-w-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm flex flex-col">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-950/40">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
                  <FolderTree size={18} />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    Mevcut Kategoriler
                    <span className="px-2.5 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-extrabold rounded-full text-[11px]">
                      {categories.filter((c) => {
                        if (!categorySearch.trim()) return true;
                        const q = categorySearch.toLowerCase().trim();
                        return c.name.toLowerCase().includes(q) || (c.slug && c.slug.toLowerCase().includes(q));
                      }).length} / {categories.length}
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-500">Tüm blog kategorilerini yönetin ve düzenleyin</p>
                </div>
              </div>
              <div className="relative w-full sm:w-60">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Kategori veya slug ara..."
                  value={categorySearch}
                  onChange={(e) => setCategorySearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Scrollable table container fitting cleanly on viewport */}
            <div className="w-full min-w-0 max-h-[580px] overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-950 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800 shadow-xs">
                  <tr>
                    <th className="py-3 px-3 sm:px-4">Kategori</th>
                    <th className="py-3 px-3 hidden md:table-cell">Slug (URL)</th>
                    <th className="py-3 px-3 hidden xl:table-cell">Açıklama</th>
                    <th className="py-3 px-2.5 sm:px-3 text-center whitespace-nowrap">Yazı</th>
                    <th className="py-3 px-3 sm:px-4 text-right whitespace-nowrap">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {categories.filter((c) => {
                    if (!categorySearch.trim()) return true;
                    const q = categorySearch.toLowerCase().trim();
                    return c.name.toLowerCase().includes(q) || (c.slug && c.slug.toLowerCase().includes(q));
                  }).length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
                        Aramanıza uygun kategori bulunamadı.
                      </td>
                    </tr>
                  ) : (
                    categories
                      .filter((c) => {
                        if (!categorySearch.trim()) return true;
                        const q = categorySearch.toLowerCase().trim();
                        return c.name.toLowerCase().includes(q) || (c.slug && c.slug.toLowerCase().includes(q));
                      })
                      .map((cat) => {
                        const count = posts.filter(
                          (p) => (p.category || '').toLowerCase() === cat.name.toLowerCase() && p.status !== 'trash'
                        ).length;
                        const isEditingThis = editingCategory?.id === cat.id;

                        return (
                          <tr
                            key={cat.id}
                            className={cn(
                              'transition-colors',
                              isEditingThis
                                ? 'bg-blue-50/80 dark:bg-blue-900/25 border-l-4 border-l-blue-600'
                                : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                            )}
                          >
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4">
                              <div className="flex items-center gap-2.5">
                                <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-base flex-shrink-0 border border-slate-200/60 dark:border-slate-700/60 shadow-xs">
                                  {cat.icon || '📁'}
                                </span>
                                <div className="min-w-0">
                                  <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 flex-wrap">
                                    <span className="truncate max-w-[130px] sm:max-w-[170px]">{cat.name}</span>
                                    {isEditingThis && (
                                      <span className="text-[10px] bg-blue-600 text-white font-bold px-1.5 py-0.5 rounded">
                                        Düzenleniyor
                                      </span>
                                    )}
                                  </div>
                                  <div className="md:hidden font-mono text-[10px] text-slate-400 truncate max-w-[140px]">
                                    /{cat.slug}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 sm:py-3 px-3 font-mono text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap hidden md:table-cell">
                              <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">
                                /{cat.slug}
                              </span>
                            </td>
                            <td
                              className="py-2.5 sm:py-3 px-3 text-slate-500 text-[11px] max-w-[150px] truncate hidden xl:table-cell"
                              title={cat.description}
                            >
                              {cat.description || <span className="text-slate-300 dark:text-slate-600">-</span>}
                            </td>
                            <td className="py-2.5 sm:py-3 px-2.5 sm:px-3 text-center whitespace-nowrap">
                              <span className="px-2.5 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold rounded-full text-[10px]">
                                {count} yazı
                              </span>
                            </td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditModal(cat)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/40 dark:text-blue-400 border border-blue-200/80 dark:border-blue-800/60 transition-all cursor-pointer shadow-xs active:scale-95"
                                  title="Kategoriyi Düzenle"
                                >
                                  <Edit3 size={13} />
                                  <span>Düzenle</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCategoryToDelete(cat)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/40 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800/60 transition-all cursor-pointer shadow-xs active:scale-95"
                                  title="Kategoriyi Sil"
                                >
                                  <Trash2 size={13} />
                                  <span>Sil</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Summary */}
            <div className="p-3 bg-slate-50/60 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 flex items-center justify-between">
              <span>Toplam <strong>{categories.length}</strong> kategori tanımlı</span>
              <span className="hidden sm:inline">Değişiklikler anında canlı siteyle senkronize edilir</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: TAGS MODULE */}
      {activeTab === 'tags' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 h-fit">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center gap-2">
              <Tag size={16} className="text-blue-500" />
              Yeni Etiket Ekle
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-500">Etiket Adı *</label>
                <input
                  type="text"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="Örn: Supply Chain 2026"
                  className="w-full mt-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-500">Slug</label>
                <input
                  type="text"
                  value={newTagSlug}
                  onChange={(e) => setNewTagSlug(e.target.value)}
                  placeholder="supply-chain-2026"
                  className="w-full mt-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-mono text-[11px] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={handleAddTag}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl cursor-pointer shadow-md shadow-blue-600/20"
              >
                Etiket Ekle
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
              Kayıtlı Etiketler ({tags.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <div
                  key={tag.id}
                  className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                >
                  <span>#{tag.name}</span>
                  <button
                    onClick={() => handleDeleteTag(tag.id)}
                    className="text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: SETTINGS & ANALYTICS MODULE */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          {/* Blog Yayın & Anasayfa Görünürlük Durumu Kartı */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-150 dark:border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={cn(
                    "p-2 rounded-xl text-white",
                    blogEnabled ? "bg-emerald-600" : "bg-rose-600"
                  )}>
                    <Power size={18} />
                  </span>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                    Blog Yayın & Anasayfa Görünürlük Modu
                  </h3>
                  <span className={cn(
                    "text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border",
                    blogEnabled
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                      : "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30"
                  )}>
                    {blogEnabled ? "● AKTİF (YAYINDA)" : "○ PASİF (GİZLİ)"}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Blog modülü pasif konuma getirildiğinde anasayfanın en altındaki blog bölümü (EXIMERA Bilgi Merkezi) tamamen gizlenir.
                </p>
              </div>

              {/* Toggle Switch */}
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  {blogEnabled ? "Blog Açık (Yayında)" : "Blog Kapalı (Gizli)"}
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleBlogEnabled(!blogEnabled)}
                  className={cn(
                    "relative inline-flex h-7 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                    blogEnabled ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-700"
                  )}
                  role="switch"
                  aria-checked={blogEnabled}
                  title={blogEnabled ? "Blogu Pasife Al" : "Blogu Aktif Et"}
                >
                  <span
                    className={cn(
                      "pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                      blogEnabled ? "translate-x-7" : "translate-x-0"
                    )}
                  />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className={cn(
                "p-4 rounded-xl border transition-all",
                blogEnabled
                  ? "bg-emerald-500/5 border-emerald-500/30 text-emerald-950 dark:text-emerald-100"
                  : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 opacity-60"
              )}>
                <div className="font-bold flex items-center gap-2 mb-1 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 size={16} />
                  <span>Aktif Mod Özellikleri</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                  <li>Anasayfada en altta "EXIMERA Bilgi Merkezi" blog kartları vitrini görünür.</li>
                  <li>Kullanıcılar en son yayınlanan 3 makaleyi doğrudan ana sayfadan inceleyebilir.</li>
                  <li>/blog adresinden tüm makalelere, kategorilere ve arama motoruna erişilebilir.</li>
                </ul>
              </div>

              <div className={cn(
                "p-4 rounded-xl border transition-all",
                !blogEnabled
                  ? "bg-rose-500/5 border-rose-500/30 text-rose-950 dark:text-rose-100"
                  : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 opacity-60"
              )}>
                <div className="font-bold flex items-center gap-2 mb-1 text-rose-600 dark:text-rose-400">
                  <Power size={16} />
                  <span>Pasif Mod Özellikleri</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                  <li>Anasayfadaki blog bölümü tamamen gizlenir, sayfa sonu sadeleşir.</li>
                  <li>Admin panelinden yazılar, kategoriler ve etiketler düzenlenmeye devam edebilir.</li>
                  <li>İçerikler hazır olduğunda tek tıkla anasayfada yeniden yayına alınabilir.</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Overview Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase">Toplam Makale</span>
              <div className="text-2xl font-black text-slate-900 dark:text-white">{posts.length}</div>
              <span className="text-[10px] text-emerald-500 font-bold">{publishedCount} yayında</span>
            </div>

            <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase">Toplam Okunma</span>
              <div className="text-2xl font-black text-blue-600 dark:text-blue-400">{totalViews}</div>
              <span className="text-[10px] text-slate-400">Tüm makalelerin izlenmesi</span>
            </div>

            <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase">Yorumlar</span>
              <div className="text-2xl font-black text-amber-500">{comments.length}</div>
              <span className="text-[10px] text-amber-600 font-bold">{pendingCommentsCount} onay bekliyor</span>
            </div>

            <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase">RSS Feed URL</span>
              <div className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 truncate">
                /blog/rss.xml
              </div>
              <span className="text-[10px] text-emerald-500 font-bold">● Aktif RSS Yapılandırması</span>
            </div>
          </div>

          {/* Top performing articles */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center gap-2">
              <BarChart2 size={16} className="text-blue-500" />
              En Çok Okunan Top 5 Makale
            </h3>

            <div className="space-y-3">
              {[...posts]
                .sort((a, b) => (b.views || 0) - (a.views || 0))
                .slice(0, 5)
                .map((post, idx) => (
                  <div
                    key={post.id}
                    className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="font-bold text-xs text-slate-900 dark:text-slate-100">{post.title}</div>
                        <div className="text-[10px] text-slate-400">{post.category} • {post.publishedAt}</div>
                      </div>
                    </div>
                    <div className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                      {post.views || 0} görüntülenme
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Kategori Yönetimi & Blog Anasayfası Navigasyonu Entegrasyon Kartı */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <FolderTree size={16} className="text-blue-500" />
                Blog Kategorileri ve Anasayfa Navigasyonu ({categories.length})
              </h3>
              <button
                type="button"
                onClick={() => setActiveTab('categories')}
                className="text-xs font-bold text-blue-600 hover:text-blue-500 inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Tüm Kategorileri Düzenle / Yeni Ekle</span>
                <ChevronRight size={14} />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Eklenen tüm kategoriler, kullanıcıların ziyaret ettiği Blog Anasayfası navigasyon çubuğundaki <strong className="text-slate-800 dark:text-slate-200">"Tüm Kategoriler"</strong> açılır menüsünde ve yatay kategori filtrelerinde anlık olarak görünür.
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              {categories.map((cat) => (
                <div
                  key={cat.id || cat.name}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <span>{cat.icon || '📁'}</span>
                  <span>{cat.name}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                    {cat.postCount || 0}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: GÖRÜNÜM (WORDPRESS THEMES & TEMPLATE EDITOR) */}
      {activeTab === 'appearance' && (
        <div className="space-y-6">
          {/* Appearance Header & Navigation */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAppearanceSubTab('themes')}
                className={cn(
                  'px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-2',
                  appearanceSubTab === 'themes'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                )}
              >
                <Palette size={14} />
                Yüklü Temalar ({themes.length})
              </button>
              <button
                onClick={() => setAppearanceSubTab('customizer')}
                className={cn(
                  'px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-2',
                  appearanceSubTab === 'customizer'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                )}
              >
                <Sliders size={14} />
                Tema Özelleştirici
              </button>
              <button
                onClick={() => setAppearanceSubTab('editor')}
                className={cn(
                  'px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-2',
                  appearanceSubTab === 'editor'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                )}
              >
                <Code size={14} />
                Şablon & Kod Düzenleyici
              </button>
            </div>

            <button
              onClick={() => setUploadThemeModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20 cursor-pointer self-start sm:self-auto"
            >
              <Upload size={14} />
              Yeni Tema Yükle (.zip)
            </button>
          </div>

          {/* SUBTAB 1: THEMES CATALOG */}
          {appearanceSubTab === 'themes' && (
            <div className="space-y-6">
              {/* Active Theme Highlight Banner */}
              {(() => {
                const activeThemeObj = themes.find((t) => t.active) || themes[0];
                return (
                  <div className="bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 text-white rounded-3xl p-6 md:p-8 border border-blue-500/30 shadow-2xl relative overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-6">
                    <div className="space-y-3 max-w-2xl">
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 bg-emerald-500 text-white rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm flex items-center gap-1">
                          <CheckCircle2 size={12} />
                          AKTİF WORDPRESS TEMASI
                        </span>
                        <span className="px-2.5 py-0.5 bg-blue-500/30 text-blue-300 rounded-md text-[10px] font-mono font-bold border border-blue-400/20">
                          v{activeThemeObj?.version}
                        </span>
                      </div>

                      <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                        {activeThemeObj?.name}
                      </h2>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {activeThemeObj?.description}
                      </p>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {activeThemeObj?.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 bg-white/10 text-slate-200 rounded text-[10px] font-semibold border border-white/10"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-3">
                        <button
                          onClick={() => setAppearanceSubTab('customizer')}
                          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition-all shadow-lg shadow-blue-600/30 flex items-center gap-2 cursor-pointer"
                        >
                          <Sliders size={14} />
                          Tema Özelleştiriciye Git
                        </button>
                        <button
                          onClick={() => setAppearanceSubTab('editor')}
                          className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl transition-all border border-white/20 flex items-center gap-2 cursor-pointer"
                        >
                          <FileCode size={14} />
                          PHP / CSS Şablon Kodlarını Düzenle
                        </button>
                      </div>
                    </div>

                    <div className="w-full lg:w-80 h-48 rounded-2xl overflow-hidden border-2 border-white/20 shadow-2xl relative group flex-shrink-0">
                      <img
                        src={activeThemeObj?.thumbnail}
                        alt={activeThemeObj?.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end p-4">
                        <span className="text-[11px] font-bold text-white flex items-center gap-1.5">
                          <Laptop size={14} className="text-blue-400" />
                          Geliştirici: {activeThemeObj?.author}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Installed Themes Grid */}
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Package size={16} className="text-blue-500" />
                  Kütüphanedeki Diğer Temalar
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {themes.map((theme) => (
                    <div
                      key={theme.id}
                      className={cn(
                        'bg-white dark:bg-slate-900 rounded-2xl border overflow-hidden transition-all flex flex-col justify-between shadow-sm hover:shadow-md',
                        theme.active
                          ? 'border-blue-500 ring-2 ring-blue-500/20'
                          : 'border-slate-200 dark:border-slate-800'
                      )}
                    >
                      <div>
                        {/* Thumbnail */}
                        <div className="h-44 overflow-hidden relative group">
                          <img
                            src={theme.thumbnail}
                            alt={theme.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute top-3 left-3 flex gap-1.5">
                            {theme.active ? (
                              <span className="px-2.5 py-1 bg-emerald-600 text-white font-extrabold text-[10px] rounded-lg shadow-md flex items-center gap-1">
                                <CheckCircle2 size={12} />
                                Aktif Tema
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 bg-slate-900/80 backdrop-blur-md text-white font-bold text-[10px] rounded-lg border border-white/20">
                                v{theme.version}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Body */}
                        <div className="p-5 space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                              {theme.name}
                            </h4>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                            {theme.description}
                          </p>
                          <div className="text-[10px] font-bold text-slate-400 pt-1">
                            Yazar: <span className="text-slate-700 dark:text-slate-300">{theme.author}</span>
                          </div>
                        </div>
                      </div>

                      {/* Footer Actions */}
                      <div className="p-4 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                        {theme.active ? (
                          <button
                            onClick={() => setAppearanceSubTab('customizer')}
                            className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            <Sliders size={14} />
                            Özelleştir
                          </button>
                        ) : (
                          <>
                            <button
                              onClick={() => handleActivateTheme(theme.id)}
                              className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 font-extrabold text-xs rounded-xl transition-all cursor-pointer shadow-sm"
                            >
                              Etkinleştir
                            </button>
                            <button
                              onClick={() => {
                                handleActivateTheme(theme.id);
                                setAppearanceSubTab('customizer');
                              }}
                              className="px-3 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-300 font-bold text-xs rounded-xl transition-all cursor-pointer"
                            >
                              Önizle
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SUBTAB 2: THEME CUSTOMIZER */}
          {appearanceSubTab === 'customizer' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Customizer Controls Panel */}
              <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-5">
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3 space-y-1">
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                    <Sliders size={18} className="text-blue-500" />
                    WordPress Tema Özelleştirici
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Sitenin başlığı, vurgu renkleri ve özel CSS ayarlarını canlı olarak düzenleyin.
                  </p>
                </div>

                <div className="space-y-4 text-xs">
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 dark:text-slate-300 block">Site Başlığı (bloginfo('name'))</label>
                    <input
                      type="text"
                      value={customizerState.siteTitle}
                      onChange={(e) => setCustomizerState({ ...customizerState, siteTitle: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-medium text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 dark:text-slate-300 block">Slogan (bloginfo('description'))</label>
                    <input
                      type="text"
                      value={customizerState.tagline}
                      onChange={(e) => setCustomizerState({ ...customizerState, tagline: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-medium text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 dark:text-slate-300 block">Ana Vurgu Rengi</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={customizerState.primaryColor}
                        onChange={(e) => setCustomizerState({ ...customizerState, primaryColor: e.target.value })}
                        className="w-10 h-10 rounded-xl cursor-pointer border border-slate-200"
                      />
                      <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
                        {customizerState.primaryColor}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 dark:text-slate-300 block">Üst Menü Düzeni (Header Style)</label>
                    <select
                      value={customizerState.headerType}
                      onChange={(e) => setCustomizerState({ ...customizerState, headerType: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-medium text-slate-900 dark:text-slate-100"
                    >
                      <option value="sticky">Yapışkan Header (Sticky Navigation)</option>
                      <option value="centered">Ortalanmış Logo & Menü</option>
                      <option value="minimal">Minimal Şeffaf Header</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 dark:text-slate-300 block">Özel CSS (Additional CSS)</label>
                    <textarea
                      rows={5}
                      value={customizerState.customCss}
                      onChange={(e) => setCustomizerState({ ...customizerState, customCss: e.target.value })}
                      className="w-full p-3 font-mono text-[11px] bg-slate-950 text-emerald-400 rounded-xl border border-slate-800 focus:outline-none"
                    />
                  </div>

                  <button
                    onClick={() => {
                      onAddAuditLog('WordPress Tema ayarları kaydedildi', 'WordPress Customizer');
                      showToast('Tema özelleştirme ayarları kaydedildi!');
                    }}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-xl transition-all shadow-md shadow-blue-600/20 cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Check size={16} />
                    Özelleştirme Ayarlarını Kaydet
                  </button>
                </div>
              </div>

              {/* Live Preview Screen */}
              <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Eye size={14} className="text-emerald-500" />
                    Canlı WordPress Tema Önizleme
                  </span>
                  <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded text-[10px] font-mono font-bold">
                    100% Uyumlu Görünüm
                  </span>
                </div>

                {/* Simulated WP Page */}
                <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-950 shadow-inner">
                  {/* WP Header */}
                  <div className="bg-white dark:bg-slate-900 p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="font-extrabold text-sm" style={{ color: customizerState.primaryColor }}>
                        {customizerState.siteTitle}
                      </div>
                      <div className="text-[10px] text-slate-400">{customizerState.tagline}</div>
                    </div>
                    <div className="flex gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <span style={{ color: customizerState.primaryColor }}>Ana Sayfa</span>
                      <span>Makaleler</span>
                      <span>İletişim</span>
                    </div>
                  </div>

                  {/* WP Body Content */}
                  <div className="p-6 space-y-4">
                    <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="text-[10px] font-bold text-blue-500">ÖNE ÇIKAN POST</div>
                      <h4 className="font-black text-slate-900 dark:text-white text-base">
                        Global Dış Ticarette Tedarik Zinciri Optimizasyonu
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        WordPress teması dinamik olarak `the_content()` ve `the_excerpt()` fonksiyonları ile bu yazıyı render etmektedir.
                      </p>
                      <button
                        className="px-3 py-1.5 text-white rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
                        style={{ backgroundColor: customizerState.primaryColor }}
                      >
                        Devamını Oku →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUBTAB 3: TEMPLATE CODE EDITOR */}
          {appearanceSubTab === 'editor' && (
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="space-y-1">
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                    <Code size={18} className="text-blue-500" />
                    WordPress Tema Şablon Düzenleyici (PHP & CSS)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Aktif temanızın temel php ve css dosyalarını doğrudan tarayıcı üzerinden düzenleyin.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {/* File selector dropdown */}
                  <select
                    value={selectedThemeFile}
                    onChange={(e) => handleSelectThemeFile(e.target.value)}
                    className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-extrabold text-slate-900 dark:text-white focus:outline-none"
                  >
                    {Object.keys(themeFiles).map((fileName) => (
                      <option key={fileName} value={fileName}>
                        📄 {fileName}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={handleResetThemeFileCode}
                    className="px-3 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    Sıfırla
                  </button>

                  <button
                    onClick={handleSaveThemeFileCode}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-extrabold transition-all shadow-md shadow-blue-600/20 cursor-pointer flex items-center gap-1.5"
                  >
                    <Check size={14} />
                    Dosyayı Güncelle
                  </button>
                </div>
              </div>

              {/* Monospace Editor */}
              <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 font-mono text-xs">
                <div className="bg-slate-900 px-4 py-2 border-b border-slate-800 flex items-center justify-between text-slate-400 text-[11px]">
                  <span>Düzenlenen Dosya: <strong className="text-emerald-400">{selectedThemeFile}</strong></span>
                  <span>Satır Sayısı: {fileCodeContent.split('\n').length}</span>
                </div>
                <textarea
                  rows={20}
                  value={fileCodeContent}
                  onChange={(e) => setFileCodeContent(e.target.value)}
                  className="w-full p-4 bg-slate-950 text-slate-200 focus:outline-none font-mono text-xs leading-relaxed resize-y"
                  spellCheck={false}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 8: EKLENTİLER (WORDPRESS PLUGINS MODULE) */}
      {activeTab === 'plugins' && (
        <div className="space-y-6">
          {/* Plugin Header Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase">Yüklü Eklentiler</span>
              <div className="text-2xl font-black text-slate-900 dark:text-white">{plugins.length}</div>
              <span className="text-[10px] text-slate-400">WordPress eklenti kütüphanesi</span>
            </div>

            <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase">Aktif Eklentiler</span>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {plugins.filter((p) => p.active).length}
              </div>
              <span className="text-[10px] text-emerald-500 font-bold">● Çalışıyor & Entegre</span>
            </div>

            <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase">Pasif Eklentiler</span>
              <div className="text-2xl font-black text-slate-500">
                {plugins.filter((p) => !p.active).length}
              </div>
              <span className="text-[10px] text-slate-400">Devre dışı bırakıldı</span>
            </div>

            <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase">WordPress API Uyum</span>
              <div className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                WP Core 6.4 Ready
              </div>
              <span className="text-[10px] text-emerald-500 font-bold">● Hook & Filter Desteği</span>
            </div>
          </div>

          {/* Action & Filter Bar */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={pluginSearch}
                  onChange={(e) => setPluginSearch(e.target.value)}
                  placeholder="Eklenti ara..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none"
                />
              </div>

              <select
                value={pluginCategoryFilter}
                onChange={(e) => setPluginCategoryFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none"
              >
                <option value="all">Tüm Kategoriler</option>
                <option value="SEO & İndeksleme">SEO & İndeksleme</option>
                <option value="Sayfa Düzenleyici">Sayfa Düzenleyici</option>
                <option value="Performans & Hız">Performans & Hız</option>
                <option value="Formlar">Formlar</option>
                <option value="Güvenlik">Güvenlik</option>
                <option value="Entegrasyon">Entegrasyon</option>
              </select>
            </div>

            <button
              onClick={() => setUploadPluginModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-extrabold transition-all shadow-md shadow-blue-600/20 cursor-pointer w-full md:w-auto justify-center"
            >
              <Upload size={15} />
              Yeni Eklenti Yükle (.zip)
            </button>
          </div>

          {/* Plugin Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {plugins
              .filter((p) => {
                if (pluginCategoryFilter !== 'all' && p.category !== pluginCategoryFilter) return false;
                if (pluginSearch) {
                  const q = pluginSearch.toLowerCase();
                  return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
                }
                return true;
              })
              .map((plugin) => (
                <div
                  key={plugin.id}
                  className={cn(
                    'bg-white dark:bg-slate-900 rounded-2xl p-6 border transition-all flex flex-col justify-between space-y-4 shadow-sm hover:shadow-md',
                    plugin.active
                      ? 'border-slate-200 dark:border-slate-800'
                      : 'border-slate-200/60 dark:border-slate-800/60 opacity-80'
                  )}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xl shadow-inner">
                          {plugin.icon}
                        </span>
                        <div>
                          <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                            {plugin.name}
                          </h4>
                          <span className="text-[10px] font-mono text-slate-400">
                            v{plugin.version} • {plugin.author}
                          </span>
                        </div>
                      </div>

                      {/* Active Status Badge */}
                      <button
                        onClick={() => handleTogglePluginActive(plugin.id)}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition-all cursor-pointer flex items-center gap-1',
                          plugin.active
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                        )}
                      >
                        <Power size={11} />
                        {plugin.active ? 'Aktif' : 'Pasif'}
                      </button>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-3">
                      {plugin.description}
                    </p>

                    <span className="inline-block px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded text-[10px] font-semibold">
                      {plugin.category}
                    </span>
                  </div>

                  {/* Plugin Actions */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleTogglePluginActive(plugin.id)}
                        className={cn(
                          'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
                          plugin.active
                            ? 'bg-amber-500/10 text-amber-600 hover:bg-amber-500/20'
                            : 'bg-emerald-600 text-white hover:bg-emerald-500'
                        )}
                      >
                        {plugin.active ? 'Devre Dışı Bırak' : 'Etkinleştir'}
                      </button>

                      {plugin.hasSettings && plugin.active && (
                        <button
                          onClick={() => setActivePluginSettings(plugin)}
                          className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <Settings size={13} />
                          Ayarlar
                        </button>
                      )}
                    </div>

                    <button
                      onClick={() => handleDeletePlugin(plugin.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                      title="Eklentiyi Sil"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB 8: SQLITE STORAGE & BACKUPS */}
      {activeTab === 'database' && <DatabaseModuleView />}
      {uploadThemeModalOpen && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Upload size={16} className="text-blue-500" />
                WordPress Tema .ZIP Arşivi Yükle
              </h3>
              <button
                onClick={() => setUploadThemeModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-2 bg-slate-50 dark:bg-slate-950">
                <FilePlus size={32} className="mx-auto text-blue-500" />
                <div className="font-bold text-slate-700 dark:text-slate-300">
                  Tema .zip Paketini Buraya Sürükleyin
                </div>
                <div className="text-[10px] text-slate-400">
                  WordPress standartlarında `style.css` ve `index.php` içeren sıkıştırılmış tema dosyası.
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300 block">
                  Tema Paket Adı veya Dosya Adı
                </label>
                <input
                  type="text"
                  value={newThemeZipName}
                  onChange={(e) => setNewThemeZipName(e.target.value)}
                  placeholder="Örn: MyCustomWordPressTheme.zip"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-medium text-slate-900 dark:text-slate-100"
                />
              </div>

              <button
                onClick={handleUploadThemeZip}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl transition-all shadow-md shadow-emerald-600/20 cursor-pointer flex items-center justify-center gap-2"
              >
                <Upload size={16} />
                Tema Paketini Yükle & Çıkar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* UPLOAD PLUGIN MODAL */}
      {uploadPluginModalOpen && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Puzzle size={16} className="text-blue-500" />
                WordPress Eklentisi .ZIP Yükle
              </h3>
              <button
                onClick={() => setUploadPluginModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-2 bg-slate-50 dark:bg-slate-950">
                <Package size={32} className="mx-auto text-emerald-500" />
                <div className="font-bold text-slate-700 dark:text-slate-300">
                  Eklenti .zip Paketini Seçin
                </div>
                <div className="text-[10px] text-slate-400">
                  WordPress eklenti başlığı (`Plugin Name:`) içeren PHP paketleri desteklenir.
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300 block">
                  Eklenti Adı / Dosya Adı
                </label>
                <input
                  type="text"
                  value={newPluginZipName}
                  onChange={(e) => setNewPluginZipName(e.target.value)}
                  placeholder="Örn: wp-custom-plugin.zip"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-medium text-slate-900 dark:text-slate-100"
                />
              </div>

              <button
                onClick={handleUploadPluginZip}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-xl transition-all shadow-md shadow-blue-600/20 cursor-pointer flex items-center justify-center gap-2"
              >
                <Upload size={16} />
                Eklenti Paketini Yükle ve Etkinleştir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PLUGIN SETTINGS MODAL */}
      {activePluginSettings && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-xl">{activePluginSettings.icon}</span>
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  {activePluginSettings.name} Ayarları
                </h3>
              </div>
              <button
                onClick={() => setActivePluginSettings(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="font-bold text-slate-800 dark:text-slate-200">Eklenti Durumu: Aktif</div>
                <div className="text-[11px] text-slate-500">Kategori: {activePluginSettings.category} • Versiyon: v{activePluginSettings.version}</div>
              </div>

              <div className="space-y-2">
                <label className="font-bold text-slate-700 dark:text-slate-300 block">Eklenti Çalışma Modu</label>
                <select className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-medium text-slate-900 dark:text-slate-100">
                  <option>Tam Performans / Otomatik Senkronizasyon</option>
                  <option>Sadece Okuma Modu</option>
                  <option>Geliştirici / Debug Modu</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input type="checkbox" id="wp_hook" defaultChecked className="w-4 h-4 rounded text-blue-600" />
                <label htmlFor="wp_hook" className="font-bold text-slate-700 dark:text-slate-300">
                  WordPress wp_head() & wp_footer() hook entegrasyonu aktif kalsın
                </label>
              </div>

              <button
                onClick={() => {
                  setActivePluginSettings(null);
                  showToast(`${activePluginSettings.name} ayarları güncellendi.`);
                }}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-xl transition-all cursor-pointer mt-2"
              >
                Kaydet ve Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MEDIA PICKER MODAL */}
      {showMediaPicker && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <ImageIcon className="text-blue-600 dark:text-blue-400" size={20} />
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  Medya & Görsel Ekle {mediaPickerTarget === 'content' ? '(Makale İçeriğine)' : '(Öne Çıkan Görsele)'}
                </h3>
              </div>
              <button
                onClick={() => setShowMediaPicker(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Tab Navigation inside Modal */}
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
              <button
                type="button"
                onClick={() => setMediaPickerTab('library')}
                className={cn(
                  "flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                  mediaPickerTab === 'library'
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <ImageIcon size={14} />
                Medya Kütüphanesi ({media.length})
              </button>

              <button
                type="button"
                onClick={() => setMediaPickerTab('url')}
                className={cn(
                  "flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                  mediaPickerTab === 'url'
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <LinkIcon size={14} />
                Görsel URL Yapıştırın
              </button>
            </div>

            {/* TAB 1: Media Library */}
            {mediaPickerTab === 'library' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Kütüphanenizde kayıtlı görsellerden birine tıklayarak {mediaPickerTarget === 'content' ? 'makale içeriğine' : 'öne çıkan görsele'} ekleyin:
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-h-80 overflow-y-auto p-1">
                  {media.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => handleApplyImage(m.url)}
                      className="group relative h-28 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 cursor-pointer hover:border-blue-500 hover:ring-2 hover:ring-blue-500/30 transition-all"
                    >
                      <img src={m.url} alt={m.name || ''} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-blue-600/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white font-bold text-xs gap-1 p-2 text-center">
                        <PlusCircle size={18} />
                        <span>Seç ve Ekle</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 2: Direct URL Input */}
            {mediaPickerTab === 'url' && (
              <div className="space-y-4 py-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Harici Görsel Bağlantısı (URL)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="https://images.unsplash.com/... veya https://example.com/image.jpg"
                      value={customImageUrl}
                      onChange={(e) => setCustomImageUrl(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                    />
                    {customImageUrl && (
                      <button
                        type="button"
                        onClick={() => setCustomImageUrl('')}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    İnternetten herhangi bir görsel bağlantısını yapıştırarak doğrudan {mediaPickerTarget === 'content' ? 'makalenize' : 'öne çıkan görsele'} ekleyebilirsiniz.
                  </p>
                </div>

                {/* Live Preview */}
                {customImageUrl.trim() && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Canlı Önizleme:</span>
                    <div className="h-36 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 flex items-center justify-center p-2">
                      <img
                        src={customImageUrl}
                        alt="URL Önizleme"
                        className="max-h-full max-w-full object-contain rounded-lg"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowMediaPicker(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                  >
                    İptal
                  </button>
                  <button
                    type="button"
                    disabled={!customImageUrl.trim()}
                    onClick={() => handleApplyImage(customImageUrl)}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-extrabold rounded-xl shadow-md shadow-blue-600/20 cursor-pointer flex items-center gap-1.5 transition-all"
                  >
                    <Check size={14} />
                    Görseli Kullan & Ekle
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Legacy installer removed: SQLite schema is initialized on the server. */}
      

      {/* Legacy PHP preview removed: /blog uses the shared SQLite source. */}
      

      {/* Category Edit Modal (Iframe Safe & Responsive) */}
      {editingModalCategory && (
        <div
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingModalCategory(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150 relative max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
                  <FolderTree size={20} />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Kategoriyi Düzenle</h3>
                  <p className="text-xs text-slate-500">Kategori bilgileri ve tema rengini güncelleyin</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingModalCategory(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-500 dark:text-slate-400">Kategori Adı *</label>
                <input
                  type="text"
                  value={modalCatName}
                  onChange={(e) => {
                    setModalCatName(e.target.value);
                    if (!modalCatSlug) {
                      setModalCatSlug(slugify(e.target.value));
                    }
                  }}
                  placeholder="Kategori Adı"
                  className="w-full mt-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-500 dark:text-slate-400">Slug (URL)</label>
                <input
                  type="text"
                  value={modalCatSlug}
                  onChange={(e) => setModalCatSlug(e.target.value)}
                  placeholder="kategori-slug"
                  className="w-full mt-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 font-mono text-[11px] focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-500 dark:text-slate-400">Açıklama</label>
                <textarea
                  rows={3}
                  value={modalCatDesc}
                  onChange={(e) => setModalCatDesc(e.target.value)}
                  placeholder="Kategori hakkında kısa açıklama..."
                  className="w-full mt-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-500 dark:text-slate-400">Simge / Emoji</label>
                  <input
                    type="text"
                    value={modalCatIcon}
                    onChange={(e) => setModalCatIcon(e.target.value)}
                    placeholder="📁"
                    className="w-full mt-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-center text-lg focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-500 dark:text-slate-400">Hızlı Simgeler</label>
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    {['📁', '🚀', '💡', '🌱', '⚡', '📊', '🌐', '🛡️'].map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setModalCatIcon(em)}
                        className={`w-7 h-7 flex items-center justify-center rounded-lg border text-sm transition-all cursor-pointer ${
                          modalCatIcon === em
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-500 dark:text-slate-400">Renk Teması</label>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  {[
                    { label: 'Mavi', value: 'bg-blue-500/10 text-blue-400 border-blue-500/20', dot: 'bg-blue-500' },
                    { label: 'Mor', value: 'bg-violet-500/10 text-violet-400 border-violet-500/20', dot: 'bg-violet-500' },
                    { label: 'Zümrüt', value: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', dot: 'bg-emerald-500' },
                    { label: 'Turuncu', value: 'bg-orange-500/10 text-orange-400 border-orange-500/20', dot: 'bg-orange-500' },
                    { label: 'Gök Mavi', value: 'bg-sky-500/10 text-sky-400 border-sky-500/20', dot: 'bg-sky-500' },
                    { label: 'Pembe', value: 'bg-pink-500/10 text-pink-400 border-pink-500/20', dot: 'bg-pink-500' },
                    { label: 'Amber', value: 'bg-amber-500/10 text-amber-400 border-amber-500/20', dot: 'bg-amber-500' },
                    { label: 'Kırmızı', value: 'bg-rose-500/10 text-rose-400 border-rose-500/20', dot: 'bg-rose-500' },
                  ].map((colorPreset) => (
                    <button
                      key={colorPreset.label}
                      type="button"
                      onClick={() => setModalCatColor(colorPreset.value)}
                      title={colorPreset.label}
                      className={`w-6 h-6 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                        colorPreset.dot
                      } ${
                        modalCatColor === colorPreset.value
                          ? 'ring-2 ring-offset-2 ring-blue-500 scale-110'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      {modalCatColor === colorPreset.value && <Check size={12} className="text-white" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingModalCategory(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  onClick={handleSaveModalCategory}
                  className="px-5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-lg shadow-blue-600/20 transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Check size={14} />
                  Değişiklikleri Kaydet
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Category Delete Confirmation Modal (Iframe Safe) */}
      {categoryToDelete && (
        <div
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCategoryToDelete(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setCategoryToDelete(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-3 bg-rose-500/10 rounded-xl">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Kategoriyi Sil</h3>
                <p className="text-xs text-slate-500">Bu işlem kategoriyi siteden ve veritabanından kaldırır</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong className="text-slate-900 dark:text-white font-bold">{categoryToDelete.icon || '📁'} {categoryToDelete.name}</strong> ({categoryToDelete.slug}) kategorisini silmek istediğinize emin misiniz?
            </p>
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[11px] text-amber-600 dark:text-amber-400">
              Bu kategoriyle ilişkili {posts.filter((p) => (p.category || '').toLowerCase() === categoryToDelete.name.toLowerCase() && p.status !== 'trash').length} adet makale bulunmaktadır.
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCategoryToDelete(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCategory}
                className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-xl shadow-lg shadow-rose-600/20 transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 size={14} />
                Evet, Kategoriyi Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
