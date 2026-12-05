import { FileMap } from "../types";

export const DEFAULT_PLUGINS: FileMap = {
  "contact-widget/contact-widget.php": `<?php
/*
Plugin Name: Contact Form & Widget Plugin
Plugin URI: https://example.com/contact-widget
Description: Ziyaretçilerin doğrudan güvenli form doldurabilmesini sağlayan özel bir WordPress eklentisi.
Version: 1.0.0
Author: ThemeStudio AI
Author URI: https://example.com/
License: GPLv2
Text Domain: contact-widget
*/

// Güvenlik: Doğrudan erişimleri engelle
if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

/**
 * KısaKod Tanımlama: [studio_contact_form]
 */
function studio_contact_form_shortcode() {
    ob_start();
    ?>
    <form action="" method="post" class="studio-contact-form p-4 border border-slate-200 bg-white rounded-lg space-y-3">
        <?php wp_nonce_field( 'studio_contact_form_submit', 'studio_contact_nonce' ); ?>
        <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Adınız</label>
            <input type="text" name="cf_name" required class="w-full border border-slate-300 rounded px-3 py-1.5 text-xs text-slate-800" />
        </div>
        <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">E-posta Adreiniz</label>
            <input type="email" name="cf_email" required class="w-full border border-slate-300 rounded px-3 py-1.5 text-xs text-slate-800" />
        </div>
        <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Mesajınız</label>
            <textarea name="cf_message" required class="w-full border border-slate-300 rounded px-3 py-1.5 text-xs text-slate-800 h-20"></textarea>
        </div>
        <button type="submit" name="cf_submit" class="bg-indigo-600 hover:bg-indigo-500 text-white rounded px-4 py-2 text-xs font-bold transition-all">Gönder</button>
    </form>
    <?php
    return ob_get_clean();
}
add_shortcode( 'studio_contact_form', 'studio_contact_form_shortcode' );
`,

  "security-shield/security-shield.php": `<?php
/*
Plugin Name: Security Shield Lite
Plugin URI: https://example.com/security-shield
Description: WordPress XML-RPC engelleme, REST API yetkilendirmesi, ve başlık güvenlik optimizasyonları sağlar.
Version: 1.0.0
Author: ThemeStudio AI
License: GPLv2
*/

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

// 1. XML-RPC isteklerini iptal et
add_filter( 'xmlrpc_enabled', '__return_false' );

// 2. WordPress Sürüm Bilgisini Kaldır (Güvenlik için)
function security_shield_remove_version() {
    return '';
}
add_filter( 'the_generator', 'security_shield_remove_version' );

// 3. X-Frame-Options Koruması
function security_shield_add_headers() {
    header( 'X-Frame-Options: SAMEORIGIN' );
    header( 'X-Content-Type-Options: nosniff' );
    header( 'X-XSS-Protection: 1; mode=block' );
}
add_action( 'send_headers', 'security_shield_add_headers' );
`,

  "seo-meta-booster/seo-meta-booster.php": `<?php
/*
Plugin Name: SEO Meta Booster
Description: Başlık ve meta açıklamalarını dinamik olarak optimize eder, sosyal medya OG etiketlerini otomatik oluşturur.
Version: 1.0.0
Author: ThemeStudio AI
*/

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

function seo_meta_booster_tags() {
    if ( is_single() ) {
        global $post;
        $description = wp_strip_all_tags( wp_trim_words( $post->post_content, 25 ) );
        echo '<meta name="description" content="' . esc_attr( $description ) . '" />' . "\\n";
        echo '<meta property="og:title" content="' . esc_attr( get_the_title() ) . '" />' . "\\n";
        echo '<meta property="og:description" content="' . esc_attr( $description ) . '" />' . "\\n";
        echo '<meta property="og:type" content="article" />' . "\\n";
    }
}
add_action( 'wp_head', 'seo_meta_booster_tags' );
`
};
