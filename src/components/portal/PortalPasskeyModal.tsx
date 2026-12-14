/**
 * Portal Passkey Yönetimi modalı — TÜM portal türlerinin ortak bileşeni (Talep 26+28).
 * Uçlar: /api/portal/passkey* (paylaşılan kimlik katmanı — ana DB passkey_credentials).
 */
import { useState, useEffect, useCallback } from 'react';
import { Fingerprint } from 'lucide-react';
import { apiRequest } from '../../utils/databaseState';

type PortalPasskeyInfo = { id: string; label: string | null; deviceType: string | null; backedUp: boolean; createdAt: string; lastUsedAt: string | null };

export function PortalPasskeyModal({ open, onClose, flash }: { open: boolean; onClose: () => void; flash: (m: string) => void }) {
  const [passkeys, setPasskeys] = useState<PortalPasskeyInfo[] | null>(null);
  const [label, setLabel] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [listLoading, setListLoading] = useState(false);

  const load = useCallback(async () => {
    setListLoading(true);
    try { const r = await apiRequest('/api/portal/passkey'); setPasskeys(r.passkeys); }
    catch (err) { setError(err instanceof Error ? err.message : 'Anahtar listesi alınamadı.'); }
    finally { setListLoading(false); }
  }, []);

  useEffect(() => {
    if (open) { setError(''); setLabel(''); setPasskeys(null); load(); }
  }, [open, load]);

  if (!open) return null;

  const register = async () => {
    setBusy(true); setError('');
    try {
      const opts = await apiRequest('/api/portal/passkey/register-options', { method: 'POST', body: '{}' });
      const { startRegistration } = await import('@simplewebauthn/browser');
      const credential = await startRegistration({ optionsJSON: opts.options });
      const r = await apiRequest('/api/portal/passkey/register-verify', { method: 'POST', body: JSON.stringify({ challengeId: opts.challengeId, credential, label: label.trim() || 'Anahtar' }) });
      setPasskeys(r.passkeys); setLabel('');
      flash('Güvenlik anahtarı kaydedildi.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Kayıt başarısız.';
      setError(msg.includes('timed out') || msg.includes('NotAllowedError') ? 'İşlem iptal edildi veya zaman aşımına uğradı.' : msg);
    } finally { setBusy(false); }
  };

  const remove = async (id: string) => {
    setError('');
    try { const r = await apiRequest(`/api/portal/passkey/${id}`, { method: 'DELETE' }); setPasskeys(r.passkeys); flash('Anahtar kaldırıldı.'); }
    catch (err) { setError(err instanceof Error ? err.message : 'Silinemedi.'); }
  };

  const fmt = (iso: string | null) => { try { return iso ? new Date(iso).toLocaleDateString('tr-TR') : '—'; } catch { return '—'; } };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 space-y-4 max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Güvenlik Anahtarları</h2>
        <p className="text-xs text-slate-500">Passkey (WebAuthn) anahtarınızı kaydedin: parolanızdan sonra ikinci adım olarak parmak izi, yüz tanıma, ekran kilidi veya YubiKey ile doğrulanır. Anahtar yalnızca kaydedildiği alan adında çalışır.</p>
        {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
        <div className="space-y-2">
          {listLoading ? (
            <div className="text-sm text-slate-400">Yükleniyor…</div>
          ) : passkeys && passkeys.length > 0 ? (
            passkeys.map(pk => (
              <div key={pk.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                <Fingerprint size={18} className="text-slate-500 flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900 truncate">{pk.label || 'Anahtar'}</div>
                  <div className="text-xs text-slate-500">{pk.deviceType === 'singleDevice' ? 'Cihaza bağlı' : 'Eşitlenebilir'} · Eklendi: {fmt(pk.createdAt)}{pk.lastUsedAt ? ` · Son kullanım: ${fmt(pk.lastUsedAt)}` : ''}</div>
                </div>
                <button onClick={() => remove(pk.id)} className="text-xs font-bold text-red-600 hover:text-red-700 flex-shrink-0">Kaldır</button>
              </div>
            ))
          ) : (
            <div className="text-sm text-slate-500">Kayıtlı anahtar yok — aşağıdan ilk anahtarınızı ekleyin.</div>
          )}
        </div>
        <div className="pt-2 border-t border-slate-100 space-y-3">
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Anahtar Adı <span className="font-normal text-slate-400">(örn. İş laptopu, YubiKey, Telefon)</span></span>
            <input value={label} onChange={e => setLabel(e.target.value)} placeholder="Anahtar" maxLength={60} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
          <button onClick={register} disabled={busy} className="w-full px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60 flex items-center justify-center gap-2">
            <Fingerprint size={16} /> {busy ? 'Anahtar bekleniyor…' : 'Yeni Anahtar Kaydet'}
          </button>
          <p className="text-xs text-slate-500">İkinci anahtar (yedek) eklemeniz önerilir — örn. bir USB güvenlik anahtarı (YubiKey) veya telefonunuz. Kayıt sırasında tarayıcı, anahtar zaten kayıtlıysa onu tekrar eklemeyi engeller.</p>
        </div>
        <div className="flex justify-end">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">Kapat</button>
        </div>
      </div>
    </div>
  );
}
