/**
 * EXIMERA — Passkey Yöneticisi (WebAuthn ikinci faktör)
 *
 * Admin panelinde (AdminProfileModal içinden) güvenlik anahtarlarının
 * kaydedilmesi / listelenmesi / silinmesi. Passkey'ler kaydedildikleri
 * origin'e (RP ID) bağlıdır — yönetici, admin portalının yayınlandığı
 * alan adında tarayıcıyla kaydını yapar.
 */

import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../utils/databaseState';
import { cn } from '../../utils/cn';
import { Fingerprint, ShieldCheck, Trash2, Loader2, AlertTriangle, KeyRound } from 'lucide-react';

type PasskeyInfo = {
  id: string;
  label: string | null;
  deviceType: string | null;
  backedUp: boolean;
  createdAt: string;
  lastUsedAt: string | null;
};

type PasskeyStatus = {
  adminMode: boolean;
  passkeyEnforced: boolean;
  anyAdminHasPasskey: boolean;
};

export function PasskeyManager() {
  const [status, setStatus] = useState<PasskeyStatus | null>(null);
  const [passkeys, setPasskeys] = useState<PasskeyInfo[]>([]);
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [webAuthnAvailable, setWebAuthnAvailable] = useState(true);

  useEffect(() => {
    setWebAuthnAvailable(typeof window !== 'undefined' && !!window.PublicKeyCredential);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [statusData, listData] = await Promise.all([
        apiRequest('/api/storage/passkey/status') as Promise<PasskeyStatus>,
        apiRequest('/api/storage/passkeys') as Promise<{ passkeys: PasskeyInfo[] }>,
      ]);
      setStatus(statusData);
      setPasskeys(listData.passkeys || []);
    } catch {
      // Passkey uçları eski kurulumda yok olabilir — sessizce devre dışı göster
      setStatus({ adminMode: false, passkeyEnforced: false, anyAdminHasPasskey: false });
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const register = async () => {
    setError(''); setSuccess(''); setBusy(true);
    try {
      if (!window.PublicKeyCredential) throw new Error('Bu tarayıcı güvenlik anahtarını (WebAuthn) desteklemiyor.');
      const { startRegistration } = await import('@simplewebauthn/browser');
      const optionsResp = await apiRequest('/api/storage/passkey/register-options', { method: 'POST', body: JSON.stringify({}) }) as { challengeId: string; options: Parameters<typeof startRegistration>[0]['optionsJSON'] };
      const attestation = await startRegistration({ optionsJSON: optionsResp.options });
      const verifyResp = await apiRequest('/api/storage/passkey/register-verify', {
        method: 'POST',
        body: JSON.stringify({ challengeId: optionsResp.challengeId, credential: attestation, label: label.trim() || undefined }),
      }) as { passkeys: PasskeyInfo[] };
      setPasskeys(verifyResp.passkeys || []);
      setSuccess('Güvenlik anahtarı kaydedildi. Bir sonraki girişte parola sonrası istenecek.');
      setLabel('');
      void refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt başarısız oldu.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    setError(''); setSuccess(''); setBusy(true);
    try {
      const resp = await apiRequest(`/api/storage/passkeys/${encodeURIComponent(id)}/delete`, { method: 'POST', body: JSON.stringify({}) }) as { passkeys: PasskeyInfo[] };
      setPasskeys(resp.passkeys || []);
      setSuccess('Güvenlik anahtarı kaldırıldı.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Silme başarısız oldu.');
    } finally {
      setBusy(false);
    }
  };

  const pending = status?.passkeyEnforced && passkeys.length === 0;

  return (
    <div className="mt-6 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-5">
      <div className="flex items-center gap-2.5 mb-1">
        <Fingerprint size={18} className="text-blue-600" />
        <h3 className="text-sm font-black text-slate-900 dark:text-white">Güvenlik Anahtarları (Passkey)</h3>
      </div>
      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
        İkinci faktör: parola sonrası cihazınızın biyometrik/PIN doğrulaması istenir. Anahtarlar yalnızca
        kaydedildikleri alan adında çalışır — bu paneli yayınladığınız admin alan adında kaydedin.
      </p>

      {pending && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-500/10 p-3 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          İkinci faktör zorunlu modda: ilk güvenlik anahtarınızı kaydedin. Kaydetmeden bu ekranı kapatmayın —
          anahtar kayıtlı hale gelince girişlerde sürekli istenir.
        </div>
      )}

      {!webAuthnAvailable && (
        <div className="mt-3 rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-500/10 p-3 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
          Bu tarayıcı WebAuthn desteklemiyor. Güncel bir tarayıcı (Chrome, Edge, Safari, Firefox) kullanın.
        </div>
      )}

      {error && <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[11px] font-semibold text-rose-700">{error}</div>}
      {success && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[11px] font-semibold text-emerald-700">
          <ShieldCheck size={14} /> {success}
        </div>
      )}

      <ul className="mt-4 space-y-2">
        {passkeys.length === 0 && (
          <li className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-3 text-[11px] text-slate-500">
            Kayıtlı güvenlik anahtarı yok.
          </li>
        )}
        {passkeys.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white truncate">
                <KeyRound size={13} className="text-blue-600 shrink-0" />
                {p.label || 'Anahtar'}
                {p.deviceType === 'multiDevice' && (
                  <span className="text-[9px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded">SYNCED</span>
                )}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                Kayıt: {new Date(p.createdAt).toLocaleString('tr-TR')}
                {p.lastUsedAt ? ` · Son kullanım: ${new Date(p.lastUsedAt).toLocaleString('tr-TR')}` : ' · Henüz kullanılmadı'}
              </div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void remove(p.id)}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              <Trash2 size={12} /> Kaldır
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Anahtar adı (ör. Ofis Masaüstü)"
          maxLength={60}
          className="flex-1 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-xs font-medium focus:outline-none focus:border-blue-600"
        />
        <button
          type="button"
          disabled={busy || !webAuthnAvailable}
          onClick={() => void register()}
          className={cn(
            'inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5',
            'shadow-lg shadow-blue-600/20 transition-colors cursor-pointer disabled:opacity-50'
          )}
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Fingerprint size={14} />}
          {busy ? 'İşleniyor...' : 'Anahtar Kaydet'}
        </button>
      </div>
    </div>
  );
}
