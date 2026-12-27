"use client";
export function InspectionPhase8Guide({ onOpen }: { onOpen: () => void }) {
  return (
    <section className="min-w-0 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
        Faz 8 · Raporlama ve dokümantasyon
      </p>
      <h3 className="mt-1 text-lg font-bold text-slate-900">
        Taslak rapordan EXIMERA onayına
      </h3>
      <p className="mt-2 text-sm text-slate-700">
        Rapor içeriğini hazırlayın, onaysız PDF’yi kontrol edin ve değişmez
        sürüm olarak EXIMERA’ya sunun. İnceleme ve revizyon geçmişi korunur.
        Nihai onay yalnız farklı bir EXIMERA yetkilisinin açık kararıyla
        kaydedilir; kalite engelleri aşılmaz.
      </p>
      <button
        type="button"
        onClick={onOpen}
        className="mt-3 min-h-11 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800"
      >
        Faz 8 Raporlarını Aç
      </button>
      <p className="mt-2 text-xs text-slate-600">
        Sol menü: Raporlar ve Dokümanlar. Her PDF yetkili indirilir; demo
        raporları bütün sayfalarda TEST ONLY / DEMO kalır.
      </p>
    </section>
  );
}
