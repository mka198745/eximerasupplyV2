import React from 'react';
import { ShieldCheck, ArrowRight, CheckCircle } from 'lucide-react';
import { CoffeeProductGroup, CoffeeProcessingMethod } from './kahveData';

export interface RfqFormData {
  companyName: string;
  fullName: string;
  email: string;
  phone: string;
  coffeeGroup: CoffeeProductGroup | string;
  origin: string;
  processingMethod: CoffeeProcessingMethod | string;
  requiredQuantity: string;
  destinationPort: string;
  incoterm: string;
  notes: string;
}

interface KahveRfqSectionProps {
  isDark: boolean;
  rfqForm: RfqFormData;
  setRfqForm: React.Dispatch<React.SetStateAction<RfqFormData>>;
  rfqSubmitted: boolean;
  setRfqSubmitted: (sub: boolean) => void;
}

export const KahveRfqSection: React.FC<KahveRfqSectionProps> = ({
  isDark,
  rfqForm,
  setRfqForm,
  rfqSubmitted,
  setRfqSubmitted,
}) => {
  return (
    <section 
      id="rfq-section" 
      className={`py-16 border-b scroll-mt-24 transition-colors ${
        isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200'
      }`}
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div 
          className={`p-8 sm:p-10 rounded-3xl border shadow-2xl space-y-8 transition-all ${
            isDark 
              ? 'bg-slate-950 border-slate-800 shadow-black/40' 
              : 'bg-white border-slate-200 shadow-xl shadow-slate-200/50'
          }`}
        >
          <div className={`border-b pb-6 text-center sm:text-left ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold font-mono uppercase mb-2 ${
              isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-100 text-amber-900 font-bold'
            }`}>
              HIZLI TEKLİF & KONTİNJAN
            </div>
            <h2 className={`text-2xl sm:text-3xl font-extrabold font-display ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Kurumsal B2B Kahve Teklifi Al (RFQ)
            </h2>
            <p className={`text-xs sm:text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              İhtiyacınız olan kahve türü, menşei, miktar ve teslim limanını belirtin; satış ekibimiz 24 saat içinde detaylı proforma ve navlun teklifinizi hazırlasın.
            </p>
          </div>

          {rfqSubmitted ? (
            <div className={`p-8 rounded-2xl border text-center space-y-4 animate-fadeIn ${
              isDark ? 'bg-emerald-950/40 border-emerald-800/50' : 'bg-emerald-50 border-emerald-300'
            }`}>
              <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto" />
              <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Kahve RFQ Talebiniz Başarıyla Alındı
              </h3>
              <p className={`text-xs max-w-md mx-auto ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Talebiniz Kahve Masası (Coffee Desk) uzmanlarımıza iletilmiştir. İlgili menşe kotası ve güncel FOB/CIF navlun hesaplanarak <strong className={isDark ? 'text-white' : 'text-slate-900'}>{rfqForm.email}</strong> adresinize iletilecektir.
              </p>
              <button
                type="button"
                onClick={() => setRfqSubmitted(false)}
                className={`px-5 py-2.5 rounded-xl text-xs font-semibold ${
                  isDark ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-900'
                }`}
              >
                Yeni Bir Teklif Talebi Gönder
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setRfqSubmitted(true);
              }}
              className="space-y-6 text-xs"
            >
              {/* Section A: Company Information */}
              <div className="space-y-4">
                <h3 className={`text-xs font-bold uppercase tracking-wider font-mono ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
                  1. Kurumsal Bilgiler
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={`block font-medium mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700 font-semibold'}`}>
                      Şirket Ünvanı *
                    </label>
                    <input
                      type="text"
                      required
                      value={rfqForm.companyName}
                      onChange={(e) => setRfqForm({ ...rfqForm, companyName: e.target.value })}
                      placeholder="Örn: Atlas Coffee Roasters A.Ş."
                      className={`w-full rounded-xl px-3 py-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                        isDark 
                          ? 'bg-slate-900 border border-slate-800 text-white placeholder-slate-500' 
                          : 'bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block font-medium mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700 font-semibold'}`}>
                      Yetkili Adı Soyadı *
                    </label>
                    <input
                      type="text"
                      required
                      value={rfqForm.fullName}
                      onChange={(e) => setRfqForm({ ...rfqForm, fullName: e.target.value })}
                      placeholder="Örn: Ahmet Yılmaz"
                      className={`w-full rounded-xl px-3 py-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                        isDark 
                          ? 'bg-slate-900 border border-slate-800 text-white placeholder-slate-500' 
                          : 'bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block font-medium mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700 font-semibold'}`}>
                      Kurumsal E-Posta *
                    </label>
                    <input
                      type="email"
                      required
                      value={rfqForm.email}
                      onChange={(e) => setRfqForm({ ...rfqForm, email: e.target.value })}
                      placeholder="sourcing@atlascoffee.com"
                      className={`w-full rounded-xl px-3 py-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                        isDark 
                          ? 'bg-slate-900 border border-slate-800 text-white placeholder-slate-500' 
                          : 'bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block font-medium mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700 font-semibold'}`}>
                      Telefon / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      value={rfqForm.phone}
                      onChange={(e) => setRfqForm({ ...rfqForm, phone: e.target.value })}
                      placeholder="+90 532 000 00 00"
                      className={`w-full rounded-xl px-3 py-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                        isDark 
                          ? 'bg-slate-900 border border-slate-800 text-white placeholder-slate-500' 
                          : 'bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white'
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Section B: Product Requirements */}
              <div className={`space-y-4 pt-4 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <h3 className={`text-xs font-bold uppercase tracking-wider font-mono ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
                  2. Talep Edilen Kahve Spesifikasyonu
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={`block font-medium mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700 font-semibold'}`}>
                      Kahve Grubu
                    </label>
                    <select
                      value={rfqForm.coffeeGroup}
                      onChange={(e) => setRfqForm({ ...rfqForm, coffeeGroup: e.target.value })}
                      className={`w-full rounded-xl px-3 py-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                        isDark 
                          ? 'bg-slate-900 border border-slate-800 text-white' 
                          : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                      }`}
                    >
                      <option value="green_coffee">Yeşil Kahve (Green Coffee)</option>
                      <option value="specialty_coffee">Specialty Coffee (85+ SCA)</option>
                      <option value="roasted_coffee">Kavrulmuş Çekirdek</option>
                      <option value="ground_coffee">Öğütülmüş Kahve</option>
                      <option value="coffee_derivatives">Sıvı Ekstrakt / Hazır Kahve</option>
                    </select>
                  </div>

                  <div>
                    <label className={`block font-medium mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700 font-semibold'}`}>
                      Menşe Tercihi
                    </label>
                    <select
                      value={rfqForm.origin}
                      onChange={(e) => setRfqForm({ ...rfqForm, origin: e.target.value })}
                      className={`w-full rounded-xl px-3 py-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                        isDark 
                          ? 'bg-slate-900 border border-slate-800 text-white' 
                          : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                      }`}
                    >
                      <option value="Brazil">Brezilya (Santos / Cerrado)</option>
                      <option value="Colombia">Kolombiya (Huila / Excelso)</option>
                      <option value="Ethiopia">Etiyopya (Yirgacheffe / Sidama)</option>
                      <option value="Vietnam">Vietnam (Robusta Screen 18)</option>
                      <option value="Guatemala">Guatemala (Antigua SHB)</option>
                      <option value="Honduras">Honduras (Marcala SHG)</option>
                      <option value="Indonesia">Endonezya (Sumatra Mandheling)</option>
                      <option value="Kenya">Kenya (Nyeri AA)</option>
                      <option value="Other">Diğer / Karışık Harman</option>
                    </select>
                  </div>

                  <div>
                    <label className={`block font-medium mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700 font-semibold'}`}>
                      İşleme Yöntemi
                    </label>
                    <select
                      value={rfqForm.processingMethod}
                      onChange={(e) => setRfqForm({ ...rfqForm, processingMethod: e.target.value })}
                      className={`w-full rounded-xl px-3 py-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                        isDark 
                          ? 'bg-slate-900 border border-slate-800 text-white' 
                          : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                      }`}
                    >
                      <option value="Natural">Natural (Doğal Güneşte)</option>
                      <option value="Washed">Washed (Tam Yıkanmış)</option>
                      <option value="Honey">Honey / Pulped Natural</option>
                      <option value="Anaerobic">Anaerobic / Fermantasyon</option>
                      <option value="Wet-Hulled">Wet-Hulled (Giling Basah)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={`block font-medium mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700 font-semibold'}`}>
                      Talep Edilen Miktar *
                    </label>
                    <input
                      type="text"
                      required
                      value={rfqForm.requiredQuantity}
                      onChange={(e) => setRfqForm({ ...rfqForm, requiredQuantity: e.target.value })}
                      placeholder="Örn: 1 FCL (19.2 MT) veya 20 Çuval"
                      className={`w-full rounded-xl px-3 py-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                        isDark 
                          ? 'bg-slate-900 border border-slate-800 text-white placeholder-slate-500' 
                          : 'bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block font-medium mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700 font-semibold'}`}>
                      Varış Limanı / Ülke
                    </label>
                    <input
                      type="text"
                      value={rfqForm.destinationPort}
                      onChange={(e) => setRfqForm({ ...rfqForm, destinationPort: e.target.value })}
                      placeholder="Örn: Ambarlı Limanı / İstanbul"
                      className={`w-full rounded-xl px-3 py-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                        isDark 
                          ? 'bg-slate-900 border border-slate-800 text-white placeholder-slate-500' 
                          : 'bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block font-medium mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700 font-semibold'}`}>
                      Incoterms Tercihi
                    </label>
                    <select
                      value={rfqForm.incoterm}
                      onChange={(e) => setRfqForm({ ...rfqForm, incoterm: e.target.value })}
                      className={`w-full rounded-xl px-3 py-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                        isDark 
                          ? 'bg-slate-900 border border-slate-800 text-white' 
                          : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                      }`}
                    >
                      <option value="CIF">CIF (Navlun & Sigorta Dahil Liman)</option>
                      <option value="CFR">CFR (Navlun Dahil)</option>
                      <option value="FOB">FOB (Menşe Limanı Yükleme)</option>
                      <option value="DAP">DAP (Kapıya Teslimat)</option>
                      <option value="FCA">FCA (Antrepo Teslim)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className={`block font-medium mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700 font-semibold'}`}>
                    Özel Teknik Gereksinimler & Notlar
                  </label>
                  <textarea
                    rows={3}
                    value={rfqForm.notes}
                    onChange={(e) => setRfqForm({ ...rfqForm, notes: e.target.value })}
                    placeholder="Elek standardı (Screen 17/18), maksimum nem oranı (%11.5 altı), cupping lezzet beklentileri veya yıllık kontrat planlamanız..."
                    className={`w-full rounded-xl p-3 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                      isDark 
                        ? 'bg-slate-900 border border-slate-800 text-white placeholder-slate-500' 
                        : 'bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white'
                    }`}
                  />
                </div>
              </div>

              <div className={`pt-4 border-t flex flex-col sm:flex-row items-center justify-between gap-4 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className={`text-xs flex items-center gap-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Bilgileriniz gizlilik sözleşmesi kapsamında korunur ve 24 saatte teklif iletilir.</span>
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold text-sm shadow-xl shadow-amber-500/20 transition-all flex items-center justify-center gap-2"
                >
                  <span>Kahve Teklifi Al (RFQ Gönder)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
