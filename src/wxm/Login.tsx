import { apiRequest, initializeDatabaseState, flushDatabaseState, setStoredAuthToken } from '../utils/databaseState';
import { useEffect, useState } from 'react';
import { useLanguage } from '../utils/LanguageContext';
import { motion } from 'motion/react';
import { Lock, User, Eye, EyeOff, ShieldAlert, ArrowLeft, KeyRound } from 'lucide-react';
import { cn } from '../utils/cn';

interface LoginProps {
  onLoginSuccess: (role: string) => void;
  onExit: () => void;
}

interface PasskeyChallenge {
  challengeId: string;
  options: Parameters<typeof import('@simplewebauthn/browser').startAuthentication>[0]['optionsJSON'];
}

export default function Login({ onLoginSuccess, onExit }: LoginProps) {
  const { language } = useLanguage();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [passkeyChallenge, setPasskeyChallenge] = useState<PasskeyChallenge | null>(null);
  const [passkeyPending, setPasskeyPending] = useState(false);

  const [temporaryAccess,setTemporaryAccess] = useState<{username:string;expiresAt:number}|null>(null);
  const [passwordless,setPasswordless] = useState(false);
  useEffect(()=>{
    let active=true;
    void apiRequest('/api/storage/temporary-access').then(config=>{if(active)setTemporaryAccess(config.enabled ? config : null);}).catch(()=>{});
    void apiRequest('/api/storage/passwordless-access').then(config=>{if(active)setPasswordless(!!config.enabled);}).catch(()=>{});
    const interval=window.setInterval(()=>setTemporaryAccess(current=>current && current.expiresAt>Date.now()?current:null),1000);
    return ()=>{active=false;window.clearInterval(interval);};
  },[]);
  const finishLogin = async () => {
    await flushDatabaseState();
    await initializeDatabaseState();
    onLoginSuccess('admin');
  };

  const signIn = async (temporary=false, passwordlessMode=false) => {
    setError(''); setIsSubmitting(true);
    try {
      const resp = await apiRequest(passwordlessMode ? '/api/storage/passwordless-login' : temporary ? '/api/storage/temporary-login' : '/api/storage/login', {method:'POST',body:JSON.stringify(passwordlessMode ? {} : temporary ? {} : {username,password})}) as { passkeyRequired?: boolean; passkeySetupPending?: boolean; challengeId?: string; options?: PasskeyChallenge['options']; token?: string };
      // Oturum token'ı localStorage'a yazılır: sonraki tüm istekler Bearer başlığıyla
      // taşınır — çerezin tarayıcıda kısıtlandığı (gizli pencere/CHIPS) ortamlarda
      // arka plan senkronu oturumu düşürmez.
      if (typeof resp?.token === 'string' && resp.token) setStoredAuthToken(resp.token);
      // ADMIN_MODE + kayıtlı passkey: parola doğru ama oturum verilmedi → 2. adım.
      if (resp?.passkeyRequired && resp.challengeId && resp.options) {
        setPasskeyChallenge({ challengeId: resp.challengeId, options: resp.options });
        setIsSubmitting(false);
        return;
      }
      await finishLogin();
    } catch(error) {setError(error instanceof Error ? error.message : 'Giriş başarısız.');}
    finally {setIsSubmitting(false);}
  };

  const verifyPasskey = async () => {
    if (!passkeyChallenge) return;
    setError(''); setPasskeyPending(true);
    try {
      const { startAuthentication } = await import('@simplewebauthn/browser');
      const assertion = await startAuthentication({ optionsJSON: passkeyChallenge.options });
      const verifyResp = await apiRequest('/api/storage/passkey/auth-verify', {method:'POST',body:JSON.stringify({challengeId: passkeyChallenge.challengeId, assertion})}) as { token?: string };
      if (typeof verifyResp?.token === 'string' && verifyResp.token) setStoredAuthToken(verifyResp.token);
      await finishLogin();
    } catch (error) {
      setError(error instanceof Error ? (error.name === 'NotAllowedError' ? 'Güvenlik anahtarı işlemi iptal edildi.' : error.message) : 'Doğrulama başarısız.');
    } finally {
      setPasskeyPending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Sol sütun — şirket logosu, krem arka plan (v36) */}
      <div className="lg:w-[42%] bg-[#F5EFE0] flex items-center justify-center px-10 py-12 lg:px-14 lg:py-0 border-b lg:border-b-0 lg:border-r border-slate-300/60">
        <img src="/eximera-logo-full.png" alt="EXIMERA Supply Chain — One Partner. Full Control." className="w-full max-w-[240px] lg:max-w-[360px] h-auto" />
      </div>

      {/* Sağ sütun — güvenli yönetici girişi */}
      <div className="flex-1 bg-slate-50 text-slate-900 flex flex-col justify-between relative overflow-hidden font-sans">
      {/* Background Decorative Mesh Gradients for Light Theme */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-blue-500/10 blur-[140px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-emerald-500/10 blur-[140px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(15,23,42,0.04)_1px,transparent_1px)] bg-[size:24px_24px]" />
      </div>

      {/* Top Header Row */}
      <header className="w-full px-6 py-4 flex items-center justify-between border-b border-slate-200/80 backdrop-blur-md bg-white/80 z-10 shadow-sm">
        <button
          onClick={onExit}
          className="flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors group cursor-pointer"
        >
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform text-slate-500" />
          {language === 'tr' ? 'Ana Sayfaya Dön' : 'Back to Home'}
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-xs font-black text-white shadow-md shadow-blue-600/20">
            EX
          </div>
          <span className="text-xs font-extrabold tracking-widest text-slate-900">
            EXIMERA <span className="text-blue-600 font-mono">NEXUS</span>
          </span>
        </div>
      </header>

      {/* Main Single Card Viewport */}
      <main className="flex-1 flex items-center justify-center p-6 md:p-12 z-10 w-full max-w-lg mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="w-full bg-white border border-slate-200 rounded-3xl p-8 md:p-10 shadow-xl shadow-slate-200/60 relative overflow-hidden"
        >
          <div>
            {/* Header */}
            <div className="text-center space-y-2 mb-8">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 mb-4 shadow-sm">
                <KeyRound size={26} />
              </div>
              <h2 className="text-2xl font-black tracking-tight text-slate-900">
                {language === 'tr' ? 'Güvenli Portal Girişi' : 'Secure Portal Gateway'}
              </h2>
              <p className="text-xs font-medium text-slate-600 leading-relaxed max-w-sm mx-auto">
                {language === 'tr'
                  ? 'EXIMERA TRADE kurumsal yönetim sistemine erişmek için kimlik bilgilerinizi giriniz.'
                  : 'Enter your credentials to access the EXIMERA TRADE corporate management system.'}
              </p>
            </div>

            {passwordless && <section aria-label="Şifresiz yönetici girişi" className="mb-6 rounded-xl border border-blue-300 bg-blue-50 p-4 space-y-3">
              <h3 className="font-bold text-sm text-blue-950">Şifresiz Yönetici Girişi</h3>
              <p className="text-xs text-blue-900">Yalnızca geçici/test için açık. Bu özellik kapalıyken şifre ile giriş yapmanız gerekir.</p>
              <button type="button" disabled={isSubmitting} onClick={()=>void signIn(false,true)} className="w-full rounded-lg bg-blue-900 text-white px-4 py-3 text-sm font-bold disabled:opacity-50">{isSubmitting ? 'Oturum açılıyor...' : 'Şifresiz Yönetici Olarak Giriş'}</button>
            </section>}

            {temporaryAccess && <section aria-label="Geçici yönetici erişimi" className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
              <h3 className="font-bold text-sm text-amber-950">Geçici Yönetici Erişimi</h3>
              <p className="text-xs text-amber-900">Kullanıcı: <strong>{temporaryAccess.username}</strong><br/>Bitiş: {new Date(temporaryAccess.expiresAt).toLocaleString(language==='tr'?'tr-TR':'en-GB')}</p>
              <p className="text-xs text-amber-900">Yalnızca test içindir. Bu özellik açıkken bu ekrana erişen herkes yönetici olarak giriş yapabilir.</p>
              <button type="button" disabled={isSubmitting} onClick={()=>void signIn(true)} className="w-full rounded-lg bg-amber-900 text-white px-4 py-3 text-sm font-bold disabled:opacity-50">{isSubmitting ? 'Doğrulanıyor...' : 'Geçici Hesapla Otomatik Giriş'}</button>
            </section>}

            {/* Passkey ikinci adım paneli */}
            {passkeyChallenge && (
              <section aria-label="Güvenlik anahtarı doğrulaması" className="rounded-xl border border-blue-300 bg-blue-50 p-5 space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-600/25">
                    <KeyRound size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-blue-950">İkinci Adım: Güvenlik Anahtarı</h3>
                    <p className="text-[11px] text-blue-900 leading-relaxed">Parolanız doğrulandı. Cihazınızın biyometrik/PIN doğrulamasını tamamlayın.</p>
                  </div>
                </div>
                {error && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">{error}</div>
                )}
                <button
                  type="button"
                  disabled={passkeyPending}
                  onClick={() => void verifyPasskey()}
                  className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-extrabold py-3.5 shadow-lg shadow-blue-600/25 transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {passkeyPending ? (
                    <>
                      <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      Doğrulanıyor...
                    </>
                  ) : 'Güvenlik Anahtarıyla Doğrula'}
                </button>
                <button
                  type="button"
                  disabled={passkeyPending}
                  onClick={() => { setPasskeyChallenge(null); setError(''); }}
                  className="w-full text-[11px] font-bold text-blue-900 hover:text-blue-700 underline cursor-pointer disabled:opacity-50"
                >
                  Farklı hesapla baştan başla
                </button>
              </section>
            )}

            {/* Form */}
            {!passkeyChallenge && <form onSubmit={e=>{e.preventDefault();void signIn();}} className="space-y-4">
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex gap-2.5 items-start"
                >
                  <ShieldAlert size={16} className="text-rose-600 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </motion.div>
              )}

              {/* Username Input */}
              <div className="space-y-1.5">
                <label htmlFor="username" className="text-xs font-extrabold text-slate-700 block">
                  {language === 'tr' ? 'Kullanıcı Adı' : 'Username'}
                </label>
                <div className="relative">
                  <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="username"
                    type="text"
                    autoComplete="username"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={language === 'tr' ? 'Kullanıcı adınızı girin' : 'Enter username'}
                    className={cn(
                      'w-full pl-10 pr-4 py-3 rounded-xl text-sm bg-slate-50 border border-slate-300',
                      'text-slate-900 font-medium placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition-all'
                    )}
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label htmlFor="password" className="text-xs font-extrabold text-slate-700 block">
                    {language === 'tr' ? 'Şifre' : 'Password'}
                  </label>
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      alert(
                        language === 'tr'
                          ? 'Lütfen sistem yöneticinizle (info@eximeratrade.com) iletişime geçin.'
                          : 'Please contact your system administrator at info@eximeratrade.com.'
                      );
                    }}
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-700 hover:underline transition-colors"
                  >
                    {language === 'tr' ? 'Şifremi Unuttum' : 'Forgot Password?'}
                  </a>
                </div>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={language === 'tr' ? '••••••••' : '••••••••'}
                    className={cn(
                      'w-full pl-10 pr-10 py-3 rounded-xl text-sm bg-slate-50 border border-slate-300',
                      'text-slate-900 font-medium placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition-all'
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Remember Me and Security Badge */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] font-bold text-slate-600">{language==='tr'?'Oturum sunucuda korunur':'Server-managed session'}</span>

                <span className="text-[10px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  SSL {language === 'tr' ? 'Korumalı' : 'Secured'}
                </span>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className={cn(
                  'w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm',
                  'transition-all duration-200 active:scale-[0.98] shadow-lg shadow-blue-600/25',
                  'flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50'
                )}
              >
                {isSubmitting ? (
                  <>
                    <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    <span>{language === 'tr' ? 'Doğrulanıyor...' : 'Authenticating...'}</span>
                  </>
                ) : (
                  <span>{language === 'tr' ? 'Giriş Yap' : 'Sign In'}</span>
                )}
              </button>
            </form>}
          </div>

          <p className="mt-6 text-xs text-slate-500">Yönetici hesabı sunucuda oluşturulur. Oturum SQLite veritabanında ve HttpOnly çerez ile doğrulanır.</p>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="w-full text-center py-5 border-t border-slate-200/80 text-[11px] font-medium text-slate-500 bg-white/50 z-10">
        © {new Date().getFullYear()} EXIMERA TRADE INC. All rights reserved. Secure Portal Engine v2.4
      </footer>
      </div>
    </div>
  );
}
