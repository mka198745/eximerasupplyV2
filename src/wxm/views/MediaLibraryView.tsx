import { useState } from 'react';
import { MediaItem } from '../types';
import {
  Image,
  FolderOpen,
  Search,
  Upload,
  Sliders,
  Sparkles,
  Download,
  Trash2,
  FileText,
  Video
} from 'lucide-react';

interface MediaLibraryViewProps {
  media: MediaItem[];
  onUploadMedia: (item: MediaItem) => void;
  onDeleteMedia: (id: string) => void;
}

export function MediaLibraryView({ media, onUploadMedia, onDeleteMedia }: MediaLibraryViewProps) {
  const [activeFolder, setActiveFolder] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [compressionRatio, setCompressionRatio] = useState(85);
  const [webpConvert, setWebpConvert] = useState(true);

  // List unique folders
  const folders = ['All', ...Array.from(new Set(media.map((m) => m.folder)))];

  // Filtering
  const filteredMedia = media.filter((m) => {
    const matchesFolder = activeFolder === 'All' || m.folder === activeFolder;
    const matchesSearch =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesFolder && matchesSearch;
  });

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    // Simulate drop upload
    const mockNewItem: MediaItem = {
      id: `med-${Date.now()}`,
      name: 'dropped_sourcing_audits_asset',
      url: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&q=80&w=400',
      size: `${(Math.random() * 500 + 100).toFixed(0)} KB`,
      dimensions: '1024x768',
      type: 'image',
      extension: 'webp',
      folder: activeFolder === 'All' ? 'General' : activeFolder,
      tags: ['audit', 'sourcing', 'optimization'],
      createdAt: '2026-07-07 05:15'
    };
    onUploadMedia(mockNewItem);
  };

  return (
    <div className="space-y-8 select-none">
      {/* Visual Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight font-sans">
            Görsel Medya Kütüphanesi
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Sayfa görsellerini, yasal PDF belgelerini ve yerel SVG ikonlarını saklayın ve otomatik WebP formatına dönüştürün.
          </p>
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Dosya adı, etiket ara..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-4 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-slate-800 dark:text-slate-200 w-48"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Side: Directory Structure & File Grid */}
        <div className="lg:col-span-8 space-y-6">
          {/* Folders row */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin">
            {folders.map((f) => (
              <button
                key={f}
                onClick={() => setActiveFolder(f)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border cursor-pointer transition-all ${activeFolder === f ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-850 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-950'}`}
              >
                <FolderOpen size={12} />
                {f === 'All' ? 'Tümü' : f === 'General' ? 'Genel' : f === 'Products' ? 'Ürünler' : f === 'Brand' ? 'Marka' : f}
              </button>
            ))}
          </div>

          {/* Media Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {filteredMedia.map((m) => {
              const isImage = m.type === 'image';
              return (
                <div
                  key={m.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl overflow-hidden shadow-sm group flex flex-col justify-between h-[180px] hover:border-slate-300 dark:hover:border-slate-750 transition-all"
                >
                  {/* Thumbnail area */}
                  <div className="bg-slate-100 dark:bg-slate-950 h-28 relative flex items-center justify-center overflow-hidden flex-shrink-0">
                    {isImage ? (
                      <img
                        src={m.url}
                        alt={m.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : m.type === 'video' ? (
                      <Video size={24} className="text-slate-400" />
                    ) : (
                      <FileText size={24} className="text-slate-400" />
                    )}

                    <div className="absolute top-1.5 right-1.5 text-[8px] font-mono font-bold bg-black/60 text-white px-1.5 py-0.5 rounded uppercase">
                      {m.extension}
                    </div>
                  </div>

                  {/* File Metadata */}
                  <div className="p-3 min-w-0">
                    <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200 block truncate leading-none">
                      {m.name === 'dropped_sourcing_audits_asset' ? 'surdurulebilir_tedarik_analizi' : m.name === 'eximera_sourcing_concept' ? 'eximera_tedarik_konsept' : m.name === 'certified_vendors_grid' ? 'onayli_tedarikciler_tablosu' : m.name === 'global_freight_routes' ? 'kuresel_nakliye_rotalari' : m.name}
                    </span>
                    <div className="flex justify-between items-center text-[8px] text-slate-400 font-mono mt-1.5 leading-none">
                      <span>{m.size}</span>
                      <button
                        onClick={() => onDeleteMedia(m.id)}
                        className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <Trash2 size={10} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Optimizations Upload Area */}
        <div className="lg:col-span-4 space-y-6">
          {/* Upload Drop Zone */}
          <div
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className="p-8 border-2 border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-2xl flex flex-col items-center justify-center text-center space-y-3 cursor-pointer hover:border-blue-500 transition-colors h-[210px]"
          >
            <div className="p-3.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-full">
              <Upload size={18} />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">Medya Dosyalarını Sürükleyin</span>
              <p className="text-[10px] text-slate-400 max-w-[180px] leading-relaxed mt-1">PNG, WebP, JPG, SVG ve PDF dosyalarını (maksimum 20MB) destekler.</p>
            </div>
          </div>

          {/* Compressor Engine panel */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/60 rounded-2xl shadow-sm space-y-5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <Sliders size={16} className="text-blue-500" />
              Yükleme & Optimizasyon Ayarları
            </h3>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-900">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Görselleri WebP'ye Dönüştür</span>
                <input
                  type="checkbox"
                  checked={webpConvert}
                  onChange={(e) => setWebpConvert(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 outline-none cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                  <span>Sıkıştırma Kalitesi</span>
                  <span className="text-blue-500 font-mono">{compressionRatio}%</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="100"
                  value={compressionRatio}
                  onChange={(e) => setCompressionRatio(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer"
                />
                <span className="text-[9px] text-slate-400 block leading-none">Dosya boyutu ve yükleme hızı dengesini optimize eder.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
