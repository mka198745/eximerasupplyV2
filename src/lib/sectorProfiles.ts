/**
 * EXIMERA — İş Portalı Sektör Profil Registry (Talep 28)
 *
 * 10 sektörün her biri "ayrı portal" görünümü sunar (kendi route'u, giriş ekranı,
 * terminolojisi, navigasyonu) ama kod TEK bileşen setiyle çalışır. Yeni sektör =
 * bu registry'e yeni kayıt (server tarafında WORK_SECTORS + WORK_ROLE_LABELS ile
 * senkron tutulur).
 */
import type { LucideIcon } from 'lucide-react';
import {
  Factory, Building, Handshake, Warehouse, Truck, ShieldCheck,
  FileSearch, Container, Scale, Boxes, Building2, Wrench,
} from 'lucide-react';

export type PortalGroup = 'uretici' | 'hizmet';

export interface SectorProfile {
  id: string;
  group: PortalGroup;
  label: string;
  icon: LucideIcon;
  tagline: string;
  /** P0 iskelet navigasyonu — P1/P2'de sektör modülleriyle genişler */
  nav: Array<{ id: string; label: string }>;
  /** Terminoloji sözlüğü — arayüz metinleri sektör diline bükülür */
  terms: Record<string, string>;
}

export const SECTOR_PROFILES: Record<string, SectorProfile> = {
  // ── Grup 1: Üreticiler ──
  kucuk_isletme: {
    id: 'kucuk_isletme', group: 'uretici', label: 'Küçük İşletme', icon: Wrench,
    tagline: 'Küçük işletmeler için üretim portalı',
    nav: [{ id: 'dashboard', label: 'Genel Bakış' }, { id: 'profile', label: 'Firma Profilim' }, { id: 'factories', label: 'Fabrikalarım' }, { id: 'products', label: 'Ürünler' }, { id: 'capacity', label: 'Kapasite' }, { id: 'rfq', label: 'Teklifler (RFQ)' }, { id: 'orders', label: 'Siparişler (EXM-PO)' }, { id: 'quality', label: 'Kalite & Paketleme' }, { id: 'finance', label: 'Fatura & Ödemeler' }, { id: 'messages', label: 'Mesajlar' }, { id: 'ai', label: 'AI Asistanlar' }, { id: 'reports', label: 'Raporlar' }, { id: 'documents', label: 'Belgelerim' }, { id: 'audits', label: 'Denetimler' }, { id: 'users', label: 'Kullanıcı Yönetimi' }],
    terms: { is_emri: 'İş Emri', uretim: 'Üretim', siparis: 'Sipariş' },
  },
  orta_olcek: {
    id: 'orta_olcek', group: 'uretici', label: 'Orta Ölçekli İşletme', icon: Building,
    tagline: 'Orta ölçekli işletmeler için üretim portalı',
    nav: [{ id: 'dashboard', label: 'Genel Bakış' }, { id: 'profile', label: 'Firma Profilim' }, { id: 'factories', label: 'Fabrikalarım' }, { id: 'products', label: 'Ürünler' }, { id: 'capacity', label: 'Kapasite' }, { id: 'rfq', label: 'Teklifler (RFQ)' }, { id: 'orders', label: 'Siparişler (EXM-PO)' }, { id: 'quality', label: 'Kalite & Paketleme' }, { id: 'finance', label: 'Fatura & Ödemeler' }, { id: 'messages', label: 'Mesajlar' }, { id: 'ai', label: 'AI Asistanlar' }, { id: 'reports', label: 'Raporlar' }, { id: 'documents', label: 'Belgelerim' }, { id: 'audits', label: 'Denetimler' }, { id: 'users', label: 'Kullanıcı Yönetimi' }],
    terms: { is_emri: 'İş Emri', uretim: 'Üretim', siparis: 'Sipariş' },
  },
  kooperatif: {
    id: 'kooperatif', group: 'uretici', label: 'Üretim Kooperatifi', icon: Handshake,
    tagline: 'Üretim kooperatifleri için üretim portalı',
    nav: [{ id: 'dashboard', label: 'Genel Bakış' }, { id: 'profile', label: 'Firma Profilim' }, { id: 'factories', label: 'Fabrikalarım' }, { id: 'products', label: 'Ürünler' }, { id: 'capacity', label: 'Kapasite' }, { id: 'rfq', label: 'Teklifler (RFQ)' }, { id: 'orders', label: 'Siparişler (EXM-PO)' }, { id: 'quality', label: 'Kalite & Paketleme' }, { id: 'finance', label: 'Fatura & Ödemeler' }, { id: 'messages', label: 'Mesajlar' }, { id: 'ai', label: 'AI Asistanlar' }, { id: 'reports', label: 'Raporlar' }, { id: 'documents', label: 'Belgelerim' }, { id: 'audits', label: 'Denetimler' }, { id: 'users', label: 'Kullanıcı Yönetimi' }],
    terms: { is_emri: 'İş Emri', uretim: 'Üretim', siparis: 'Sipariş', uye: 'Üye' },
  },
  fabrika: {
    id: 'fabrika', group: 'uretici', label: 'Fabrika', icon: Factory,
    tagline: 'Fabrikalar için üretim portalı',
    nav: [{ id: 'dashboard', label: 'Genel Bakış' }, { id: 'profile', label: 'Firma Profilim' }, { id: 'factories', label: 'Fabrikalarım' }, { id: 'products', label: 'Ürünler' }, { id: 'capacity', label: 'Kapasite' }, { id: 'rfq', label: 'Teklifler (RFQ)' }, { id: 'orders', label: 'Siparişler (EXM-PO)' }, { id: 'quality', label: 'Kalite & Paketleme' }, { id: 'finance', label: 'Fatura & Ödemeler' }, { id: 'messages', label: 'Mesajlar' }, { id: 'ai', label: 'AI Asistanlar' }, { id: 'reports', label: 'Raporlar' }, { id: 'documents', label: 'Belgelerim' }, { id: 'audits', label: 'Denetimler' }, { id: 'users', label: 'Kullanıcı Yönetimi' }],
    terms: { is_emri: 'İş Emri', uretim: 'Üretim', siparis: 'Sipariş' },
  },
  // ── Grup 2: Hizmet Sağlayıcılar ──
  forwarder: {
    id: 'forwarder', group: 'hizmet', label: 'Forwarder Acentesi', icon: Container,
    tagline: 'Forwarder acenteleri için operasyon portalı',
    nav: [{ id: 'dashboard', label: 'Panel' }, { id: 'company', label: 'Firma Profili' }, { id: 'users', label: 'Kullanıcılar' }],
    terms: { is_emri: 'Booking', uretim: 'Operasyon', siparis: 'Sevkiyat' },
  },
  sigorta: {
    id: 'sigorta', group: 'hizmet', label: 'Sigorta Acentesi', icon: ShieldCheck,
    tagline: 'Sigorta acenteleri için operasyon portalı',
    nav: [{ id: 'dashboard', label: 'Panel' }, { id: 'company', label: 'Firma Profili' }, { id: 'users', label: 'Kullanıcılar' }],
    terms: { is_emri: 'Poliçe Talebi', uretim: 'Operasyon', siparis: 'Poliçe' },
  },
  gozetim: {
    id: 'gozetim', group: 'hizmet', label: 'Gözetim Firması', icon: FileSearch,
    tagline: 'Gözetim firmaları için operasyon portalı',
    nav: [{ id: 'dashboard', label: 'Panel' }, { id: 'company', label: 'Firma Profili' }, { id: 'users', label: 'Kullanıcılar' }],
    terms: { is_emri: 'Gözetim Talebi', uretim: 'Operasyon', siparis: 'Gözetim' },
  },
  ic_nakliye: {
    id: 'ic_nakliye', group: 'hizmet', label: 'İç Nakliye Firması', icon: Truck,
    tagline: 'İç nakliye firmaları için operasyon portalı',
    nav: [{ id: 'dashboard', label: 'Panel' }, { id: 'company', label: 'Firma Profili' }, { id: 'users', label: 'Kullanıcılar' }],
    terms: { is_emri: 'Sefer Emri', uretim: 'Operasyon', siparis: 'Sefer' },
  },
  gumruk: {
    id: 'gumruk', group: 'hizmet', label: 'Gümrük Müşavirliği', icon: Scale,
    tagline: 'Gümrük müşavirlikleri için operasyon portalı',
    nav: [{ id: 'dashboard', label: 'Panel' }, { id: 'company', label: 'Firma Profili' }, { id: 'users', label: 'Kullanıcılar' }],
    terms: { is_emri: 'Beyanname Talebi', uretim: 'Operasyon', siparis: 'Beyanname' },
  },
  antrepo: {
    id: 'antrepo', group: 'hizmet', label: 'Antrepo', icon: Warehouse,
    tagline: 'Antrepolar için operasyon portalı',
    nav: [{ id: 'dashboard', label: 'Panel' }, { id: 'company', label: 'Firma Profili' }, { id: 'users', label: 'Kullanıcılar' }],
    terms: { is_emri: 'Depolama Talebi', uretim: 'Operasyon', siparis: 'Antrepo İşlemi', stok: 'Stok' },
  },
};

export const GROUP_LABELS: Record<PortalGroup, string> = {
  uretici: 'Üretici Portalı',
  hizmet: 'Hizmet Sağlayıcı Portalı',
};

/** Grup içindeki sektörler (registry sırasını korur) */
export function sectorsOfGroup(group: PortalGroup): SectorProfile[] {
  return Object.values(SECTOR_PROFILES).filter(p => p.group === group);
}

/** API base: grup → /api/producer | /api/service */
export function apiBaseOf(group: PortalGroup): string {
  return group === 'uretici' ? '/api/producer' : '/api/service';
}

/** Admin görünümü başlığı — admin paneli sekmeleri için */
export function adminTitleOf(group: PortalGroup): string {
  return group === 'uretici' ? 'Üretici Portalı' : 'Hizmet Portalı';
}

/** Satış partneri (P3) yer tutucusu — iskelet adı */
export const PARTNER_PLACEHOLDER_ICON = Building2;
