"use client";

/**
 * EXIMERA — Next.js App Shell (client component).
 *
 * main.tsx'deki LanguageProvider + DatabaseSaveStatus + DB state init
 * mantığını Next.js App Router için bu wrapper'a taşır.
 * SSR sırasında client-only mantık beskyttelenir.
 */

import { useEffect, useState } from "react";
import {
  initializeDatabaseState,
  startDatabaseSync,
  databaseStatus,
  flushDatabaseState,
} from "@/utils/databaseState";
import { LanguageProvider } from "@/utils/LanguageContext";
import App from "@/App";

function DatabaseSaveStatus() {
  const [status, setStatus] = useState(databaseStatus());
  useEffect(() => {
    const update = () => setStatus(databaseStatus());
    window.addEventListener("database-status", update);
    return () => window.removeEventListener("database-status", update);
  }, []);
  if (!status.error && !status.pending && !status.saving) return null;
  return (
    <div
      role={status.error ? "alert" : "status"}
      style={{
        position: "fixed",
        bottom: 12,
        right: 12,
        zIndex: 99999,
        maxWidth: 500,
        padding: 14,
        borderRadius: 12,
        background: status.error ? "#7f1d1d" : "#0f172a",
        color: "white",
        fontSize: 13,
      }}
    >
      {status.error
        ? `SQLite kaydı başarısız: ${status.error} Değişiklikler henüz kaydedilmedi.`
        : "SQLite veritabanına kaydediliyor…"}
      {status.error && (
        <>
          <button
            onClick={() => void flushDatabaseState().catch(() => {})}
            style={{ marginLeft: 12 }}
          >
            Tekrar dene
          </button>
          <button
            onClick={() => {
              if (confirm("Kaydedilmemiş değişiklikleri bırakıp sunucudan yeniden yükle?"))
                location.reload();
            }}
            style={{ marginLeft: 12 }}
          >
            Yeniden yükle
          </button>
        </>
      )}
    </div>
  );
}

export default function AppShell() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await initializeDatabaseState();
        startDatabaseSync();
        if (!cancelled) setReady(true);
      } catch {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <LanguageProvider>
      <App />
      <DatabaseSaveStatus />
    </LanguageProvider>
  );
}
