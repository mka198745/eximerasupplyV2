import { databaseState, flushDatabaseState } from '../../utils/databaseState';
import { useEffect, useRef, useState } from 'react';
import { Activity, Download, Play, Square, Trash2 } from 'lucide-react';
import type { PageConfig } from '../types';
import { AUDIT_MESSAGE, HISTORY_KEY, isAuditSample, metricRating, publicAuditPath, readHistory, resourceTotals, type AuditRecord, type AuditSample, type MetricName } from '../performance/model';

const WINDOW_SECONDS = 20;
const metricInfo: { name: MetricName; label: string; note: string }[] = [
  { name: 'LCP', label: 'En büyük içerik boyaması', note: 'İlk etkileşime kadar değişebilir; iframe içindeki sayfa ölçümüdür.' },
  { name: 'CLS', label: 'Kümülatif düzen kayması', note: 'Yalnızca ölçüm penceresinde gözlenen kaymaların oturum değeri.' },
  { name: 'INP', label: 'Etkileşimden sonraki boyama', note: 'Test sayfasında gerçek tıklama veya klavye etkileşimi gerektirir.' },
  { name: 'FCP', label: 'İlk içerik boyaması', note: 'Performance Paint Timing; tarayıcı desteği gerektirir.' },
  { name: 'TTFB', label: 'İlk bayta kadar süre', note: 'Navigation Timing; önbellek ve mevcut ağ bağlantısından etkilenir.' }
];
const statusLabels = { good: 'İyi', 'needs-improvement': 'İyileştirme gerekli', poor: 'Zayıf', unavailable: 'Ölçülmedi' };
const statusColors = { good: 'text-emerald-600 dark:text-emerald-400', 'needs-improvement': 'text-amber-600 dark:text-amber-400', poor: 'text-red-600 dark:text-red-400', unavailable: 'text-slate-500' };
function bytes(value: number | null) {
  return value === null ? 'Bilinmiyor' : value < 1024 ? `${value} B` : `${(value / 1024).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} KiB`;
}
function duration(value: number | null | undefined) {
  return value === undefined || value === null ? 'Ölçülmedi' : `${value.toLocaleString('tr-TR', { maximumFractionDigits: 0 })} ms`;
}
const box = 'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5';
const button = 'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed';

export function PerformanceDashboardView({ pages }: { pages: PageConfig[] }) {
  const [path, setPath] = useState('/');
  const [profile, setProfile] = useState<'desktop' | 'mobile'>('desktop');
  const [run, setRun] = useState<{ id: string; path: string; profile: 'desktop' | 'mobile'; startedAt: string } | null>(null);
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [sample, setSample] = useState<AuditSample | null>(null);
  const [error, setError] = useState('');
  const [storageWarning, setStorageWarning] = useState('');
  const [history, setHistory] = useState<AuditRecord[]>(() => {
    try { return readHistory(databaseState.getItem(HISTORY_KEY)); } catch { return []; }
  });
  const [frameWidth, setFrameWidth] = useState(800);
  const frame = useRef<HTMLIFrameElement>(null);
  const frameContainer = useRef<HTMLDivElement>(null);
  const latest = useRef<AuditSample | null>(null);

  useEffect(() => {
    if (!frameContainer.current) return;
    const observer = new ResizeObserver(entries => setFrameWidth(entries[0].contentRect.width));
    observer.observe(frameContainer.current);
    frameContainer.current.scrollIntoView({ block: 'center', behavior: 'instant' });
    return () => observer.disconnect();
  }, [run]);

  useEffect(() => {
    if (!run || !running) return;
    latest.current = null;
    let completed = false;
    const started = performance.now();
    const stopFrame = () => frame.current?.contentWindow?.postMessage({ type: 'wxm:performance-stop', token: run.id }, location.origin);
    const persist = async (records: AuditRecord[]) => {
      try { databaseState.setItem(HISTORY_KEY, JSON.stringify(records)); await flushDatabaseState(); return true; }
      catch { setStorageWarning('Ölçüm gösteriliyor ancak SQLite bağlantısında hata var; geçmiş kaydedilemedi.'); return false; }
    };
    const finish = () => {
      if (completed) return;
      completed = true;
      stopFrame();
      setRunning(false);
      const finalSample = latest.current;
      if (!finalSample) {
        setError('Test sayfasından ölçüm alınamadı. Sayfa yüklemesini, tarayıcı desteğini ve iframe/CSP izinlerini kontrol edin.');
        return;
      }
      const record: AuditRecord = { id: run.id, profile: run.profile, startedAt: run.startedAt, sample: finalSample };
      // Reading current storage here avoids state-updater side effects in StrictMode.
      let previous: AuditRecord[] = [];
      try { previous = readHistory(databaseState.getItem(HISTORY_KEY)); } catch { /* unavailable storage */ }
      const records = [record, ...previous.filter(r => r.id !== record.id)].slice(0, 20);
      void persist(records).then(saved => {if(saved)setHistory(records);});
    };
    const receive = (event: MessageEvent) => {
      if (completed || event.origin !== location.origin || event.source !== frame.current?.contentWindow || event.data?.type !== AUDIT_MESSAGE || event.data?.token !== run.id || !isAuditSample(event.data.sample)) return;
      if (event.data.sample.path !== run.path) return;
      latest.current = event.data.sample;
      setSample(event.data.sample);
    };
    const cancel = (event: Event) => {
      if ((event as CustomEvent<string>).detail === run.id) finish();
    };
    window.addEventListener('message', receive);
    window.addEventListener('wxm:finish-audit', cancel);
    const timer = window.setInterval(() => {
      const elapsed = Math.floor((performance.now() - started) / 1000);
      setSeconds(Math.min(elapsed, WINDOW_SECONDS));
      if (elapsed >= WINDOW_SECONDS) finish();
    }, 250);
    return () => {
      completed = true;
      stopFrame();
      clearInterval(timer);
      window.removeEventListener('message', receive);
      window.removeEventListener('wxm:finish-audit', cancel);
    };
  }, [run, running]);

  function start() {
    const safePath = publicAuditPath(path, location.origin);
    if (safePath === null) { setError('Yalnızca bu sitenin halka açık sayfaları ölçülebilir. Örnek: / veya /urunlerimiz'); return; }
    setError(''); setStorageWarning(''); setSample(null); setSeconds(0);
    const id = crypto.randomUUID();
    setRun({ id, path: safePath, profile, startedAt: new Date().toISOString() });
    setRunning(true);
  }
  async function clearHistory() {
    try { databaseState.removeItem(HISTORY_KEY); await flushDatabaseState(); setHistory([]); setStorageWarning(''); }
    catch { setStorageWarning('SQLite kaydı yapılamadı; geçmiş silinemedi.'); }
  }
  function download() {
    if (!sample || !run) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify({ source: 'browser-iframe-measurement', provisional: true, ...run, sample }, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `performans-${run.id}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const totals = sample ? resourceTotals(sample.resources) : null;
  const dimensions = run?.profile === 'mobile' ? { width: 390, height: 844 } : { width: 1440, height: 900 };
  const scale = Math.min(1, frameWidth / dimensions.width);
  const src = run ? (() => { const url = new URL(run.path, location.origin); url.searchParams.set('__wxm_audit', run.id); return url.pathname + url.search; })() : undefined;
  const resources = sample ? [...sample.resources].sort((a, b) => (b.encoded ?? 0) - (a.encoded ?? 0)) : [];
  const scripts = sample?.resources.filter(r => r.kind === 'script' || /\.(?:js|mjs)(?:$|\?)/i.test(r.name)) || [];
  const styles = sample?.resources.filter(r => /\.css(?:$|\?)/i.test(r.name)) || [];

  return (
    <div className="space-y-6 text-slate-800 dark:text-slate-100">
      <header className="rounded-3xl bg-slate-900 p-6 text-white space-y-4">
        <h1 className="text-2xl font-black flex gap-2 items-center"><Activity /> Performans & Tema Yük Analiz Paneli</h1>
        <p className="text-sm text-slate-300">Gerçek tarayıcı ölçümü • Seçilen sayfa yeni bir test çerçevesinde açılır. Tema ayarlarından tahmini puan üretilmez.</p>
        <div className="flex flex-wrap gap-3 items-end">
          <label className="flex-1 min-w-48 text-xs space-y-2">Sayfa yolu
            <input aria-label="Ölçülecek sayfa" list="performance-pages" value={path} disabled={running} onChange={e => setPath(e.target.value)} className="block w-full rounded-lg border border-slate-600 bg-slate-800 p-2 text-white" />
            <datalist id="performance-pages">{pages.map(p => <option key={p.id} value={p.slug}>{p.title}</option>)}</datalist>
          </label>
          <label className="text-xs space-y-2">Test görünümü
            <select aria-label="Test görünümü" value={profile} disabled={running} onChange={e => setProfile(e.target.value as 'desktop' | 'mobile')} className="block rounded-lg border border-slate-600 bg-slate-800 p-2 text-white">
              <option value="desktop">Masaüstü / Tablet · 1440 × 900</option>
              <option value="mobile">Mobil · 390 × 844</option>
            </select>
          </label>
          <button className={`${button} bg-blue-600 text-white`} onClick={start} disabled={running}><Play size={14} /> Ölçümü Başlat</button>
          {running && <button className={`${button} bg-slate-700 text-white`} onClick={() => window.dispatchEvent(new CustomEvent('wxm:finish-audit', { detail: run?.id }))}><Square size={14} /> Bitir</button>}
          <button className={`${button} bg-slate-700 text-white`} onClick={download} disabled={!sample || running}><Download size={14} /> JSON İndir</button>
        </div>
        <p className="text-xs text-slate-300" role="status">{running ? `Ölçüm sürüyor: ${seconds}/${WINDOW_SECONDS} saniye. INP için aşağıdaki sayfada etkileşim kurabilirsiniz.` : run ? 'Ölçüm penceresi sona erdi. Son alınan örnek gösteriliyor.' : 'Henüz ölçüm yapılmadı.'}</p>
      </header>
      {error && <p role="alert" className="rounded-xl border border-red-400 p-4 text-sm text-red-600 dark:text-red-400">{error}</p>}
      {storageWarning && <p role="alert" className="rounded-xl border border-amber-400 p-4 text-sm">{storageWarning}</p>}
      <div className={`${box} text-xs leading-relaxed space-y-2`}>
        <p><strong>Ölçüm kapsamı:</strong> Bu test mevcut tarayıcı, CPU, ağ ve önbelleği kullanır. Mobil seçimi yalnızca görünüm genişliğini değiştirir; cihaz, dokunmatik, CPU veya 4G simülasyonu yapmaz. Önbellek temizlenmez. Çerçeve görünürken test edin.</p>
        <p>LCP/CLS/INP bu kısa oturumun geçici gözlemleridir; gerçek kullanıcıların 28 günlük yüzde 75 verisi veya Lighthouse/PageSpeed skoru değildir. Etkileşim yoksa INP, destek yoksa ilgili metrik “Ölçülmedi” kalır. Arka plandaki sekmeler ölçümü etkileyebilir. Ölçüm koşulları tarayıcınıza özeldir.</p>
        <p>Bu panel sıkıştırma, görsel dönüştürme veya CSS temizleme yapmaz; yalnızca gözlenen verileri raporlar. Test çerçevesinde form gönderimi, başka sayfaya bağlantılar ve açılır pencereler engellidir.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
        {metricInfo.map(info => {
          const value = sample?.metrics[info.name]; const rating = metricRating(info.name, value);
          return <section key={info.name} className={box}>
            <h2 className="font-bold text-sm">{info.name}</h2><p className="text-[11px] text-slate-500 min-h-8">{info.label}</p>
            <p className="text-xl font-black my-2">{info.name === 'CLS' && value !== undefined ? value.toFixed(3) : duration(value)}</p>
            <p className={`text-xs font-bold ${statusColors[rating]}`}>{statusLabels[rating]}</p><p className="text-[11px] text-slate-500 mt-2">{info.note}</p>
          </section>;
        })}
      </div>
      {run && <section className={`${box} space-y-3`}>
        <h2 className="font-bold text-sm">Ölçülen sayfa · {run.path}</h2>
        <p className="text-xs text-slate-500">{sample ? `Gözlenen viewport: ${sample.viewport.width} × ${sample.viewport.height} · DPR ${sample.viewport.dpr} · Son örnek: ${new Date(sample.capturedAt).toLocaleString('tr-TR')}` : 'Sayfa yükleniyor, ölçüm bekleniyor…'} Çerçeve ekrana sığması için görsel olarak küçültülür.</p>
        <div ref={frameContainer} className="w-full overflow-hidden rounded-lg border border-slate-300 bg-white" style={{ height: dimensions.height * scale }}>
          <iframe key={run.id} ref={frame} title="Performans test sayfası" src={src} sandbox="allow-scripts allow-same-origin" style={{ width: dimensions.width, height: dimensions.height, transform: `scale(${scale})`, transformOrigin: 'top left', border: 0 }} />
        </div>
      </section>}
      {sample && totals && <>
        <div className="grid md:grid-cols-2 gap-4">
          <section className={`${box} space-y-3`}><h2 className="font-bold">Gerçek yükleme ve paket verileri</h2>
            <dl className="text-sm space-y-2">
              {[
                ['Sayfa yükleme olayı', duration(sample.navigation?.duration)], ['DOM hazır', duration(sample.navigation?.domContentLoaded)],
                ['HTTP durumu', sample.navigation?.responseStatus ?? 'Tarayıcı bildirmedi'], ['Gözlenen kaynak (belge dahil)', sample.resources.length],
                ['Bilinen ağ aktarımı (başlıklar dahil)', bytes(totals.transfer)], ['Bilinen sıkıştırılmış/gönderilen gövde', bytes(totals.encoded)],
                ['Bilinen açılmış gövde', bytes(totals.decoded)], ['Boyutu alınamayan kaynak', totals.unknown],
                ['JS gövdesi (bilinen)', bytes(resourceTotals(scripts).encoded)], ['CSS gövdesi (bilinen)', bytes(resourceTotals(styles).encoded)]
              ].map(([label, value]) => <div key={label} className="flex justify-between gap-3"><dt className="text-slate-500">{label}</dt><dd className="font-mono text-right">{value}</dd></div>)}
            </dl><p className="text-xs text-slate-500">Resource Timing verisidir; derleme diski envanteri değildir. Önbellekten gelen kaynakların aktarımı 0 olabilir. Timing-Allow-Origin izni olmayan dış kaynaklarda boyut bilinmez. Sıkıştırma algoritması (Gzip/Brotli) bu API ile doğrulanamaz.</p>
            {sample.resourceTimingBufferFull && <p role="alert" className="text-amber-600 text-xs">Kaynak zamanlama tamponu doldu; kaynak listesi ve toplamlar eksik olabilir.</p>}
          </section>
          <section className={`${box} space-y-3`}><h2 className="font-bold">Ölçülen sayfanın belge kontrolleri</h2>
            <dl className="text-sm space-y-2">{[
              ['Başlık', sample.document.title || 'Yok'], ['Meta açıklama', sample.document.description || 'Yok'], ['Canonical', sample.document.canonical || 'Yok'],
              ['Viewport', sample.document.viewport || 'Yok'], ['H1 sayısı', sample.document.h1Count], ['Görsel sayısı', sample.document.imageCount],
              ['Alt niteliği eksik görsel', sample.document.missingAlt], ['Yüklemesi bitmiş bozuk görsel', sample.document.brokenImages], ['Font yükleme durumu', sample.document.fontStatus]
            ].map(([label, value]) => <div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd className="break-words">{value}</dd></div>)}</dl>
            <p className="text-xs text-slate-500">Bunlar sınırlı DOM kontrolleridir, SEO/erişilebilirlik puanı değildir. Lazy-load görseller kaydırılana kadar yüklenmemiş olabilir.</p>
          </section>
        </div>
        <section className={`${box} space-y-3`}><h2 className="font-bold">Gözlenen kaynaklar · gövde boyutuna göre</h2>
          <div className="overflow-x-auto max-h-96"><table className="w-full text-xs text-left"><thead className="sticky top-0 bg-white dark:bg-slate-900"><tr>{['Kaynak', 'Tür', 'Süre', 'Ağ aktarımı', 'Gövde', 'Açılmış gövde'].map(h => <th key={h} className="p-2">{h}</th>)}</tr></thead><tbody>{resources.map((r, i) => <tr key={i} className="border-t border-slate-200 dark:border-slate-800"><td className="p-2 max-w-xs break-all">{r.name}</td><td className="p-2">{r.kind}</td><td className="p-2 whitespace-nowrap">{duration(r.duration)}</td><td className="p-2 whitespace-nowrap">{bytes(r.transfer)}</td><td className="p-2 whitespace-nowrap">{bytes(r.encoded)}</td><td className="p-2 whitespace-nowrap">{bytes(r.decoded)}</td></tr>)}</tbody></table></div>
        </section>
      </>}
      <section className={`${box} space-y-4`}>
        <div className="flex justify-between gap-3"><h2 className="font-bold">Gerçek ölçüm geçmişi · son 20 test</h2><button className={`${button} bg-slate-100 dark:bg-slate-800`} onClick={() => void clearHistory()} disabled={running || !history.length}><Trash2 size={14} /> Geçmişi Temizle</button></div>
        {!history.length ? <p className="text-sm text-slate-500">Henüz kaydedilmiş ölçüm yok. Örnek veya uydurma geçmiş gösterilmez.</p> : <div className="overflow-x-auto"><table className="w-full text-xs text-left"><thead><tr>{['Başlangıç', 'Sayfa / görünüm', 'LCP', 'CLS', 'INP', 'TTFB'].map(h => <th key={h} className="p-2">{h}</th>)}</tr></thead><tbody>{history.map(r => <tr key={r.id} className="border-t border-slate-200 dark:border-slate-800"><td className="p-2 whitespace-nowrap">{new Date(r.startedAt).toLocaleString('tr-TR')}</td><td className="p-2">{r.sample.path} · {r.profile === 'mobile' ? 'Mobil' : 'Masaüstü/Tablet'}</td><td className="p-2">{duration(r.sample.metrics.LCP)}</td><td className="p-2">{r.sample.metrics.CLS?.toFixed(3) ?? 'Ölçülmedi'}</td><td className="p-2">{duration(r.sample.metrics.INP)}</td><td className="p-2">{duration(r.sample.metrics.TTFB)}</td></tr>)}</tbody></table></div>}
        <p className="text-xs text-slate-500">Karşılaştırma için aynı sayfa, viewport, tarayıcı, önbellek ve ağ koşullarını kullanın. Veriler sunucudaki SQLite veritabanında tutulur.</p>
      </section>
    </div>
  );
}
