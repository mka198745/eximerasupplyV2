import React, { useState } from 'react';
import { ArrowLeft, Check, Share2, X, Calendar, Clock, Eye, Tag as TagIcon, ThumbsUp, MessageSquare, Send } from 'lucide-react';
import { cn } from '../../utils/cn';
import { BlogPost, BlogComment } from '../../wxm/types';
import { categoryColors } from './categoryColors';
import { FormattedArticleContent } from './FormattedArticleContent';

interface BlogDetailModalProps {
  activePost: BlogPost;
  onClose: () => void;
  onLike: (postId: string) => void;
  comments: BlogComment[];
  onAddComment: (newComment: BlogComment) => void;
  t: (text: string) => string;
}

export function BlogDetailModal({
  activePost,
  onClose,
  onLike,
  comments,
  onAddComment,
  t,
}: BlogDetailModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [commentName, setCommentName] = useState('');
  const [commentEmail, setCommentEmail] = useState('');
  const [commentText, setCommentText] = useState('');
  const [commentSuccess, setCommentSuccess] = useState(false);

  const activePostComments = comments.filter(
    (c) => c.postId === activePost.id && (c.status === 'approved' || !c.status)
  );

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentName.trim() || !commentText.trim()) return;

    const newComment: BlogComment = {
      id: `comm-${Date.now()}`,
      postId: activePost.id,
      postTitle: activePost.title,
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
    setTimeout(() => setCommentSuccess(false), 4000);
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 md:p-8 bg-slate-950/80 backdrop-blur-xl animate-fadeIn">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-[#0B132B] border border-white/15 rounded-3xl shadow-2xl overflow-y-auto flex flex-col scrollbar-thin scrollbar-thumb-blue-600">
        {/* Modal Header */}
        <div className="sticky top-0 z-20 flex items-center justify-between p-4 md:p-6 bg-[#0B132B]/95 backdrop-blur-md border-b border-white/10">
          <button
            onClick={onClose}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-all cursor-pointer"
          >
            <ArrowLeft size={16} />
            {t('Tüm Yazılara Dön')}
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                navigator.clipboard.writeText(window.location.href);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2000);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-all cursor-pointer"
            >
              {copiedLink ? <Check size={14} className="text-emerald-400" /> : <Share2 size={14} />}
              <span>{copiedLink ? 'Kopyalandı' : 'Paylaş'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Modal Hero Banner */}
        <div className="p-6 md:p-10 space-y-6 border-b border-white/10 bg-gradient-to-b from-blue-950/30 via-transparent to-transparent">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className={cn('px-3 py-1 rounded-full text-xs font-bold border', categoryColors[activePost.category] || 'text-blue-400 bg-blue-500/10 border-blue-500/20')}>
              {activePost.category}
            </span>
            <span className="text-slate-400 flex items-center gap-1">
              <Calendar size={13} /> {activePost.publishedAt}
            </span>
            <span className="text-slate-400 flex items-center gap-1">
              <Clock size={13} /> {activePost.readTime}
            </span>
            <span className="text-slate-400 flex items-center gap-1 font-mono">
              <Eye size={13} /> {activePost.views} Okunma
            </span>
          </div>

          <h1 className="text-2xl md:text-4xl font-extrabold text-white leading-tight">
            {activePost.title}
          </h1>

          {/* Author profile bar */}
          <div className="flex items-center gap-4 pt-2">
            {activePost.authorAvatar ? (
              <img src={activePost.authorAvatar} alt="" className="w-12 h-12 rounded-full object-cover border-2 border-blue-500/40" />
            ) : (
              <div className="w-12 h-12 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-lg">
                {activePost.author.charAt(0)}
              </div>
            )}
            <div>
              <div className="font-bold text-white text-sm md:text-base">{activePost.author}</div>
              <div className="text-xs text-blue-300">{activePost.authorRole}</div>
            </div>
          </div>

          {/* Featured Image */}
          {activePost.featuredImage && (
            <div className="rounded-2xl overflow-hidden border border-white/10 shadow-2xl mt-4">
              <img src={activePost.featuredImage} alt={activePost.title} className="w-full max-h-96 object-cover" />
            </div>
          )}
        </div>

        {/* Main Article Body Content */}
        <div className="p-6 md:p-10 space-y-8">
          <FormattedArticleContent content={activePost.content} />

          {/* Tags */}
          {activePost.tags && activePost.tags.length > 0 && (
            <div className="pt-6 border-t border-white/10 flex flex-wrap items-center gap-2">
              <TagIcon size={14} className="text-slate-400 mr-1" />
              {activePost.tags.map((tTag, idx) => (
                <span key={idx} className="px-2.5 py-1 bg-white/5 border border-white/10 text-slate-300 rounded-lg text-xs font-mono">
                  #{tTag}
                </span>
              ))}
            </div>
          )}

          {/* Like Section */}
          <div className="p-4 bg-white/[0.03] border border-white/10 rounded-2xl flex items-center justify-between">
            <div className="text-xs text-slate-300">
              Bu makaleyi faydalı buldunuz mu?
            </div>
            <button
              onClick={() => onLike(activePost.id)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer active:scale-95"
            >
              <ThumbsUp size={14} />
              <span>Beğen ({activePost.likes || 0})</span>
            </button>
          </div>

          {/* Comments Section */}
          <div className="pt-8 border-t border-white/10 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <MessageSquare size={18} className="text-blue-400" />
                Yorumlar ({activePostComments.length})
              </h3>
            </div>

            {/* Visitor Comment Form */}
            <form onSubmit={handleCommentSubmit} className="p-5 bg-white/[0.02] border border-white/10 rounded-2xl space-y-4">
              <span className="text-xs font-bold text-slate-300 block">Düşüncelerinizi Paylaşın</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Adınız Soyadınız *"
                  value={commentName}
                  onChange={(e) => setCommentName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/10 rounded-xl text-white focus:outline-none focus:border-blue-500"
                />
                <input
                  type="email"
                  placeholder="E-posta Adresiniz (İsteğe Bağlı)"
                  value={commentEmail}
                  onChange={(e) => setCommentEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/10 rounded-xl text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <textarea
                rows={3}
                required
                placeholder="Yorumunuzu yazın..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                className="w-full p-3 text-xs bg-slate-900 border border-white/10 rounded-xl text-white focus:outline-none focus:border-blue-500"
              />

              {commentSuccess && (
                <div className="p-3 bg-emerald-500/20 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs flex items-center gap-2">
                  <Check size={16} /> Yorumunuz başarıyla yayınlandı ve yönetim paneline iletildi!
                </div>
              )}

              <button
                type="submit"
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md shadow-blue-600/20"
              >
                <Send size={14} /> Yorum Gönder
              </button>
            </form>

            {/* List of Approved Comments */}
            <div className="space-y-3">
              {activePostComments.length === 0 ? (
                <p className="text-xs text-slate-500 italic">Henüz bu makaleye yorum yapılmamış. İlk yorumu siz yapın!</p>
              ) : (
                activePostComments.map((comm) => (
                  <div key={comm.id} className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-blue-500/20 text-blue-300 font-bold flex items-center justify-center text-xs">
                          {comm.authorName.charAt(0)}
                        </div>
                        <span className="font-bold text-xs text-slate-200">{comm.authorName}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono">{comm.createdAt}</span>
                    </div>
                    <p className="text-xs text-slate-300 pl-9 leading-relaxed">{comm.content}</p>

                    {/* Admin reply if present */}
                    {comm.reply && (
                      <div className="ml-9 mt-2 p-3 bg-blue-950/40 border border-blue-800/40 rounded-xl text-xs space-y-1">
                        <div className="font-bold text-blue-300 text-[11px] flex items-center gap-1">
                          <span>EXIMERA Editörü Yanıtı:</span>
                        </div>
                        <p className="text-slate-200 text-[11px]">{comm.reply}</p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
