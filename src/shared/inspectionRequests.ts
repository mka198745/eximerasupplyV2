/** Faz 3: tarayıcı/sunucu ortak talep sözleşmesi. Ölçüm/rapor sonucu içermez. */
export const REQUEST_TYPES = {
  quotation_required: 'Teklif Gerekli', direct_assignment: 'Doğrudan Atama',
  contract_rate: 'Sözleşmeli Tarife', emergency_assignment: 'Acil Atama',
} as const;
export const REQUEST_STATUSES: Record<string, string> = { draft: 'Taslak', sent: 'Firmalara Gönderildi', cancelled: 'İptal Edildi' };
export const REQUEST_TEXT_FIELDS = {
  internal_ref: 'İç Referans (firmaya gösterilmez)',
  location_country: 'Operasyon Ülkesi', location_city: 'Operasyon Şehri', location_name: 'Tesis / Liman / Depo',
  location_address: 'Operasyon Adresi', location_contact: 'Saha İrtibat Bilgisi', location_geo: 'Konum / Koordinat',
  commodity_name: 'Emtia Adı', trade_name: 'Ticari Ad', product_desc: 'Ürün Açıklaması', hs_code: 'GTİP / HS Kodu',
  product_standard: 'Ürün Standardı', origin_country: 'Menşe Ülke', quantity_unit: 'Miktar Birimi',
  packaging_type: 'Ambalaj Türü', container_type: 'Konteyner Türü', lot_no: 'Lot / Parti No',
  scope_summary: 'Gözetim Kapsamı', required_standard: 'İstenen Standart / Yöntem', special_instructions: 'Firmayla Paylaşılacak Özel Talimatlar',
} as const;
export const REQUEST_DATE_FIELDS = {
  request_date: 'Talep Tarihi', planned_date: 'Planlanan Operasyon Tarihi', quote_deadline: 'Teklif Son Tarihi',
  report_due_date: 'Rapor Teslim Tarihi', produced_at: 'Üretim Tarihi', expires_at: 'Son Kullanma Tarihi',
} as const;
export const REQUEST_NUMBER_FIELDS = {
  quantity: 'Miktar', net_weight_kg: 'Net Ağırlık (kg)', gross_weight_kg: 'Brüt Ağırlık (kg)',
  package_count: 'Paket Sayısı', pallet_count: 'Palet Sayısı', container_count: 'Konteyner Sayısı',
} as const;
export const REQUEST_FLAGS = { sample_required: 'Numune Gerekli', test_required: 'Laboratuvar Testi Gerekli', photo_required: 'Fotoğraf Gerekli', video_required: 'Video Gerekli' } as const;
export const REQUEST_DOCUMENT_CATEGORIES: Record<string, string> = {
  technical_spec: 'Teknik Şartname', packing_list: 'Çeki Listesi', invoice: 'Fatura',
  certificate: 'Sertifika / Analiz Belgesi', checklist: 'Kontrol Listesi', other: 'Diğer',
};
export interface ChecklistItem { code: string; title: string; method: string; acceptance: string; unit: string }
export interface ChecklistTemplate { id: string; name: string; version: number; items: ChecklistItem[] }
export interface RequestRecord {
  id: string; request_no: string; status: string; priority: string; request_type: keyof typeof REQUEST_TYPES;
  service_keys: string[]; commodity_name: string; location_country: string; location_city: string;
  scope_summary: string; report_language: string; report_format: string; created_at: string;
  [key: string]: unknown;
}
export interface RequestDocument { id: string; title: string; category: string; file_name: string; mime_type: string; file_size: number; share_with_firm?: number; created_at: string }
export interface RequestDetail {
  request: RequestRecord; documents: RequestDocument[]; checklists: ChecklistTemplate[];
  assignments?: { id: string; company_id: string; company_name: string; status: string; assigned_at: string }[];
  timeline: { id: string; prev_status: string | null; new_status: string; note?: string; actor?: string; created_at: string }[];
}
