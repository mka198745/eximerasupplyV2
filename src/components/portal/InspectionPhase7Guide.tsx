"use client";

/** Shared entry point; never seeds data or bypasses workflow permissions. */
export function InspectionPhase7Guide({ onOpen }: { onOpen: () => void }) {
  return (
    <section className="min-w-0 rounded-xl border border-blue-200 bg-blue-50 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
        Faz 7 · Kalite akışı
      </p>
      <h3 className="mt-1 text-lg font-bold text-slate-900">
        Numuneden düzeltici faaliyete
      </h3>
      <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2 xl:grid-cols-5">
        {[
          "1. Numune kaydı",
          "2. Teslim zinciri (CoC)",
          "3. Laboratuvar ve sonuçlar",
          "4. Uygunsuzluk (NC)",
          "5. Düzeltici faaliyet (CA)",
        ].map((label) => (
          <li
            key={label}
            className="rounded-lg border border-blue-100 bg-white p-2"
          >
            {label}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-slate-700">
        Sol menüdeki <strong>Numune ve Uygunsuzluklar</strong> bölümünde bir iş
        emri açın. Numuneyi seçince teslim zinciri ve laboratuvar testleri;
        uygunsuzluğu seçince düzeltici faaliyetler görünür. Yeni numune için iş
        emri ve ilgili saha operasyonu başlamış olmalıdır.
      </p>
      <button
        type="button"
        onClick={onOpen}
        className="mt-3 min-h-11 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
      >
        Faz 7 Kalite Kayıtlarını Aç
      </button>
      <p className="mt-2 text-xs text-slate-600">
        Kalite kapanışı nihai rapor onayı değildir. Kabul, değerlendirme ve
        kapanışlar yetkili kullanıcının açık işlemini gerektirir.
      </p>
    </section>
  );
}
