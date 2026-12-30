import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const outputDirectory = join(projectRoot, 'dist');
const siteOrigin = 'https://sb6657.cn';
const packageJson = JSON.parse(await readFile(join(projectRoot, 'package.json'), 'utf8'));
const displayVersion = `V${packageJson.version.replace('+', '.')}`;
const routes = JSON.parse(await readFile(join(projectRoot, 'src/seo/routes.json'), 'utf8'));
const indexableRoutes = routes.filter((route) => route.indexable === true);
const sitemapText = await readFile(join(outputDirectory, 'sitemap.xml'), 'utf8');
const robotsText = await readFile(join(outputDirectory, 'robots.txt'), 'utf8');
const sitemapLocations = [...sitemapText.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const publicPath = (path) => (path === '/' ? '/' : `${path.replace(/\/+$/, '')}/`);
const expectedSitemap = [
    ...indexableRoutes.filter((route) => route.sitemap).map((route) => new URL(route.path === '/games/流心西瓜.html' ? route.path : publicPath(route.path), siteOrigin).href),
];
const requiredIndexableRoutes = [
    '/',
    '/home',
    '/memes/AllBarrage',
    '/stale',
    '/hotwall',
    '/arena',
    '/lifecycle',
    '/matchLib',
    '/matchPrediction',
    '/update',
    '/memeTop20',
    '/Tampermonkey',
];

for (const requiredRoute of requiredIndexableRoutes) {
    assert.ok(routes.some((route) => route.path === requiredRoute), `SEO route manifest is missing ${requiredRoute}.`);
}
assert.equal(new Set(routes.map((route) => route.path)).size, routes.length, 'SEO route manifest contains duplicate paths.');
for (const route of routes) {
    assert.ok(['shell', 'client', 'static'].includes(route.render), `${route.path} has an invalid render policy.`);
    assert.ok(typeof route.indexable === 'boolean', `${route.path} is missing its indexable policy.`);
    if (route.indexable) {
        assert.ok(route.title?.trim(), `${route.path} is missing its title.`);
        assert.ok(route.description?.trim(), `${route.path} is missing its description.`);
        assert.ok(route.kind?.trim(), `${route.path} is missing its schema type.`);
        if (route.render === 'shell') {
            assert.ok(route.content?.lead?.trim(), `${route.path} is missing its static content lead.`);
            assert.ok(Array.isArray(route.content.sections) && route.content.sections.length > 0, `${route.path} is missing static content sections.`);
        }
    }
}
assert.equal(new Set(sitemapLocations).size, sitemapLocations.length, 'Sitemap contains duplicate URLs.');
assert.deepEqual(sitemapLocations, expectedSitemap, 'Sitemap URLs do not match the public route manifest.');
assert.match(robotsText, /^User-agent: \*\r?\nAllow: \/\r?\nSitemap: https:\/\/sb6657\.cn\/sitemap\.xml/m);
const rootHtml = await readFile(join(outputDirectory, 'index.html'), 'utf8');
assert.equal((rootHtml.match(/<h1\b/g) || []).length, 1, 'Homepage must have exactly one H1 in static HTML.');

for (const route of indexableRoutes.filter((item) => item.render === 'shell')) {
    const relativePath = route.path === '/' ? 'index.html' : join(route.path.slice(1), 'index.html');
    const html = await readFile(join(outputDirectory, relativePath), 'utf8');
    const canonical = new URL(route.canonicalPath || publicPath(route.path), siteOrigin).href;
    const jsonLdMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    const fallbackMatch = html.match(/<main class="seo-fallback" id="seo-fallback">([\s\S]*?)<\/main>/);

    assert.ok(html.includes(`<title>${route.title}</title>`), `${route.path} is missing its title.`);
    assert.ok(html.includes(`<meta name="description" content="${route.description}">`), `${route.path} is missing its description.`);
    assert.ok(html.includes(`<link rel="canonical" href="${canonical}">`), `${route.path} has the wrong canonical.`);
    assert.ok(jsonLdMatch, `${route.path} is missing JSON-LD.`);
    assert.equal(JSON.parse(jsonLdMatch[1]).url, canonical, `${route.path} JSON-LD URL is inconsistent.`);
    assert.ok(fallbackMatch?.[0].includes('<h1>'), `${route.path} is missing its static HTML H1.`);
    assert.match(fallbackMatch?.[0] || '', /class="seo-content"/, `${route.path} is missing its static content snapshot.`);
    await stat(join(outputDirectory, relativePath));
}

const release = JSON.parse(await readFile(join(outputDirectory, 'version.json'), 'utf8'));
assert.equal(release.version, displayVersion, 'version.json must match the package version.');
assert.ok(Array.isArray(release.updates) && release.updates.length > 0, 'version.json must include updates.');
assert.ok(release.updates.every((item) => typeof item === 'string' && item.trim()), 'version.json updates must be non-empty strings.');

const updateHtml = await readFile(join(outputDirectory, 'update/index.html'), 'utf8');
assert.ok(updateHtml.includes(`<h2>版本 ${displayVersion}</h2>`), 'Update snapshot must include the package version.');
assert.ok((updateHtml.match(/<li>/g) || []).length >= 3, 'Update snapshot must include changelog entries.');

const top20Html = await readFile(join(outputDirectory, 'memeTop20/index.html'), 'utf8');
if (/<h2>2025 年度 TOP20<\/h2>/.test(top20Html) && /<h2>2024 年度 TOP20<\/h2>/.test(top20Html)) {
    assert.ok((top20Html.match(/<li>/g) || []).length >= 40, 'TOP20 snapshot must include both annual lists.');
} else {
    console.warn('Optional live TOP20 snapshot is unavailable.');
}

const snapshotChecks = [
    ['memes/AllBarrage/index.html', /<h2>最新烂梗快照<\/h2>/, 'Meme snapshot heading is missing.'],
    ['stale/index.html', /<h2>当前烂度榜快照<\/h2>/, 'Stale snapshot heading is missing.'],
    ['matchLib/index.html', /<h2>赛事归档快照<\/h2>/, 'Match snapshot heading is missing.'],
];
for (const [relativePath, pattern, message] of snapshotChecks) {
    const html = await readFile(join(outputDirectory, relativePath), 'utf8');
    if (!pattern.test(html)) {
        console.warn(`Optional live ${message}`);
        continue;
    }
    assert.ok((html.match(/<li>/g) || []).length >= 6, `${relativePath} must include snapshot items.`);
    const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
    const itemList = schemas.find((schema) => schema['@type'] === 'ItemList');
    assert.ok(itemList, `${relativePath} is missing ItemList JSON-LD.`);
    assert.ok(itemList.itemListElement.length >= 6, `${relativePath} ItemList JSON-LD has too few items.`);
    for (const item of itemList.itemListElement) {
        assert.ok(html.includes(item.name) || html.includes(item.name.replaceAll('&', '&amp;')), `${relativePath} ItemList item is missing from static HTML.`);
    }
}

for (const route of routes.filter((item) => item.indexable === false && item.render === 'client' && !item.path.includes(':'))) {
    const relativePath = join(route.path.slice(1), 'index.html');
    const html = await readFile(join(outputDirectory, relativePath), 'utf8');
    assert.match(html, /<meta name="robots" content="noindex,follow">/, `${route.path} is missing its noindex policy.`);
    assert.equal((html.match(/<link rel="canonical"/g) || []).length, 0, `${route.path} must not have a canonical link.`);
    await stat(join(outputDirectory, relativePath));
}

const gameHtml = await readFile(join(outputDirectory, 'games/流心西瓜.html'), 'utf8');
const gameCanonical = 'https://sb6657.cn/games/%E6%B5%81%E5%BF%83%E8%A5%BF%E7%93%9C.html';
const gameRoute = routes.find((route) => route.path === '/games/流心西瓜.html');
assert.ok(gameRoute?.indexable && gameRoute.sitemap && gameRoute.render === 'static', 'Game page is missing its static indexable route policy.');
assert.ok(gameHtml.includes(`<link rel="canonical" href="${gameCanonical}">`), 'Game page is missing its canonical URL.');
assert.match(gameHtml, /<script type="application\/ld\+json">[\s\S]*?WebApplication[\s\S]*?<\/script>/);
assert.match(gameHtml, /<meta property="og:image" content="https:\/\/sb6657oss\.wishao\.fun\/6657boom\.webp">/);
await stat(join(outputDirectory, '.nojekyll'));
console.log(`Verified ${routes.length} route HTML files, ${sitemapLocations.length} unique sitemap URLs, robots.txt, and version.json (${displayVersion}).`);
