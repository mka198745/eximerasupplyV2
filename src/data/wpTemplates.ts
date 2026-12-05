import { FileMap } from "../types";

export const STYLESHEET_TEMPLATE = `/*
Theme Name: WordPress Theme Companion Starter
Theme URI: https://example.com/starter
Author: WordPress Companion AI
Author URI: https://example.com/author
Description: WordPress Theme Companion başlangıç teması. Güvenli, hafif, duyarlı ve SEO dostudur.
Version: 1.0.0
License: GNU General Public License v2 or later
License URI: http://www.gnu.org/licenses/gpl-2.0.html
Text Domain: wp-starter
Tags: custom-background, featured-images, translation-ready, response-layout
*/

body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen-Sans, Ubuntu, Cantarell, "Helvetica Neue", sans-serif;
    color: #1e293b;
    line-height: 1.6;
    margin: 0;
    padding: 0;
    background-color: #f8fafc;
}

.site-container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 20px;
    display: flex;
    flex-wrap: wrap;
    gap: 30px;
}

header.site-header {
    background-color: #ffffff;
    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
}

.main-navigation ul {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    gap: 20px;
}

.main-navigation a {
    color: #475569;
    text-decoration: none;
    font-weight: 500;
}

.main-navigation a:hover {
    color: #2563eb;
}

main#primary {
    flex: 1;
    min-width: 300px;
}

aside#secondary {
    width: 320px;
}

.wp-starter-post {
    background: #ffffff;
    padding: 24px;
    border-radius: 8px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.02);
    margin-bottom: 24px;
    border: 1px solid #e2e8f0;
}

.entry-title a {
    color: #0f172a;
    text-decoration: none;
}

.entry-title a:hover {
    color: #2563eb;
}

.widget {
    background: #ffffff;
    padding: 20px;
    border-radius: 8px;
    border: 1px solid #e2e8f0;
}
`;

export const INDEX_TEMPLATE = `<?php
/**
 * The main template file
 *
 * @package WordPress_Companion_Starter
 */

get_header(); ?>

<div class="site-container">
    <main id="primary" class="site-main">
        <?php if ( have_posts() ) : ?>
            
            <header class="page-header mb-6">
                <h1 class="page-title text-2xl font-bold text-slate-800"><?php esc_html_e( 'Son Yazılar', 'wp-starter' ); ?></h1>
            </header>

            <?php
            while ( have_posts() ) :
                the_post();
                ?>
                <article id="post-<?php the_ID(); ?>" <?php post_class( 'wp-starter-post' ); ?>>
                    <header class="entry-header">
                        <?php the_title( '<h2 class="entry-title text-xl font-bold mb-2"><a href="' . esc_url( get_permalink() ) . '" rel="bookmark">', '</a></h2>' ); ?>
                    </header>

                    <div class="entry-summary text-slate-600">
                        <?php the_excerpt(); ?>
                    </div>
                </article>
                <?php
            endwhile;

            the_posts_navigation();

        else :
            ?>
            <div class="no-posts py-12 text-center text-slate-500">
                <p><?php esc_html_e( 'Üzgünüz, henüz herhangi bir yazı bulunmuyor.', 'wp-starter' ); ?></p>
            </div>
            <?php
        endif;
        ?>
    </main>

    <?php get_sidebar(); ?>
</div>

<?php
get_footer();
`;

export const HEADER_TEMPLATE = `<?php
/**
 * The header for our theme
 *
 * @package WordPress_Companion_Starter
 */
?>
<!doctype html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<link rel="profile" href="https://gmpg.org/xfn/11">

	<?php wp_head(); ?>
</head>

<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<div id="page" class="site">
	<header id="masthead" class="site-header py-4 bg-white border-b border-slate-100">
		<div class="max-w-6xl mx-auto px-4 flex items-center justify-between">
			<div class="site-branding">
				<?php if ( is_front_page() && is_home() ) : ?>
					<h1 class="site-title text-xl font-extrabold text-blue-600"><a href="<?php echo esc_url( home_url( '/' ) ); ?>" rel="home"><?php bloginfo( 'name' ); ?></a></h1>
				<?php else : ?>
					<p class="site-title text-xl font-bold text-slate-800"><a href="<?php echo esc_url( home_url( '/' ) ); ?>" rel="home"><?php bloginfo( 'name' ); ?></a></p>
				<?php endif; ?>
				<p class="site-description text-xs text-slate-400 mt-0.5"><?php bloginfo( 'description' ); ?></p>
			</div>

			<nav id="site-navigation" class="main-navigation">
				<?php
				wp_nav_menu(
					array(
						'theme_location' => 'menu-1',
						'menu_id'        => 'primary-menu',
					)
				);
				?>
			</nav>
		</div>
	</header>
`;

export const FOOTER_TEMPLATE = `<?php
/**
 * The template for displaying the footer
 *
 * @package WordPress_Companion_Starter
 */
?>
	<footer id="colophon" class="site-footer bg-slate-900 text-slate-400 py-10 mt-12 border-t border-slate-800">
		<div class="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4 text-sm">
			<div class="site-info">
				&copy; <?php echo date('Y'); ?> <a href="<?php echo esc_url( home_url( '/' ) ); ?>" class="hover:text-white"><?php bloginfo( 'name' ); ?></a>. Tüm hakları saklıdır.
			</div>
			<div class="designer text-slate-500">
				<?php printf( esc_html__( 'Tema: %1$s', 'wp-starter' ), '<span class="text-blue-400 hover:underline">WordPress Theme Companion</span>' ); ?>
			</div>
		</div>
	</footer>
</div>

<?php wp_footer(); ?>

</body>
</html>
`;

export const FUNCTIONS_TEMPLATE = `<?php
/**
 * WordPress Theme Companion Starter functions and definitions
 *
 * @package WordPress_Companion_Starter
 */

if ( ! function_exists( 'wp_starter_setup' ) ) :
	function wp_starter_setup() {
		// Add default posts and comments RSS feed links to head.
		add_theme_support( 'automatic-feed-links' );

		// Let WordPress manage the document title.
		add_theme_support( 'title-tag' );

		// Enable support for Post Thumbnails on posts and pages.
		add_theme_support( 'post-thumbnails' );

		// Register theme navigation menus.
		register_nav_menus(
			array(
				'menu-1' => esc_html__( 'Birincil Menü', 'wp-starter' ),
			)
		);

		// Switch WP markup to output valid HTML5.
		add_theme_support(
			'html5',
			array(
				'search-form',
				'comment-form',
				'comment-list',
				'gallery',
				'caption',
				'style',
				'script',
			)
		);
	}
endif;
add_action( 'after_setup_theme', 'wp_starter_setup' );

/**
 * Enqueue scripts and styles.
 */
function wp_starter_scripts() {
	// Enqueue main stylesheet.
	wp_enqueue_style( 'wp-starter-style', get_stylesheet_uri(), array(), '1.0.0' );
}
add_action( 'wp_enqueue_scripts', 'wp_starter_scripts' );

/**
 * Register widget area.
 */
function wp_starter_widgets_init() {
	register_sidebar(
		array(
			'name'          => esc_html__( 'Yan Panel (Sidebar)', 'wp-starter' ),
			'id'            => 'sidebar-1',
			'description'   => esc_html__( 'Bileşenleri buraya ekleyin.', 'wp-starter' ),
			'before_widget' => '<section id="%1$s" class="widget %2$s mb-6 p-5 border border-slate-200 bg-white rounded-lg">',
			'after_widget'  => '</section>',
			'before_title'  => '<h2 class="widget-title text-md font-bold text-slate-800 mb-3 pb-1 border-b border-slate-100">',
			'after_title'   => '</h2>',
		)
	);
}
add_action( 'widgets_init', 'wp_starter_widgets_init' );
`;

export const SIDEBAR_TEMPLATE = `<?php
/**
 * The sidebar containing the main widget area
 *
 * @package WordPress_Companion_Starter
 */

if ( ! is_active_sidebar( 'sidebar-1' ) ) {
	return;
}
?>

<aside id="secondary" class="widget-area w-full md:w-80">
	<?php dynamic_sidebar( 'sidebar-1' ); ?>
</aside>
`;

export const SINGLE_TEMPLATE = `<?php
/**
 * The template for displaying all single posts
 *
 * @package WordPress_Companion_Starter
 */

get_header(); ?>

<div class="site-container">
	<main id="primary" class="site-main">
		<?php
		while ( have_posts() ) :
			the_post();
			?>
			<article id="post-<?php the_ID(); ?>" <?php post_class( 'wp-starter-post bg-white p-8 rounded-lg border border-slate-200 mb-6' ); ?>>
				<header class="entry-header mb-6">
					<div class="entry-meta text-xs text-slate-400 mb-2">
						<?php echo get_the_date(); ?>
					</div>
					<?php the_title( '<h1 class="entry-title text-3xl font-bold text-slate-800">', '</h1>' ); ?>
				</header>

				<div class="entry-content text-slate-700 leading-relaxed space-y-4">
					<?php the_content(); ?>
				</div>

				<footer class="entry-footer mt-8 pt-4 border-t border-slate-100 text-xs text-slate-400">
					<?php esc_html_e( 'Kategoriler: ', 'wp-starter' ); the_category( ', ' ); ?>
				</footer>
			</article>

			<?php
			// If comments are open or we have at least one comment, load up the comment template.
			if ( comments_open() || get_comments_number() ) :
				comments_template();
			endif;

		endwhile; // End of the loop.
		?>
	</main>

	<?php get_sidebar(); ?>
</div>

<?php
get_footer();
`;

export const PAGE_TEMPLATE = `<?php
/**
 * The template for displaying all pages
 *
 * @package WordPress_Companion_Starter
 */

get_header(); ?>

<div class="site-container">
	<main id="primary" class="site-main">
		<?php
		while ( have_posts() ) :
			the_post();
			?>
			<article id="post-<?php the_ID(); ?>" <?php post_class( 'wp-starter-page bg-white p-8 rounded-lg border border-slate-200' ); ?>>
				<header class="entry-header mb-6">
					<?php the_title( '<h1 class="entry-title text-3xl font-bold text-slate-800">', '</h1>' ); ?>
				</header>

				<div class="entry-content text-slate-700 leading-relaxed space-y-4">
					<?php the_content(); ?>
				</div>
			</article>
			<?php
		endwhile; // End of the loop.
		?>
	</main>

	<?php get_sidebar(); ?>
</div>

<?php
get_footer();
`;

export const CLASSIC_THEME: FileMap = {
  "style.css": STYLESHEET_TEMPLATE,
  "index.php": INDEX_TEMPLATE,
  "header.php": HEADER_TEMPLATE,
  "footer.php": FOOTER_TEMPLATE,
  "functions.php": FUNCTIONS_TEMPLATE,
  "sidebar.php": SIDEBAR_TEMPLATE,
  "single.php": SINGLE_TEMPLATE,
  "page.php": PAGE_TEMPLATE,
};
