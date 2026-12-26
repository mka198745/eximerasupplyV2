/**
 * EXIMERA Gözetim ve Sörvey Portalı — Firma yüzü (v61.13, FAZ 1)
 *
 * /gozetimportali rotasında çalışır; birleşik giriş (/giris) insp_* rollerini
 * portal-resolve ile buraya yönlenir. Oturum altyapısı paylaşıktır (/api/storage/login).
 * Faz 1 kapsamı: firma özeti + bildirimler + atanan talep sayacı (Faz 3 ile dolacak) +
 * denetim izleri. Uydurma veri YASAK — atanmış iş yoksa dürüst boş durum gösterilir.
 */
import { useState, useEffect, useCallback } from 'react';
import { ClipboardCheck, Building2, Bell, LogOut, MapPin, ShieldCheck, BadgeCheck, History, CheckCircle2 } from 'lucide-react';
import { apiRequest, clearStoredAuthToken, getStoredAuthToken } from '../../utils/databaseState';
import { cn } from '../../utils/cn';

interface InspMe { user: { id: string; username: string; role: string; roleLabel: string }; internal: boolean; companyId: string | null; companyName?: string; sessionExpiresAt?: number | null }
interface CompanyInfo { id: string; code: string; name: string; country: string | null; city: string | null; email: string | null; phone: string | null; contact_person: string | null; status: string; statusLabel: string; servicesLabel: string[] }
interface CompanyOverview { company: CompanyInfo; assignedCount: number; notifications: { id: string; event: string; title: string; body: string | null; read_at: string | null; created_at: string }[]; regions: { country: string | null; city: string | null; area_type: string; area_name: string }[]; verifiedCertificates: { cert_no: string | null; issuer: string | null; scope: string | null; valid_until: string | null }[]; fazNote: string }
interface AuditEntry { id: string; action: string; actor: string; payload: string; created_at: string }

const dt = (s: string | null | undefined) => !s ? '—' : new Date(s).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' });

export function InspectionPortal() {
  const [me, setMe] = useState<InspMe | null>(null);
  const [ov, setOv] = useState<CompanyOverview | null>(null);
  const [audit, setAudit] = useState<AuditEntry[] | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const m = await apiRequest('/api/inspection/me') as unknown as InspMe;
      setMe(m);
      if (!m.internal && m.companyId) {
        setOv(await apiRequest('/api/inspection/company/overview') as unknown as CompanyOverview);
        try { const a = await apiRequest('/api/inspection/company/audit') as unknown as { entries: AuditEntry[] }; setAudit(a.entries); } catch { setAudit(null); }
      }
    } catch (e) {
      setMe(null);
      setError(e instanceof Error ? e.message : 'Oturum doğrulanamadı.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const logout = async () => {
    try { await apiRequest('/api/storage/logout', { method: 'POST' }); } catch { /* sessiz */ }
    clearStoredAuthToken();
    window.location.href = '/giris';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0B1F3A] via-slate-950 to-slate-900 text-slate-100">
      {/* Header */}
      <header className="border-b border-white/10 bg-[#0B1F3A]/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="p-2.5 bg-blue-500/15 text-blue-300 rounded-xl"><ClipboardCheck size={22} /></span>
            <div>
              <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-blue-400">EXIMERA Supply Chain</p>
              <h1 className="text-lg font-extrabold tracking-tight">Gözetim ve Sörvey Portalı</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {me && <span className="hidden md:inline text-sm text-slate-300">{me.user.username} · <span className="text-slate-400">{me.user.roleLabel}</span></span>}
            {me && (
              <button onClick={logout} className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-sm font-bold transition-colors">
                <LogOut size={15} /> Çıkış
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        {loading && <p className="text-slate-400 text-sm">Oturum doğrulanıyor…</p>}

        {!loading && !me && (
          <div className="max-w-xl mx-auto bg-white/5 border border-white/10 rounded-2xl p-8 text-center space-y-4">
            <ShieldCheck className="mx-auto text-blue-300" size={44} />
            <h2 className="text-xl font-extrabold">Gözetim Firması Girişi</h2>
            <p className="text-sm text-slate-400">Bu portal EXIMERA ile çalışmak üzere atanan bağımsız gözetim ve sörvey firmaları içindir.
              Giriş bilgileriniz EXIMERA iç birimi tarafından oluşturulur; self-service kayıt yoktur (master §5).</p>
            {error && <p className="text-sm text-rose-300">{error}</p>}
            <a href="/giris" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold transition-colors">
              Birleşik Giriş Ekranına Git
            </a>
          </div>
        )}

        {!loading && me && me.internal && (
          <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 rounded-xl px-4 py-3 text-sm">
            İç birim oturumu — firma yüzeyi değil. Yönetim ekranları admin panelindeki <strong>Gözetim Portalı</strong> modülündedir.
          </div>
        )}

        {!loading && me && !me.internal && ov && (
          <>
            {/* Firma kartı */}
            <section className="bg-white/5 border border-white/10 rounded-2xl p-6">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-blue-400">Firma Profili</p>
                  <h2 className="text-xl font-extrabold flex items-center gap-2"><Building2 size={18} className="text-slate-300" /> {ov.company.name}</h2>
                  <p className="text-sm text-slate-400">{ov.company.code} · {ov.company.country || '—'} / {ov.company.city || '—'} · {ov.company.email || '—'}</p>
                </div>
                <span className={cn(
                  'text-[10px] font-extrabold px-2.5 py-1 rounded-full border',
                  ov.company.status === 'approved' ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                )}>
                  {ov.company.status === 'approved' && <BadgeCheck size={11} className="inline mr-1 -mt-0.5" />}
                  {ov.company.statusLabel}
                </span>
              </div>
              {ov.company.servicesLabel.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {ov.company.servicesLabel.map(s => (
                    <span key={s} className="text-[10px] font-bold px-2 py-1 rounded-lg bg-blue-500/10 text-blue-300 border border-blue-500/20">{s}</span>
                  ))}
                </div>
              )}
              {ov.verifiedCertificates.length > 0 && (
                <div className="mt-4 text-xs text-slate-400">
                  <p className="font-bold text-slate-300 mb-1">Doğrulanmış akreditasyonlar</p>
                  {ov.verifiedCertificates.map((c, i) => (
                    <p key={i}>• {c.issuer || '—'} · {c.cert_no || '—'} · geçerlilik {c.valid_until || '—'}</p>
                  ))}
                </div>
              )}
              {ov.regions.length > 0 && (
                <div className="mt-3 text-xs text-slate-400">
                  <p className="font-bold text-slate-300 mb-1">Hizmet bölgeleri</p>
                  <p>{ov.regions.map(r => r.area_name).join(' · ')}</p>
                </div>
              )}
            </section>

            {/* Sayaçlar */}
            <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
                <p className="text-xs text-slate-400">Atanan Gözetim Talebi</p>
                <p className="mt-1 text-3xl font-extrabold text-white">{ov.assignedCount}</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
                <p className="text-xs text-slate-400">Tekliflerim</p>
                <p className="mt-1 text-3xl font-extrabold text-white">0</p>
                <p className="text-[10px] text-slate-500 mt-1">Faz 4 ile açılır</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
                <p className="text-xs text-slate-400">İş Emirlerim</p>
                <p className="mt-1 text-3xl font-extrabold text-white">0</p>
                <p className="text-[10px] text-slate-500 mt-1">Faz 5 ile açılır</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
                <p className="text-xs text-slate-400">Okunmamış Bildirim</p>
                <p className="mt-1 text-3xl font-extrabold text-white">{ov.notifications.filter(n => !n.read_at).length}</p>
              </div>
            </section>

            {/* Atanan talepler — Faz 1: dürüst boş durum */}
            <section className="bg-white/5 border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-extrabold text-slate-200">Gözetim Taleplerim</h3>
              <p className="text-xs text-slate-500 mt-1">{ov.fazNote}</p>
              {ov.assignedCount === 0 && (
                <div className="mt-4 text-sm text-slate-400 bg-white/5 border border-white/10 rounded-xl px-4 py-3">
                  Firmanıza atanmış gözetim talebi yok — talepler EXIMERA iç birimi tarafından oluşturulur (Faz 3).
                </div>
              )}
            </section>

            {/* Bildirimler */}
            <section className="bg-white/5 border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-extrabold text-slate-200 flex items-center gap-2"><Bell size={14} /> Bildirimler</h3>
              {ov.notifications.length === 0 ? (
                <p className="text-sm text-slate-500 mt-3">Bildirim yok.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {ov.notifications.map(n => (
                    <li key={n.id} className={cn('text-sm rounded-xl border px-4 py-3', n.read_at ? 'border-white/10 bg-white/5 text-slate-300' : 'border-blue-500/30 bg-blue-500/10 text-slate-100')}>
                      <span className="font-bold">{n.title}</span> <span className="text-xs text-slate-400">· {dt(n.created_at)}</span>
                      {n.body && <p className="text-xs text-slate-400 mt-1">{n.body}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Denetim izleri */}
            <section className="bg-white/5 border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-extrabold text-slate-200 flex items-center gap-2"><History size={14} /> Firma Denetim İzleri</h3>
              {(!audit || audit.length === 0) ? (
                <p className="text-sm text-slate-500 mt-3">Kayıt yok.</p>
              ) : (
                <ul className="mt-3 space-y-1.5">
                  {audit.map(a => (
                    <li key={a.id} className="text-xs text-slate-400 flex items-center gap-2">
                      <CheckCircle2 size={12} className="text-emerald-400" />
                      <span className="font-bold text-slate-300">{a.action}</span> · {a.actor} · {dt(a.created_at)}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <p className="text-[11px] text-slate-500 flex items-center gap-1.5"><MapPin size={11} /> Saha operasyon modülleri (kontrol listeleri, fotoğraf/ölçüm, numune, rapor) Faz 6–8 ile eklenecek — varmış gibi gösterilmez.</p>
          </>
        )}
      </main>
    </div>
  );
}
