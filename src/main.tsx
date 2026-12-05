import { initializeDatabaseState, startDatabaseSync, databaseStatus, flushDatabaseState } from './utils/databaseState';
import { startPerformanceCollector } from './wxm/performance/collector';
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { LanguageProvider } from "./utils/LanguageContext";

startPerformanceCollector();

function DatabaseSaveStatus() {
  const [status, setStatus] = useState(databaseStatus());
  useEffect(() => {
    const update = () => setStatus(databaseStatus());
    window.addEventListener('database-status', update);
    return () => window.removeEventListener('database-status', update);
  }, []);
  if (!status.error && !status.pending && !status.saving) return null;
  return <div role={status.error ? 'alert' : 'status'} style={{position:'fixed',bottom:12,right:12,zIndex:99999,maxWidth:500,padding:14,borderRadius:12,background:status.error?'#7f1d1d':'#0f172a',color:'white',fontSize:13}}>
    {status.error ? `SQLite kaydı başarısız: ${status.error} Değişiklikler henüz kaydedilmedi.` : 'SQLite veritabanına kaydediliyor…'}
    {status.error && <><button onClick={() => void flushDatabaseState().catch(()=>{})} style={{marginLeft:12}}>Tekrar dene</button><button onClick={() => {if(confirm('Kaydedilmemiş değişiklikleri bırakıp sunucudan yeniden yükle?'))location.reload();}} style={{marginLeft:12}}>Yeniden yükle</button></>}
  </div>;
}

async function boot() {
  try {
    await initializeDatabaseState();
    startDatabaseSync();
    createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LanguageProvider>
      <App />
      <DatabaseSaveStatus />
    </LanguageProvider>
  </StrictMode>
);

  } catch {
    const root = document.getElementById('root')!;
    root.replaceChildren();
    const message = document.createElement('p');
    message.textContent = 'SQLite sunucusuna erişilemedi. Veri kaybını önlemek için çevrimdışı kayıt kapalı. Lütfen bağlantınızı kontrol edin.';
    const button = document.createElement('button'); button.textContent = 'Tekrar dene'; button.onclick = () => location.reload();
    root.append(message,button);
  }
}
void boot();
