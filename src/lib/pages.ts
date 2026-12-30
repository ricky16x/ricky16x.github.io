import { GAMES } from '../data/aviation';
import { PROJECTS } from '../data/portfolio';
import { buildUrl, RouteState } from './browser';

export { buildUrl };

/** The whole portfolio as one page of plain HTML (see plain.ts). */
export const PLAIN_URL = '/plain/';

export const SITE_URL = 'https://ricky16x.github.io';

export interface PageInfo {
  title: string;
  description: string;
  /** Link preview picture, 1200 by 630. */
  image: string;
}

const DEFAULT_IMAGE = '/assets/og.png';

/** Title and link preview for a screen. Used in the browser and by the build, so they always agree. */
export function describePage(route: RouteState): PageInfo {
  if (route.page === 'projects') {
    const project = PROJECTS.find((p) => p.id === route.projectId);
    if (project) {
      return {
        title: `${project.name}: ${project.tagline} — Rounak Dey`,
        description: project.summary,
        image: `/assets/og/${project.id}.png`,
      };
    }
    return {
      title: 'Projects — Rounak Dey',
      description: 'A trading platform, a payments ledger, a Redis-compatible data store and four more, with interactive demos.',
      image: DEFAULT_IMAGE,
    };
  }
  if (route.page === 'experience') {
    return {
      title: 'Experience & Research — Rounak Dey',
      description: 'Java and Spring Boot APIs in industry, and Android malware research on real devices at IIIT Delhi.',
      image: DEFAULT_IMAGE,
    };
  }
  if (route.page === 'about') {
    return {
      title: 'About — Rounak Dey',
      description: 'Computer science student at IIIT Delhi, class of 2027. Skills, achievements and resume.',
      image: DEFAULT_IMAGE,
    };
  }
  if (route.page === 'open-source') {
    return {
      title: 'Open Source — Rounak Dey',
      description: 'Every issue and pull request Rounak Dey has opened on other people’s projects, live from GitHub.',
      image: DEFAULT_IMAGE,
    };
  }
  if (route.page === 'hangar') {
    const game = GAMES.find((g) => g.id === route.game);
    return {
      title: game ? `${game.name} — The Hangar — Rounak Dey` : 'The Hangar: Games & Logbook — Rounak Dey',
      description: game?.tagline ?? 'Six small aviation games, and ten true stories about aircraft and software.',
      image: game ? `/assets/og/${game.id}.png` : DEFAULT_IMAGE,
    };
  }
  return {
    title: route.page === 'not-found' ? '404 Not Found — Rounak Dey' : 'Rounak Dey | Backend Engineer & Systems Builder',
    description:
      'Rounak Dey builds backend systems that stay correct under load: trading engines, payment ledgers and storage, mostly in Go and Java.',
    image: DEFAULT_IMAGE,
  };
}

/** Every address that gets its own HTML file. The home page is index.html itself. */
export const STATIC_ROUTES: RouteState[] = [
  { page: 'projects' },
  ...PROJECTS.map((p) => ({ page: 'projects' as const, projectId: p.id })),
  { page: 'open-source' },
  { page: 'experience' },
  { page: 'about' },
  { page: 'hangar' },
  ...GAMES.map((g) => ({ page: 'hangar' as const, game: g.id })),
];

export const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The home page's HTML with one page's own title, address and link preview. */
export function renderPage(html: string, route: RouteState): string {
  const info = describePage(route);
  const title = escapeHtml(info.title);
  const description = escapeHtml(info.description);
  const url = SITE_URL + buildUrl(route);
  const image = SITE_URL + info.image;

  const replaceOnce = (source: string, pattern: RegExp, value: string) => {
    if (!pattern.test(source)) throw new Error(`index.html has nothing matching ${pattern}`);
    return source.replace(pattern, (_, before: string, after: string) => before + value + after);
  };
  const meta = (attr: string, name: string) => new RegExp(`(<meta\\s+${attr}="${name}"\\s+content=")[^"]*(")`);

  let out = replaceOnce(html, /(<title>)[^<]*(<\/title>)/, title);
  out = replaceOnce(out, /(<link rel="canonical" href=")[^"]*(")/, url);
  out = replaceOnce(out, meta('name', 'description'), description);
  out = replaceOnce(out, meta('property', 'og:url'), url);
  for (const [attr, prefix] of [['property', 'og'], ['name', 'twitter']] as const) {
    out = replaceOnce(out, meta(attr, `${prefix}:title`), title);
    out = replaceOnce(out, meta(attr, `${prefix}:description`), description);
    out = replaceOnce(out, meta(attr, `${prefix}:image`), image);
  }
  return out;
}

export function renderSitemap(): string {
  const paths = [buildUrl({ page: 'overview' }), ...STATIC_ROUTES.map(buildUrl), PLAIN_URL];
  const urls = paths.map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}
