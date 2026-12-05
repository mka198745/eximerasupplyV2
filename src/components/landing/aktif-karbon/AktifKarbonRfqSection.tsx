import React, { useState } from 'react';
import { 
  Send, 
  CheckCircle2, 
  Building2, 
  Mail, 
  Phone, 
  MapPin, 
  Boxes, 
  FileText, 
  ShieldCheck, 
  Layers, 
  Sparkles, 
  Anchor 
} from 'lucide-react';
import { CarbonProductGroup } from './aktifKarbonData';

export interface CarbonRfqFormData {
  companyName: string;
  fullName: string;
  email: string;
  phone: string;
  productGroup: CarbonProductGroup | 'all';
  specificGradeOrName: string;
  requiredVolume: string;
  destinationPortOrCity: string;
  incoterm: 'FOB' | 'CFR' | 'CIF' | 'DAP' | 'EXW';
  packagingPreference: string;
  targetApplicationOrContaminant: string;
  notes: string;
}

interface RfqSectionProps {
  isDark: boolean;
  initialTopic?: string;
}

export const AktifKarbonRfqSection: React.FC<RfqSectionProps> = ({ isDark, initialTopic }) => {
  const [formData, setFormData] = useState<CarbonRfqFormData>({
    companyName: '',
    fullName: '',
    email: '',
    phone: '',
    productGroup: 'gac',
    specificGradeOrName: initialTopic || '',
    requiredVolume: '1 FCL (ca. 20-22 MT)',
    destinationPortOrCity: 'Ambarlı / Mersin / İzmir Limanı',
    incoterm: 'CIF',
    packagingPreference: '25 kg Kraft Torba (Paletli / Shrinkli)',
    targetApplicationOrContaminant: 'İçme Suyu / Endüstriyel Su Arıtma',
    notes: ''
  });

  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  React.useEffect(() => {
    if (initialTopic) {
      setFormData(prev => ({ ...prev, specificGradeOrName: initialTopic }));
    }
  }, [initialTopic]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
  };

  return (
    <section id="carbon-rfq-section" className="py-10 sm:py-12 border-t border-slate-200 dark:border-slate-800 w-full max-w-full overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className={`rounded-3xl border p-6 sm:p-10 backdrop-blur-xl relative overflow-hidden ${
          isDark 
            ? 'bg-slate-900/90 border-slate-800 shadow-2xl' 
            : 'bg-white border-slate-200 shadow-xl'
        }`}>
          {/* Subtle background glow */}
          <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left: Info & Trust signals */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2">
                <div className="text-xs font-mono font-bold tracking-widest text-cyan-600 dark:text-cyan-400 uppercase flex items-center gap-1.5">
                  <Send className="w-4 h-4" />
                  <span>B2B TOPTAN SATIŞ & TEKLİF TALEBİ</span>
                </div>
                <h2 className={`text-2xl sm:text-3xl font-black font-display tracking-tight ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}>
                  Aktif Karbon Fiyat Teklifi Alın (RFQ)
                </h2>
                <p className={`text-xs sm:text-sm leading-relaxed ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}>
                  Tesisinizin yıllık veya proje bazlı aktif karbon hammadde gereksinimleri için 
                  doğrudan üretici tabanlı rekabetçi CIF, FOB veya kapı teslimi teklifinizi 
                  24 saat içerisinde teknik analiz raporuyla birlikte sunuyoruz.
                </p>
              </div>

              <div className="space-y-3 text-xs font-mono">
                <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>ASTM D4607 & NSF/ANSI 61 Kalite Güvencesi</span>
                </div>
                <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                  <Anchor className="w-4 h-4 text-cyan-500 shrink-0" />
                  <span>Dünya Limanlarına Esnek Incoterms (CIF/FOB/DAP)</span>
                </div>
                <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                  <Boxes className="w-4 h-4 text-blue-500 shrink-0" />
                  <span>25 kg Torbalı & 500/1000 kg Big Bag Seçenekleri</span>
                </div>
              </div>

              <div className={`p-4 rounded-2xl border ${
                isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400 font-bold uppercase mb-1">
                  Doğrudan İletişim:
                </div>
                <div className="text-xs font-sans text-slate-700 dark:text-slate-300">
                  Endüstriyel Teknik Satış Masası: <strong className="text-slate-900 dark:text-white font-mono">b2b@eximera.com</strong>
                </div>
              </div>
            </div>

            {/* Right: Form */}
            <div className="lg:col-span-7">
              {isSubmitted ? (
                <div className="p-8 text-center space-y-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-500 mx-auto flex items-center justify-center">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Talebiniz Başarıyla Alındı!
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                    Aktif karbon teknik satış mühendisimiz <strong>{formData.companyName || 'şirketiniz'}</strong> için 
                    <strong> {formData.requiredVolume}</strong> hacmindeki teklif dosyasını ve TDS/COA belgelerini hazırlamaktadır. 
                    En geç 24 saat içinde sizinle iletişime geçeceğiz.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsSubmitted(false)}
                    className="px-5 py-2 rounded-xl bg-cyan-600 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Yeni Teklif Talebi Oluştur
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4 text-xs font-mono">
                  
                  {/* Row 1: Company & Name */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1">Firma / Kurum Adı *</label>
                      <input
                        type="text"
                        required
                        placeholder="Örn: Arıtma Sistemleri Ltd. Şti."
                        value={formData.companyName}
                        onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                        className={`w-full px-3 py-2.5 rounded-xl border outline-none ${
                          isDark ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1">Yetkili Ad Soyad *</label>
                      <input
                        type="text"
                        required
                        placeholder="Ad Soyad"
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        className={`w-full px-3 py-2.5 rounded-xl border outline-none ${
                          isDark ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Row 2: Email & Phone */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1">Kurumsal E-Posta *</label>
                      <input
                        type="email"
                        required
                        placeholder="ornek@sirketiniz.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className={`w-full px-3 py-2.5 rounded-xl border outline-none ${
                          isDark ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1">Telefon / WhatsApp *</label>
                      <input
                        type="tel"
                        required
                        placeholder="+90 5XX XXX XX XX"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className={`w-full px-3 py-2.5 rounded-xl border outline-none ${
                          isDark ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Row 3: Product Group & Specific Grade */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1">Ürün Tipi / Grubu</label>
                      <select
                        value={formData.productGroup}
                        onChange={(e) => setFormData({ ...formData, productGroup: e.target.value as any })}
                        className={`w-full px-3 py-2.5 rounded-xl border outline-none ${
                          isDark ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                        }`}
                      >
                        <option value="gac">Granüler (GAC - 8x30 / 12x40)</option>
                        <option value="pac">Toz (PAC - Odun / Kömür)</option>
                        <option value="pelletized">Pelletize (4mm / 3mm Gaz)</option>
                        <option value="impregnated">Empregne (KOH / Asit / H2S)</option>
                        <option value="reactivated">Reaktive Karbon (Ekonomik)</option>
                        <option value="special_application">Özel (Altın CIP / İlaç USP)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1">Tercih Edilen Kalite / Kod</label>
                      <input
                        type="text"
                        placeholder="Örn: Coconut 8x30 Iodine 1000 veya EX-GAC-CS1000"
                        value={formData.specificGradeOrName}
                        onChange={(e) => setFormData({ ...formData, specificGradeOrName: e.target.value })}
                        className={`w-full px-3 py-2.5 rounded-xl border outline-none ${
                          isDark ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Row 4: Volume & Packaging */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1">Talep Miktarı</label>
                      <select
                        value={formData.requiredVolume}
                        onChange={(e) => setFormData({ ...formData, requiredVolume: e.target.value })}
                        className={`w-full px-3 py-2.5 rounded-xl border outline-none ${
                          isDark ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                        }`}
                      >
                        <option value="1 FCL (ca. 20-22 MT)">1 FCL (~20-22 MT)</option>
                        <option value="2-5 FCL (Proje / Kontrat)">2 - 5 FCL (Düzenli Sevkiyat)</option>
                        <option value="10+ FCL (Yıllık Tedarik)">10+ FCL (Yıllık Çerçeve Anlaşma)</option>
                        <option value="Paletli Parsiyel LCL (3-10 MT)">Paletli Parsiyel LCL (3 - 10 MT)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1">Teslimat (Incoterm)</label>
                      <select
                        value={formData.incoterm}
                        onChange={(e) => setFormData({ ...formData, incoterm: e.target.value as any })}
                        className={`w-full px-3 py-2.5 rounded-xl border outline-none ${
                          isDark ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                        }`}
                      >
                        <option value="CIF">CIF (Varış Limanı Sigortalı)</option>
                        <option value="FOB">FOB (Menşe Liman)</option>
                        <option value="CFR">CFR (Navlun Dahil)</option>
                        <option value="DAP">DAP (Fabrika / Tesis Teslim)</option>
                        <option value="EXW">EXW (Depo Teslim)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1">Paketleme</label>
                      <select
                        value={formData.packagingPreference}
                        onChange={(e) => setFormData({ ...formData, packagingPreference: e.target.value })}
                        className={`w-full px-3 py-2.5 rounded-xl border outline-none ${
                          isDark ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                        }`}
                      >
                        <option value="25 kg Kraft Torba (Paletli / Shrinkli)">25 kg Kraft Torba (Paletli)</option>
                        <option value="500 kg UV Big Bag">500 kg Big Bag</option>
                        <option value="1000 kg Jumbo Big Bag">1000 kg Jumbo Big Bag</option>
                        <option value="Dökme Silobas / Konteyner Liner">Dökme Konteyner Liner</option>
                      </select>
                    </div>
                  </div>

                  {/* Row 5: Destination Port & Notes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1">Varış Limanı veya Şehir:</label>
                      <input
                        type="text"
                        placeholder="Örn: Mersin Limanı / Ambarlı / İzmir"
                        value={formData.destinationPortOrCity}
                        onChange={(e) => setFormData({ ...formData, destinationPortOrCity: e.target.value })}
                        className={`w-full px-3 py-2.5 rounded-xl border outline-none ${
                          isDark ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1">Hedef Kirletici / Proses:</label>
                      <input
                        type="text"
                        placeholder="Örn: RO Klor Giderme / H2S Tutma"
                        value={formData.targetApplicationOrContaminant}
                        onChange={(e) => setFormData({ ...formData, targetApplicationOrContaminant: e.target.value })}
                        className={`w-full px-3 py-2.5 rounded-xl border outline-none ${
                          isDark ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                        }`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 mb-1">Özel Teknik Şartname Notları & Açıklama:</label>
                    <textarea
                      rows={3}
                      placeholder="Şartname parametreleri (İyot, Sertlik, pH, Kül limitleri vb.) veya özel sevkiyat talepleri..."
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      className={`w-full px-3 py-2.5 rounded-xl border outline-none font-sans ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                      }`}
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full py-3.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 active:scale-[0.98] text-white font-bold text-xs sm:text-sm shadow-lg shadow-cyan-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>Fiyat Teklifi ve TDS Talebini Gönder (24 Saat İçinde Yanıt)</span>
                    </button>
                  </div>
                </form>
              )}
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
export default AktifKarbonRfqSection;
