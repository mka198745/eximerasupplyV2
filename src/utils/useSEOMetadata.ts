import { isTarimPath, TARIM_SEO } from '../components/landing/tarim/tarimCatalog';
import { additionalSectorForPath } from '../shared/additionalProductSectors';
import { databaseState } from './databaseState';
import { useEffect } from 'react';
import { PageConfig } from '../wxm/types';
import { DEFAULT_PAGES } from '../wxm/data/defaultConfig';

function updateMetaTag(attributeName: 'name' | 'property', attributeValue: string, contentValue: string) {
  if (typeof document === 'undefined') return;
  let element = document.head.querySelector(`meta[${attributeName}="${attributeValue}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attributeName, attributeValue);
    document.head.appendChild(element);
  }
  element.setAttribute('content', contentValue || '');
}

function updateLinkTag(relValue: string, hrefValue: string) {
  if (typeof document === 'undefined') return;
  let element = document.head.querySelector(`link[rel="${relValue}"]`);
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', relValue);
    document.head.appendChild(element);
  }
  element.setAttribute('href', hrefValue || '');
}

export function useSEOMetadata(pathname: string, pagesState?: PageConfig[]) {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    // The Buyer Portal is a login-required area — it manages its own SEO
    // (noindex, nofollow) inside the portal component.
    if ((pathname || window.location.pathname).startsWith('/portal')) return;

    // Do not overwrite the new category metadata with the home-page fallback.
    const sector = additionalSectorForPath(pathname || window.location.pathname);
    if (sector) {
      const title = `${sector.labelTr} | Eximera Supply Chain`;
      const url = `https://eximeratrade.com${sector.href}`;
      document.title = title;
      updateMetaTag('name', 'description', sector.desc || '');
      updateLinkTag('canonical', url);
      updateMetaTag('property', 'og:title', title);
      updateMetaTag('property', 'og:description', sector.desc || '');
      updateMetaTag('property', 'og:url', url);
      updateMetaTag('property', 'og:type', 'website');
      return;
    }

    let pages: PageConfig[] = DEFAULT_PAGES;
    if (pagesState && pagesState.length > 0) {
      pages = pagesState;
    } else {
      const saved = databaseState.getItem('wxm_pages');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            pages = parsed;
          }
        } catch (e) {
          // ignore error
        }
      }
    }

    // Match current pathname with page slug
    const currentPath = pathname || window.location.pathname;
    const activePage = pages.find((p) => p.slug === currentPath) || pages.find((p) => p.slug === '/') || pages[0];

    if (!activePage || !activePage.seo) return;

    const seo = activePage.seo;

    // Document Title
    if (seo.metaTitle) {
      document.title = seo.metaTitle;
    }

    // Basic Meta Tags
    if (seo.metaDescription) {
      updateMetaTag('name', 'description', seo.metaDescription);
    }
    if (seo.metaKeywords) {
      updateMetaTag('name', 'keywords', seo.metaKeywords);
    }
    if (seo.canonicalUrl) {
      updateLinkTag('canonical', seo.canonicalUrl);
    }

    // Robots meta
    const isDisallowed = seo.robotsTxt && seo.robotsTxt.includes('Disallow: /');
    updateMetaTag('name', 'robots', isDisallowed ? 'noindex, nofollow' : 'index, follow');

    // OpenGraph Tags
    const ogTitle = seo.ogTitle || seo.metaTitle;
    // Replace only the old built-in unverified claim, preserving custom CMS metadata.
    const legacyTarimDescription = 'Fitosaniter ve nem kontrollü, SGS denetimli premium tıbbi aromatik bitki ve endüstriyel baharat tedariği.';
    const ogDesc = isTarimPath(currentPath) && seo.ogDescription === legacyTarimDescription
      ? TARIM_SEO.description : seo.ogDescription || seo.metaDescription;
    const ogImage = isTarimPath(currentPath) && seo.ogImage === '/images/og-tarim.jpg'
      ? '/images/tarim-botanical-hero.webp' : seo.ogImage;
    const ogUrl = seo.canonicalUrl || window.location.href;

    updateMetaTag('property', 'og:title', ogTitle);
    updateMetaTag('property', 'og:description', ogDesc);
    updateMetaTag('property', 'og:url', ogUrl);
    updateMetaTag('property', 'og:type', 'website');
    if (ogImage) {
      updateMetaTag('property', 'og:image', ogImage);
    }

    // Twitter Tags
    updateMetaTag('name', 'twitter:card', seo.twitterCard || 'summary_large_image');
    updateMetaTag('name', 'twitter:title', ogTitle);
    updateMetaTag('name', 'twitter:description', ogDesc);
    if (ogImage) {
      updateMetaTag('name', 'twitter:image', ogImage);
    }

  }, [pathname, pagesState]);
}
