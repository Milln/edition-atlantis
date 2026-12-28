import type { APIRoute } from 'astro';
import { getPath } from '../i18n/utils';

export const GET: APIRoute = ({ site }) => {
  const origin = (site ? site.toString() : 'https://editionatlantis.de').replace(/\/$/, '');
  const isPreviewHost = origin.includes('github.io');

  if (isPreviewHost) {
    return new Response('User-agent: *\nDisallow: /\n', {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
      },
    });
  }

  const sitemapUrl = `${origin}${getPath('/sitemap.xml')}`;
  const body = `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
