import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  CalendarDays,
  KeyRound,
  Lock,
  ShieldCheck,
  UserCog,
  X
} from 'lucide-react';
import { apiRequest } from '../../utils/databaseState';
import { cn } from '../../utils/cn';
import { PasskeyManager } from './PasskeyManager';

interface AdminProfile {
  username: string;
  role: string;
  createdAt: string;
  temporaryUntil: number | null;
}

interface AdminProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AdminProfileModal({ isOpen, onClose }: AdminProfileModalProps) {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [error, setError] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [success, setSuccess] = useState('');

  async function loadProfile() {
    setError('');
    try {
      const data = await apiRequest('/api/storage/profile');
      setProfile(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin profili alınamadı.');
    }
  }

  useEffect(() => {
    if (isOpen) {
      setSuccess('');
      void loadProfile();
    }
  }, [isOpen]);

  const handlePasswordSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (newPassword.length < 12) {
      setError('Yeni parola en az 12 karakter olmalıdır.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Yeni parolalar eşleşmiyor.');
      return;
    }
    if (!confirm('Parola değiştirilecek. Devam edilsin mi?')) return;

    setIsSaving(true);
    try {
      await apiRequest('/api/storage/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword })
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Parolanız güncellendi. Diğer oturumlar güvenlik nedeniyle kapatıldı.');
      await loadProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Parola güncellenemedi.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Admin profili"
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-7 space-y-6"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg border border-indigo-400/20">
              <UserCog size={20} />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">Admin Profili</h2>
              <p className="text-xs text-slate-500">SQLite oturum ve hesap bilgileri</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Paneli kapat"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X size={18} />
          </button>
        </header>

        {error && (
          <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm p-3.5">
            {error}
          </div>
        )}
        {success && (
          <div role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm p-3.5">
            {success}
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 p-5 space-y-4">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
            <ShieldCheck size={16} className="text-emerald-500" />
            Yönetici Bilgileri
          </h3>
          {profile ? (
            <dl className="grid grid-cols-1 gap-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Kullanıcı Adı</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 break-all text-right">{profile.username}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Rol</dt>
                <dd className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                  <BadgeCheck size={14} />
                  {profile.role}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Hesap Oluşturma</dt>
                <dd className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                  <CalendarDays size={14} className="text-slate-400" />
                  {new Date(profile.createdAt).toLocaleString('tr-TR')}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Hesap Durumu</dt>
                <dd className="font-semibold text-slate-700 dark:text-slate-200">
                  {profile.temporaryUntil ? `Geçici (bitiş: ${new Date(profile.temporaryUntil).toLocaleString('tr-TR')})` : 'Kalıcı'}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-slate-500">Profil yükleniyor...</p>
          )}
        </section>

        <form onSubmit={handlePasswordSubmit} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
            <KeyRound size={16} className="text-blue-600" />
            Şifre Değiştir
          </h3>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Mevcut Şifre
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className={cn(
                'mt-1.5 w-full rounded-xl bg-slate-50 border border-slate-300 px-4 py-3 text-sm font-medium',
                'focus:bg-white dark:focus:bg-slate-950 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10'
              )}
            />
          </label>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Yeni Şifre (en az 12 karakter)
            <input
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className={cn(
                'mt-1.5 w-full rounded-xl bg-slate-50 border border-slate-300 px-4 py-3 text-sm font-medium',
                'focus:bg-white dark:focus:bg-slate-950 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10'
              )}
            />
          </label>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Yeni Şifreyi Yeniden Gir
            <input
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className={cn(
                'mt-1.5 w-full rounded-xl bg-slate-50 border border-slate-300 px-4 py-3 text-sm font-medium',
                'focus:bg-white dark:focus:bg-slate-950 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10'
              )}
            />
          </label>
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <Lock size={12} />
            Şifre scrypt ile hash’lenerek SQLite veritabanında saklanır.
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-bold py-3.5 shadow-lg shadow-blue-600/20 transition-colors cursor-pointer"
          >
            {isSaving ? 'Güncelleniyor...' : 'Şifreyi Güncelle'}
          </button>
        </form>
        <PasskeyManager />
      </div>
    </div>
  );
}
