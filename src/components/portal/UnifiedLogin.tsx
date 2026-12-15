/**
 * Birleşik Portal Girişi (v22 — Talep 28 revize).
 *
 * Header'daki "Portal" butonunun tek giriş noktası: Kullanıcı adı + parola
 * sunucuda çözümlenir (GET /api/storage/portal-resolve) ve kullanıcı kendi
 * portalına yönlendirilir:
 *   Alıcılar → /portal · Üreticiler → /uretici/<sektör> ·
 *   Hizmet Sağlayıcılar → /hizmet/<sektör> · İç Birim → /wxm
 * Satış Partnerleri rolü portal açıldığında aynı uçtan çözümlenir.
 *
 * Güvenlik akışı /api/storage/login ile birebir aynıdır: passkey kayıtlı
 * kullanıcıda 2FA challenge döner (WebAuthn) — parola yalnız ilk adımdır.
 */
import { useEffect, useState } from 'react';
import { apiRequest, setStoredAuthToken } from '../../utils/databaseState';
import { Building2, Truck, Users, Wrench, ArrowRight } from 'lucide-react';

export function UnifiedLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<'form' | 'passkey' | 'redirect'>('form');

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = 'PORTAL GİRİŞİ — EXIMERA SUPPLY CHAIN';
    let meta = document.head.querySelector('meta[name="robots"]');
    if (!meta) { meta = document.createElement('meta'); meta.setAttribute('name', 'robots'); document.head.appendChild(meta); }
    meta.setAttribute('content', 'noindex, nofollow');
    return () => { meta!.setAttribute('content', 'index, follow'); };
  }, []);

  const finish = async () => {
    setStage('redirect');
    try {
      const r = await apiRequest('/api/storage/portal-resolve');
      window.location.assign(String(r.redirect || '/portal'));
    } catch {
      // Çözümleme başarısız — token geçerli olabilir; alıcı portal en güvenli hedef.
      window.location.assign('/portal');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) { setError('Kullanıcı adı ve parola girin.'); return; }
    setBusy(true);
    try {
      const loginData = await apiRequest('/api/storage/login', { method: 'POST', body: JSON.stringify({ username: username.trim(), password }) });
      if (loginData?.passkeyRequired && loginData.challengeId && loginData.options) {
        setStage('passkey');
        const { startAuthentication } = await import('@simplewebauthn/browser');
        const assertion = await startAuthentication({ optionsJSON: loginData.options });
        const verifyData = await apiRequest('/api/storage/passkey/portal-verify', { method: 'POST', body: JSON.stringify({ challengeId: loginData.challengeId, assertion }) });
        if (typeof verifyData?.token !== 'string') throw new Error('Güvenlik anahtarı doğrulanamadı.');
        setStoredAuthToken(verifyData.token);
      } else if (typeof loginData?.token === 'string') {
        setStoredAuthToken(loginData.token);
      } else {
        throw new Error('Oturum başlatılamadı.');
      }
      await finish();
    } catch (err) {
      setStage('form');
      setError(err instanceof Error ? err.message : 'Giriş başarısız.');
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Sol sütun — şirket logosu, krem arka plan (v35) */}
      <div className="lg:w-[42%] bg-[#F5EFE0] flex items-center justify-center px-10 py-12 lg:px-14 lg:py-0 border-b lg:border-b-0 lg:border-r border-slate-300/60">
        <img src="/eximera-logo-full.png" alt="EXIMERA Supply Chain — One Partner. Full Control." className="w-full max-w-[240px] lg:max-w-[360px] h-auto" />
      </div>

      {/* Sağ sütun — portal girişi */}
      <div className="flex-1 bg-gradient-to-br from-[#0B1F3A] via-[#0B1F3A] to-[#172033] flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-1.5">
          <div className="text-[11px] font-bold tracking-[0.35em] text-blue-400 uppercase">EXIMERA Supply Chain</div>
          <h1 className="text-2xl font-extrabold text-white">Portal Girişi</h1>
          <p className="text-sm text-slate-400">Kullanıcı adınızla hangi portala bağlı olduğunuz otomatik belirlenir.</p>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px] font-semibold text-slate-300">
          <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5"><Users size={13} className="text-blue-400" /> Alıcı Firmalar</div>
          <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5"><Building2 size={13} className="text-blue-400" /> Üreticiler</div>
          <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5"><Truck size={13} className="text-blue-400" /> Hizmet Sağlayıcılar</div>
          <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5"><Wrench size={13} className="text-blue-400" /> Satış Partnerleri</div>
        </div>

        {stage === 'redirect' ? (
          <div className="rounded-2xl border border-blue-500/30 bg-blue-500/10 px-5 py-6 text-center space-y-2">
            <ArrowRight size={20} className="mx-auto text-blue-400" />
            <div className="text-sm font-bold text-blue-300">Portala yönlendiriliyorsunuz…</div>
          </div>
        ) : stage === 'passkey' ? (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-6 text-center">
            <div className="text-sm font-bold text-amber-300">Güvenlik anahtarınızı doğrulayın…</div>
            <div className="text-xs text-amber-200/70 mt-1">Tarayıcı güvenlik anahtarı penceresini açın.</div>
          </div>
        ) : (
          <form onSubmit={handleLogin} className="rounded-2xl border border-white/10 bg-white shadow-2xl p-6 space-y-4">
            <label className="block">
              <span className="block text-xs font-bold text-slate-600 mb-1">Kullanıcı Adı</span>
              <input value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" autoFocus
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-slate-600 mb-1">Parola</span>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
            </label>
            {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
            <button type="submit" disabled={busy}
              className="w-full px-4 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60 shadow-md shadow-blue-500/20">
              {busy ? 'Giriş yapılıyor…' : 'Giriş Yap'}
            </button>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Güvenlik anahtarı (passkey) kayıtlı hesaplarda giriş sonrası anahtar doğrulaması istenir.
              EXIMERA iç birim hesapları yalnızca yönetici panelinden giriş yapar.
            </p>
          </form>
        )}

        <div className="text-center">
          <a href="/" className="text-xs text-slate-400 hover:text-white underline underline-offset-2">← Ana sayfaya dön</a>
        </div>
        </div>
      </div>
    </div>
  );
}
