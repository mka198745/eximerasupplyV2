"use client";

/**
 * EXIMERA — WXM Admin Panel sayfası (App Router).
 *
 * Paneli pathname'e bakmadan DOĞRUDAN render eder — App.tsx client router'ının
 * aksine. ADMIN_MODE kurulumunda custom server, '/' dahil tüm sayfa isteklerini
 * içsel olarak buraya rewrite eder; böylece admin paneli subdomain KÖK adresinde
 * yayınlanır (adres çubuğu temiz kalır) ve hydrate sırasında anasayfaya düşmez.
 */

import { useEffect, useState } from "react";
import {
  initializeDatabaseState,
  startDatabaseSync,
  flushDatabaseState,
  apiRequest,
  databaseUser,
  setStoredAuthToken,
} from "@/utils/databaseState";
import { LanguageProvider } from "@/utils/LanguageContext";
import WXMDashboard from "@/wxm/index";
import Login from "@/wxm/Login";

export default function WxmPage() {
  const [ready, setReady] = useState(false);
  const [authRole, setAuthRole] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await initializeDatabaseState();
        startDatabaseSync();
      } catch {
        // panel yine de açılır; snapshot hataları panel içinde görünür
      }
      if (!cancelled) {
        setAuthRole(databaseUser()?.role || null);
        setReady(true);
      }
    })();
    const sync = () => setAuthRole(databaseUser()?.role || null);
    window.addEventListener("database-auth", sync);
    return () => {
      cancelled = true;
      window.removeEventListener("database-auth", sync);
    };
  }, []);

  if (!ready) return null;

  if (!authRole) {
    return (
      <LanguageProvider>
        <Login
          onLoginSuccess={(role) => setAuthRole(role)}
          onExit={() => {
            // Admin kurulumunda panele çıkış yok — kök adres panelin kendisidir.
            location.assign("/");
          }}
        />
      </LanguageProvider>
    );
  }

  return (
    <LanguageProvider>
      <WXMDashboard
        onExit={async () => {
          try {
            await flushDatabaseState();
          } catch {
            if (!confirm("Kaydedilmemiş değişiklikler var. Kaydetmeden çıkılsın mı?")) return;
          }
          try {
            await apiRequest("/api/storage/logout", { method: "POST" });
            setStoredAuthToken(null);
            location.assign("/");
          } catch (error) {
            alert(error instanceof Error ? error.message : "Çıkış başarısız.");
          }
        }}
      />
    </LanguageProvider>
  );
}
