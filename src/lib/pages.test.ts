import { describe, expect, it } from 'vitest';
import html from '../index.html?raw';
import { buildUrl, parseRoute, routeFromLocation } from './browser';
import { PROJECTS } from '../data/portfolio';
import { renderPlain } from './plain';
import { renderPage, renderSitemap, SITE_URL, STATIC_ROUTES } from './pages';

describe('static pages', () => {
  it('gives every address its own title, canonical link and preview', () => {
    const titles = STATIC_ROUTES.map((route) => {
      const page = renderPage(html, route);
      expect(page).toContain(`<link rel="canonical" href="${SITE_URL}${buildUrl(route)}"`);
      expect(page).toContain(`property="og:url" content="${SITE_URL}${buildUrl(route)}"`);
      return /<title>([^<]*)/.exec(page)![1];
    });
    expect(new Set(titles).size).toBe(STATIC_ROUTES.length);
    expect(renderSitemap().match(/<loc>/g)).toHaveLength(STATIC_ROUTES.length + 2);
  });

  it('writes a plain page with every project, and nothing but HTML', () => {
    const page = renderPlain();
    for (const p of PROJECTS) expect(page).toContain(`href="${p.github}"`);
    expect(page).not.toMatch(/<script|<style|style=|class=|stylesheet/);
    expect(page).not.toMatch(/undefined|\[object/);
  });

  it('reads back every address it writes', () => {
    for (const route of STATIC_ROUTES) expect(parseRoute(buildUrl(route))).toEqual(route);
  });

  it('opens Experience at a job, and ignores sections that do not exist', () => {
    const at = (hash: string) => routeFromLocation({ pathname: '/experience/', search: '', hash });
    expect(at('#nsl-iiitd')).toEqual({ page: 'experience', section: 'nsl-iiitd' });
    expect(buildUrl(at('#nsl-iiitd'))).toBe('/experience/#nsl-iiitd');
    expect(at('#nope')).toEqual({ page: 'experience' });
  });

  it('keeps links from the old #/ addresses working', () => {
    const at = (pathname: string, hash = '', search = '') => routeFromLocation({ pathname, hash, search });
    expect(at('/', '#/projects/tickr')).toMatchObject({ page: 'projects', projectId: 'tickr' });
    expect(at('/', '#projects')).toMatchObject({ page: 'projects' });
    expect(at('/', '#main')).toEqual({ page: 'overview' });
    expect(at('/projects/tickr/', '#main')).toMatchObject({ projectId: 'tickr' });
    expect(at('/projects/', '', '?cat=Systems%20%26%20Storage')).toMatchObject({ category: 'Systems & Storage' });
    expect(at('/', '#/nope').page).toBe('not-found');
  });
});
