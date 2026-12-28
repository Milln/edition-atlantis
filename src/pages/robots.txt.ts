import type { APIRoute } from 'astro';
import { getPath } from '../i18n/utils';

export const GET: APIRoute = ({ site }) => {
  const origin = (site ? site.toString() : 'https://editionatlantis.de').replace(/\/$/, '');
  const sitemapUrl = `${origin}${getPath('/sitemap.xml')}`;

  const body = `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
