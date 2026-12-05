import { databaseState, flushDatabaseState } from './databaseState';

// The only legacy browser-storage access remaining in the running source.
// Called solely after an authenticated administrator explicitly requests import.
// Never used as a live data source or fallback.
const allowed = new Set(['wxm_header','wxm_footer','wxm_themes','wxm_active_theme_id','wxm_pages','wxm_media','wxm_forms','wxm_submissions','wxm_logs','wxm_analytics','wxm_blog_posts','wxm_blog_categories','wxm_blog_tags','wxm_blog_comments','wxm_blog_enabled','wxm_icon_library','wxm_wp_themes','wxm_wp_theme_files','wxm_wp_plugins','wxm_performance_history_v1','eximera_lang','eximera_theme']);
export async function migrateLegacyBrowserData() {
  if(typeof window==='undefined')return 0;
  const source = window.localStorage;
  const imported:string[]=[];
  for(const key of allowed){
    const raw=source.getItem(key);
    if(raw===null)continue;
    if(!['eximera_theme','eximera_lang','wxm_active_theme_id'].includes(key)) {
      try{JSON.parse(raw);}catch{throw new Error(`Eski veri geçersiz JSON içeriyor: ${key}`);}
    }
  }
  for(const key of allowed){
    let raw=source.getItem(key);
    if(raw===null)continue;
    if(['wxm_submissions','wxm_logs','wxm_blog_comments','wxm_performance_history_v1'].includes(key)){
      const incoming=JSON.parse(raw);const existing=JSON.parse(databaseState.getItem(key)||'[]');
      if(Array.isArray(incoming)&&Array.isArray(existing)){
        const ids=new Set(existing.map((r:any)=>r.id));raw=JSON.stringify([...existing,...incoming.filter((r:any)=>!ids.has(r.id))]);
      }
    }
    databaseState.setItem(key,raw);imported.push(key);
  }
  await flushDatabaseState();
  // Do not erase the original until the server transaction has succeeded.
  for(const key of imported)source.removeItem(key);
  window.dispatchEvent(new Event('wxm_data_updated'));
  return imported.length;
}
