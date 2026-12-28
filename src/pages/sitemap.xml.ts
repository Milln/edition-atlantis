import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getPath } from '../i18n/utils';

const LOCALES = ['de', 'en', 'fr'] as const;

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async ({ site }) => {
  const origin = (site ? site.toString() : 'https://editionatlantis.de').replace(/\/$/, '');
  const toUrl = (path: string) => `${origin}${getPath(path)}`;

  const publications = await getCollection('publications');
  const today = new Date().toISOString().split('T')[0];

  const staticPaths = ['/', '/publications', '/authors', '/about'];
  const entries: { pathSuffix: string; lastmod: string; priority: string }[] = [
    ...staticPaths.map((p) => ({
      pathSuffix: p,
      lastmod: today,
      priority: p === '/' ? '1.0' : '0.8',
    })),
    ...publications.map((pub) => ({
      pathSuffix: `/publications/${pub.id}`,
      lastmod: pub.data.publicationDate && pub.data.publicationDate <= new Date()
        ? pub.data.publicationDate.toISOString().split('T')[0]
        : today,
      priority: '0.7',
    })),
  ];

  const urlsXml: string[] = [];

  for (const entry of entries) {
    const alternates = LOCALES.map((code) => ({
      code,
      href: toUrl(`/${code}${entry.pathSuffix === '/' ? '/' : entry.pathSuffix}`),
    }));
    const xDefaultHref = toUrl(`/de${entry.pathSuffix === '/' ? '/' : entry.pathSuffix}`);

    for (const alt of alternates) {
      const altLinks = [
        ...alternates.map(
          (a) => `    <xhtml:link rel="alternate" hreflang="${a.code}" href="${escapeXml(a.href)}" />`
        ),
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(xDefaultHref)}" />`,
      ].join('\n');

      urlsXml.push(
        `  <url>\n    <loc>${escapeXml(alt.href)}</loc>\n    <lastmod>${entry.lastmod}</lastmod>\n    <priority>${entry.priority}</priority>\n${altLinks}\n  </url>`
      );
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urlsXml.join('\n')}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
