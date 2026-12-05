import { useState } from 'react';
import { PageConfig, AnalyticsConfig } from '../types';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import {
  BarChart3,
  TrendingUp,
  Users,
  Eye,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Globe,
  Smartphone,
  Laptop,
  Tablet,
  Search,
  Zap,
  Gauge,
  Activity,
  Layers,
  Award,
  RefreshCw,
  Target,
  Download,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Filter,
  MousePointerClick,
  FileText,
  Share2
} from 'lucide-react';

interface AnalyticsModuleViewProps {
  pages: PageConfig[];
  analytics?: AnalyticsConfig;
}

export function AnalyticsModuleView({ pages, analytics }: AnalyticsModuleViewProps) {
  const [activeTab, setActiveTab] = useState<'traffic' | 'search_console' | 'vitals' | 'competitor' | 'conversions'>('traffic');
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | 'live'>('30d');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Competitor state
  const [competitorUrl1, setCompetitorUrl1] = useState('https://globaltrade-rival.com');
  const [competitorUrl2, setCompetitorUrl2] = useState('https://b2b-export-leader.cn');
  const [targetKeyword, setTargetKeyword] = useState('küresel dış ticaret & endüstriyel tedarik');
  const [isComparing, setIsComparing] = useState(false);
  const [scanProgress, setScanProgress] = useState(100);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleRunCompetitorScan = () => {
    setIsComparing(true);
    setScanProgress(15);
    const interval = setInterval(() => {
      setScanProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsComparing(false);
          showToast('Google SERP & Rakip Analitiği Başarıyla Güncellendi!');
          return 100;
        }
        return prev + 25;
      });
    }, 200);
  };

  // Mock Traffic Data over time
  const trafficData = [
    { date: '1 Tem', views: 3200, visitors: 1100, organic: 1800, direct: 800, social: 400, referral: 200 },
    { date: '5 Tem', views: 3800, visitors: 1350, organic: 2100, direct: 950, social: 500, referral: 250 },
    { date: '10 Tem', views: 4200, visitors: 1500, organic: 2400, direct: 1100, social: 450, referral: 250 },
    { date: '15 Tem', views: 4900, visitors: 1850, organic: 2900, direct: 1200, social: 550, referral: 250 },
    { date: '20 Tem', views: 5400, visitors: 2100, organic: 3200, direct: 1350, social: 600, referral: 250 },
    { date: '25 Tem', views: 6100, visitors: 2400, organic: 3700, direct: 1500, social: 650, referral: 250 },
    { date: '30 Tem', views: 6800, visitors: 2750, organic: 4200, direct: 1650, social: 700, referral: 250 }
  ];

  // Search Console Click / Impression Data
  const searchConsoleData = [
    { date: '1 Tem', clicks: 420, impressions: 5800, ctr: 7.2, position: 3.8 },
    { date: '5 Tem', clicks: 490, impressions: 6200, ctr: 7.9, position: 3.5 },
    { date: '10 Tem', clicks: 540, impressions: 6900, ctr: 7.8, position: 3.4 },
    { date: '15 Tem', clicks: 610, impressions: 7400, ctr: 8.2, position: 3.1 },
    { date: '20 Tem', clicks: 680, impressions: 8100, ctr: 8.4, position: 2.9 },
    { date: '25 Tem', clicks: 760, impressions: 8900, ctr: 8.5, position: 2.8 },
    { date: '30 Tem', clicks: 840, impressions: 9600, ctr: 8.7, position: 2.6 }
  ];

  // Source Distribution Pie
  const sourcePieData = [
    { name: 'Google Organik', value: 58, color: '#3b82f6' },
    { name: 'Doğrudan (Direct)', value: 22, color: '#10b981' },
    { name: 'Sosyal Medya', value: 12, color: '#8b5cf6' },
    { name: 'Referans (Referral)', value: 8, color: '#f59e0b' }
  ];

  // Device Breakdown
  const deviceData = [
    { name: 'Masaüstü (Desktop)', percentage: 64, count: '27,424', icon: Laptop, color: 'bg-blue-500' },
    { name: 'Mobil (Mobile)', percentage: 31, count: '13,283', icon: Smartphone, color: 'bg-emerald-500' },
    { name: 'Tablet', percentage: 5, count: '2,143', icon: Tablet, color: 'bg-purple-500' }
  ];

  // Top Search Queries
  const topQueries = [
    { query: 'küresel dış ticaret portalı', clicks: 1420, impressions: 12400, ctr: '11.5%', pos: 1.2, change: '+2' },
    { query: 'b2b ihracat tedarik platformu', clicks: 980, impressions: 9800, ctr: '10.0%', pos: 1.8, change: '+1' },
    { query: 'endüstriyel ham madde ihracatı', clicks: 750, impressions: 8200, ctr: '9.1%', pos: 2.4, change: '0' },
    { query: 'uluslararası lojistik çözümleri', clicks: 610, impressions: 7100, ctr: '8.5%', pos: 3.1, change: '+3' },
    { query: 'kimyasal hammadde tedarikçileri', clicks: 490, impressions: 6300, ctr: '7.7%', pos: 3.8, change: '+1' }
  ];

  // Top Pages
  const topPagesData = pages.map((p, idx) => ({
    id: p.id,
    title: p.title,
    url: p.slug === 'home' ? '/' : `/${p.slug}`,
    views: [42100, 18500, 12400, 9200, 6800, 4500][idx] || 3100,
    uniqueVisitors: [16800, 7400, 5200, 3900, 2800, 1900][idx] || 1200,
    avgTime: ['4d 12sn', '3d 45sn', '2d 58sn', '2d 15sn', '1d 40sn', '1d 10sn'][idx] || '2d 00sn',
    bounceRate: ['22.4%', '28.1%', '31.5%', '34.2%', '38.0%', '42.1%'][idx] || '30.0%'
  }));

  return (
    <div className="space-y-6 text-slate-800 dark:text-slate-100">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 bg-slate-900 text-white rounded-xl shadow-2xl border border-blue-500/40 text-xs font-bold flex items-center gap-2 animate-bounce">
          <CheckCircle2 size={16} className="text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Panel */}
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-blue-500/15 text-blue-500 border border-blue-500/20 flex items-center gap-1">
                <BarChart3 size={12} />
                Gerçek Zamanlı Analitik Paneli
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-500 font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Canlı Veri Akışı
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
              Ziyaretçi Trafiği, SERP Performansı & Analitik Raporlama
            </h2>
            <p className="text-xs text-slate-500 max-w-2xl">
              Web sitenizin ziyaretçi istatistiklerini, arama motoru tıklama verilerini, rakip kıyaslamalarını ve kullanıcı dönüşümlerini tek bir ekrandan inceleyin.
            </p>
          </div>

          {/* Time Filter & Refresh Toolbar */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold">
              <button
                onClick={() => setTimeRange('7d')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  timeRange === '7d' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                7 Gün
              </button>
              <button
                onClick={() => setTimeRange('30d')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  timeRange === '30d' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                30 Gün
              </button>
              <button
                onClick={() => setTimeRange('90d')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  timeRange === '90d' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                90 Gün
              </button>
              <button
                onClick={() => setTimeRange('live')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                  timeRange === 'live' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                Canlı
              </button>
            </div>

            <button
              onClick={() => showToast('Analitik verileri canlı olarak yenilendi!')}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-all cursor-pointer"
              title="Verileri Yenile"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>

        {/* Top Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] font-bold uppercase tracking-wider">Toplam Ziyaretçi</span>
              <Users size={16} className="text-blue-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">42,850</div>
            <span className="text-[10px] text-emerald-500 font-bold flex items-center gap-0.5">
              <ArrowUpRight size={12} /> +18.4% Önceki Döneme Göre
            </span>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] font-bold uppercase tracking-wider">Sayfa Gösterimi</span>
              <Eye size={16} className="text-emerald-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">128,400</div>
            <span className="text-[10px] text-emerald-500 font-bold flex items-center gap-0.5">
              <ArrowUpRight size={12} /> +22.1% Artış
            </span>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] font-bold uppercase tracking-wider">Ortalama Oturum</span>
              <Clock size={16} className="text-purple-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">3d 42sn</div>
            <span className="text-[10px] text-emerald-500 font-bold flex items-center gap-0.5">
              <ArrowUpRight size={12} /> +12% Kaliteli Süre
            </span>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] font-bold uppercase tracking-wider">Hemen Çıkma Oranı</span>
              <Activity size={16} className="text-amber-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">%28.4</div>
            <span className="text-[10px] text-emerald-500 font-bold flex items-center gap-0.5">
              <ArrowDownRight size={12} /> -4.2% İyileşme
            </span>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="p-2 bg-slate-100/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-wrap items-center gap-2 shadow-sm">
        <button
          onClick={() => setActiveTab('traffic')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'traffic'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <TrendingUp size={15} className={activeTab === 'traffic' ? 'text-white' : 'text-blue-500'} />
          Trafik & Ziyaretçi Analizi
        </button>

        <button
          onClick={() => setActiveTab('search_console')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'search_console'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Search size={15} className={activeTab === 'search_console' ? 'text-white' : 'text-emerald-500'} />
          Google Search Console & Tıklamalar
        </button>

        <button
          onClick={() => setActiveTab('vitals')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'vitals'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Gauge size={15} className={activeTab === 'vitals' ? 'text-white' : 'text-purple-500'} />
          Sayfa Hızı & Core Web Vitals
        </button>

        <button
          onClick={() => setActiveTab('competitor')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'competitor'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <BarChart3 size={15} className={activeTab === 'competitor' ? 'text-white' : 'text-amber-500'} />
          Rakip SEO Karşılaştırma
        </button>

        <button
          onClick={() => setActiveTab('conversions')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'conversions'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <MousePointerClick size={15} className={activeTab === 'conversions' ? 'text-white' : 'text-rose-500'} />
          Dönüşüm & Etkileşim
        </button>
      </div>

      {/* TAB 1: TRAFFIC & VISITORS */}
      {activeTab === 'traffic' && (
        <div className="space-y-6">
          {/* Main Traffic Trend Chart */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <TrendingUp size={16} className="text-blue-500" />
                  Ziyaretçi & Sayfa Gösterim Zaman Serisi
                </h3>
                <p className="text-xs text-slate-500">Günlük tekil ziyaretçi sayısı ve toplam sayfa gösterimleri trendi.</p>
              </div>
              <span className="text-[10px] font-mono font-bold text-emerald-500 bg-emerald-500/15 px-2.5 py-1 rounded-full border border-emerald-500/20">
                +22% Artış Trendi
              </span>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trafficData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorVisitors" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '12px'
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                  <Area type="monotone" dataKey="views" name="Sayfa Gösterimi" stroke="#3b82f6" fillOpacity={1} fill="url(#colorViews)" strokeWidth={2} />
                  <Area type="monotone" dataKey="visitors" name="Tekil Ziyaretçi" stroke="#10b981" fillOpacity={1} fill="url(#colorVisitors)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Breakdown Grid: Sources & Devices */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Traffic Sources Breakdown (6 cols) */}
            <div className="lg:col-span-6 p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <Globe size={16} className="text-blue-500" />
                Trafik Kaynakları Dağılımı (Traffic Sources)
              </h3>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="h-48 w-48 flex-shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={sourcePieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={4} dataKey="value">
                        {sourcePieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="w-full space-y-3">
                  {sourcePieData.map((s) => (
                    <div key={s.name} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }} />
                        <span className="font-bold text-slate-700 dark:text-slate-300">{s.name}</span>
                      </div>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">%{s.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Device Breakdown (6 cols) */}
            <div className="lg:col-span-6 p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <Laptop size={16} className="text-emerald-500" />
                Kullanılan Cihaz & Ekran Çözünürlüğü
              </h3>

              <div className="space-y-4">
                {deviceData.map((dev) => {
                  const DevIcon = dev.icon;
                  return (
                    <div key={dev.name} className="p-3.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <div className="flex items-center gap-2 text-slate-900 dark:text-white">
                          <DevIcon size={16} className="text-slate-400" />
                          <span>{dev.name}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-slate-500">{dev.count} Ziyaret</span>
                          <span className="font-mono font-black text-blue-500">%{dev.percentage}</span>
                        </div>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className={`${dev.color} h-full transition-all duration-300`} style={{ width: `${dev.percentage}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Top Visited Pages Table */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <FileText size={16} className="text-purple-500" />
              En Çok Ziyaret Edilen Sayfalar İstatistiği
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-sans">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-mono uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Sayfa Başlığı & URL</th>
                    <th className="py-3 px-4">Toplam Gösterim</th>
                    <th className="py-3 px-4">Tekil Ziyaretçi</th>
                    <th className="py-3 px-4">Ortalama Süre</th>
                    <th className="py-3 px-4">Hemen Çıkma</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-sans">
                  {topPagesData.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-950/50 transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 dark:text-white block">{p.title}</span>
                        <code className="text-[11px] text-blue-500 font-mono">{p.url}</code>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">{p.views.toLocaleString()}</td>
                      <td className="py-3 px-4 font-mono text-emerald-500 font-bold">{p.uniqueVisitors.toLocaleString()}</td>
                      <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">{p.avgTime}</td>
                      <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">{p.bounceRate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GOOGLE SEARCH CONSOLE */}
      {activeTab === 'search_console' && (
        <div className="space-y-6">
          {/* Clicks & Impressions Trend Chart */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Search size={16} className="text-emerald-500" />
                  Google Organik Tıklama & Gösterim Trendi (GSC API)
                </h3>
                <p className="text-xs text-slate-500">Google Arama sonuçlarında sitenizin aldığı tıklama ve gösterim sayıları.</p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/20">
                Ort. CTR: %8.2
              </span>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={searchConsoleData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorClicks" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                  <Area type="monotone" dataKey="clicks" name="Organik Tıklamalar" stroke="#10b981" fillOpacity={1} fill="url(#colorClicks)" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Search Queries Table */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Target size={16} className="text-blue-500" />
              Google Arama Sonuçlarında En Çok Tıklanan Anahtar Kelimeler
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-sans">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-mono uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Arama Sorgusu (Keyword)</th>
                    <th className="py-3 px-4">Tıklamalar</th>
                    <th className="py-3 px-4">Gösterim</th>
                    <th className="py-3 px-4">Tıklama Oranı (CTR)</th>
                    <th className="py-3 px-4">Ortalama Sıra</th>
                    <th className="py-3 px-4">Değişim</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-sans">
                  {topQueries.map((q, i) => (
                    <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-950/50 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Search size={13} className="text-slate-400" />
                        {q.query}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-500">{q.clicks.toLocaleString()}</td>
                      <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">{q.impressions.toLocaleString()}</td>
                      <td className="py-3 px-4 font-mono font-bold text-blue-500">{q.ctr}</td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">#{q.pos}</td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-500">{q.change}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CORE WEB VITALS */}
      {activeTab === 'vitals' && (
        <div className="space-y-6">
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Gauge size={18} className="text-purple-500" />
                  Google Core Web Vitals & Sayfa Hızı Karnesi
                </h3>
                <p className="text-xs text-slate-500">Google algoritmalarının sıralamada dikkate aldığı kullanıcı deneyimi metrikleri.</p>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-xl text-xs font-black font-mono bg-emerald-500/15 text-emerald-500 border border-emerald-500/20">
                  Lighthouse: 98/100 (Mükemmel)
                </span>
              </div>
            </div>

            {/* Core Web Vitals Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-emerald-500/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">LCP (İçerik Yükleme)</span>
                  <CheckCircle2 size={16} className="text-emerald-500" />
                </div>
                <div className="text-2xl font-black text-emerald-500 font-mono">0.8 sn</div>
                <p className="text-[11px] text-slate-500">İdeal Limit ≤ 2.5 sn</p>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-emerald-500/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">INP / FID (Etkileşim)</span>
                  <CheckCircle2 size={16} className="text-emerald-500" />
                </div>
                <div className="text-2xl font-black text-emerald-500 font-mono">24 ms</div>
                <p className="text-[11px] text-slate-500">İdeal Limit ≤ 100 ms</p>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-emerald-500/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">CLS (Düzen Kayması)</span>
                  <CheckCircle2 size={16} className="text-emerald-500" />
                </div>
                <div className="text-2xl font-black text-emerald-500 font-mono">0.02</div>
                <p className="text-[11px] text-slate-500">İdeal Limit ≤ 0.1</p>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-emerald-500/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">TTFB (Sunucu Yanıtı)</span>
                  <CheckCircle2 size={16} className="text-emerald-500" />
                </div>
                <div className="text-2xl font-black text-emerald-500 font-mono">140 ms</div>
                <p className="text-[11px] text-slate-500">İdeal Limit ≤ 800 ms</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: COMPETITOR BENCHMARK */}
      {activeTab === 'competitor' && (
        <div className="space-y-6">
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-blue-500/15 text-blue-500 border border-blue-500/20 flex items-center gap-1">
                    <Globe size={12} />
                    Google SERP API Entegrasyonu
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                  <BarChart3 size={18} className="text-blue-500" />
                  Rakip SEO Performans Karşılaştırma Modülü
                </h3>
                <p className="text-xs text-slate-500 max-w-2xl">
                  Mevcut temanızın SEO skorunu ve Google Arama görünürlüğünü rakip sitelerle canlı kıyaslayın.
                </p>
              </div>

              <button
                onClick={handleRunCompetitorScan}
                disabled={isComparing}
                className="px-4 py-2.5 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={14} className={isComparing ? 'animate-spin' : ''} />
                {isComparing ? `Taranıyor (%${scanProgress})` : 'Google API Karşılaştırması Yap'}
              </button>
            </div>

            {/* Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Hedef Kelime</label>
                <input
                  type="text"
                  value={targetKeyword}
                  onChange={(e) => setTargetKeyword(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Rakip 1 URL</label>
                <input
                  type="text"
                  value={competitorUrl1}
                  onChange={(e) => setCompetitorUrl1(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Rakip 2 URL</label>
                <input
                  type="text"
                  value={competitorUrl2}
                  onChange={(e) => setCompetitorUrl2(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none"
                />
              </div>
            </div>

            {/* Benchmark Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
              <div className="p-6 bg-gradient-to-br from-blue-900/20 via-slate-900 to-slate-950 border-2 border-blue-500/50 rounded-2xl text-white shadow-lg space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-mono font-bold text-blue-400 uppercase">Sizin Siteniz</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500 text-white">#1 LİDER</span>
                </div>
                <div className="text-3xl font-black text-emerald-400 font-mono">98/100</div>
                <p className="text-xs text-slate-300">Google SERP'te 1. Sıra</p>
              </div>

              <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-mono font-bold text-amber-500 uppercase">Rakip 1</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-500">#2 Sıra</span>
                </div>
                <div className="text-3xl font-black text-amber-500 font-mono">82/100</div>
                <p className="text-xs text-slate-500">{competitorUrl1}</p>
              </div>

              <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-mono font-bold text-rose-500 uppercase">Rakip 2</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/15 text-rose-500">#5 Sıra</span>
                </div>
                <div className="text-3xl font-black text-rose-500 font-mono">71/100</div>
                <p className="text-xs text-slate-500">{competitorUrl2}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: CONVERSIONS & ENGAGEMENT */}
      {activeTab === 'conversions' && (
        <div className="space-y-6">
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <MousePointerClick size={16} className="text-rose-500" />
              Kullanıcı Etkileşim & Form Dönüşüm Performansı
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Form Gönderimleri</span>
                <div className="text-2xl font-black text-blue-500 font-mono">1,420 Adet</div>
                <span className="text-[10px] text-emerald-500 font-bold">%12.4 Dönüşüm Oranı</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Buton Tıklamaları</span>
                <div className="text-2xl font-black text-emerald-500 font-mono">18,900 Tık</div>
                <span className="text-[10px] text-slate-500">Teklif Al & İletişim Butonları</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Katalog İndirme</span>
                <div className="text-2xl font-black text-purple-500 font-mono">840 İndirme</div>
                <span className="text-[10px] text-emerald-500 font-bold">PDF Ürün Katalogları</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
