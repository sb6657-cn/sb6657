import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputDirectory = join(projectRoot, 'dist');
const siteOrigin = 'https://sb6657.cn';
const apiOrigin = 'https://api.hguofichp.cn';
const routes = JSON.parse(await readFile(join(projectRoot, 'src/seo/routes.json'), 'utf8'));
const indexableRoutes = routes.filter((route) => route.indexable === true);
const builtIndexHtml = await readFile(join(outputDirectory, 'index.html'), 'utf8');
const indexHtml = builtIndexHtml
    .replace(/<!-- SEO_META_START -->[\s\S]*?<!-- SEO_META_END -->/, '<!-- SEO_META -->')
    .replace(/<main class="seo-fallback" id="seo-fallback">[\s\S]*?<\/main>/, '<!-- SEO_FALLBACK -->');
const routePaths = new Set();
const publicPath = (path) => (path === '/' ? '/' : `${path.replace(/\/+$/, '')}/`);

if (!Array.isArray(routes) || routes.length === 0) {
    throw new Error('SEO route manifest must contain at least one route.');
}

function escapeHtml(value) {
    const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return value.replace(/[&<>"']/g, (character) => entities[character]);
}

function contentMarkup(content) {
    const sections = content.sections.map((section) => {
        const paragraphs = (section.paragraphs || []).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('');
        const items = section.items?.length ? `<ul>${section.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : '';
        return `<section><h2>${escapeHtml(section.heading)}</h2>${paragraphs}${items}</section>`;
    }).join('');
    return `<div class="seo-content"><p class="seo-lead">${escapeHtml(content.lead)}</p>${sections}</div>`;
}

function parseUpdateSnapshot(markdown, currentVersion) {
    const versions = [];
    const blocks = markdown.split(/^## 版本【/m).slice(1);
    for (const block of blocks) {
        const [header, ...bodyLines] = block.split(/\r?\n/);
        const version = header?.match(/^([^】]+)】/)?.[1];
        if (!version) continue;
        const updates = bodyLines
            .map((line) => line.trim())
            .filter((line) => /^\d+、/.test(line))
            .map((line) => line.replace(/^\d+、/, '').trim())
            .filter(Boolean);
        versions.push({ version, updates });
    }
    const matches = versions.filter((entry) => entry.version === currentVersion);
    if (matches.length !== 1) {
        throw new Error(`Expected exactly one heading for package version ${currentVersion} in docs/更新日志.md, found ${matches.length}.`);
    }
    const [current] = matches;
    if (!current.updates.length) {
        throw new Error(`No numbered updates for ${currentVersion} in docs/更新日志.md.`);
    }
    const history = versions.filter((entry) => entry !== current && entry.updates.length).slice(0, 4);
    return [current, ...history];
}

async function loadUpdateSnapshot() {
    const markdown = await readFile(join(projectRoot, 'docs/更新日志.md'), 'utf8');
    const packageJson = JSON.parse(await readFile(join(projectRoot, 'package.json'), 'utf8'));
    const currentVersion = `V${packageJson.version.replace('+', '.')}`;
    return parseUpdateSnapshot(markdown, currentVersion);
}

async function fetchJsonWithRetry(url, options = {}, { timeoutMs = 10000, maxAttempts = 3 } = {}) {
    let lastError;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const response = await fetch(url, { ...options, signal: controller.signal });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return await response.json();
        } catch (error) {
            lastError = error;
            if (attempt < maxAttempts) {
                await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
            }
        } finally {
            clearTimeout(timeout);
        }
    }
    throw lastError;
}

async function fetchTop20Year(year) {
    const data = await fetchJsonWithRetry(`https://sb6657oss.wishao.fun/memeTop20_${year}.json`);
    if (!Array.isArray(data) || !data.length || data.some((item) => !Number.isFinite(Number(item.rank)) || typeof item.content !== 'string' || !item.content.trim())) {
        throw new Error(`TOP20 ${year} payload has an invalid shape.`);
    }
    return data.slice(0, 20).sort((a, b) => Number(a.rank) - Number(b.rank));
}

async function loadTop20Snapshot() {
    const results = await Promise.allSettled([fetchTop20Year(2025), fetchTop20Year(2024)]);
    return results.flatMap((result, index) => result.status === 'fulfilled'
        ? [{ year: index === 0 ? 2025 : 2024, items: result.value }]
        : []);
}

async function fetchApiSnapshot(route) {
    if (!route.snapshot?.endpoint || !route.snapshot?.maxItems) return null;
    if (process.env.SEO_SNAPSHOT_OFFLINE === '1') return null;
    try {
        const payload = await fetchJsonWithRetry(new URL(route.snapshot.endpoint, apiOrigin), {
            headers: { 'Accept': 'application/json', 'dpahjdoiaw': 'eAR48ZFJwfRTy6SyQPFj' },
        });
        const items = Array.isArray(payload?.data?.list) ? payload.data.list : [];
        if (!items.length) throw new Error('empty list');
        return { type: route.snapshot.type, items: items.slice(0, route.snapshot.maxItems) };
    } catch (error) {
        console.warn(`SEO snapshot skipped for ${route.path}: ${error.message}`);
        return null;
    }
}

function apiSnapshotMarkup(route, snapshot) {
    const items = snapshotListItems(snapshot);
    if (!items.length) return '';
    if (snapshot.type === 'memes') {
        return `<section><h2>最新烂梗快照</h2><ol>${items.map((item) => `<li>${escapeHtml(item.name)}${item.metric != null ? ` <span class="seo-metric">复制 ${escapeHtml(String(item.metric))} 次</span>` : ''}</li>`).join('')}</ol><p class="seo-snapshot-note">此列表是构建时快照，进入页面后会加载最新数据。</p></section>`;
    }
    if (snapshot.type === 'stale') {
        return `<section><h2>当前烂度榜快照</h2><ol>${items.map((item) => `<li>${escapeHtml(item.name)}${item.metric != null ? ` <span class="seo-metric">烂度 ${escapeHtml(String(Math.round(Number(item.metric))))}</span>` : ''}</li>`).join('')}</ol><p class="seo-snapshot-note">榜单会随社区数据更新，进入页面后会加载最新排名。</p></section>`;
    }
    if (snapshot.type === 'matches') {
        return `<section><h2>赛事归档快照</h2><ul>${items.map((item) => `<li><strong>${escapeHtml(item.name)}</strong>${item.level ? ` · ${escapeHtml(item.level)}` : ''}${item.location ? ` · ${escapeHtml(item.location)}` : ''}${item.startTime ? ` · ${escapeHtml(item.startTime)}` : ''}</li>`).join('')}</ul><p class="seo-snapshot-note">赛事列表会随数据服务更新，进入页面后会加载完整列表。</p></section>`;
    }
    return '';
}

function snapshotListItems(snapshot) {
    if (!snapshot?.items?.length) return [];
    if (snapshot.type === 'memes') {
        return snapshot.items
            .filter((item) => typeof item.barrage === 'string' && item.barrage.trim())
            .map((item) => ({ name: item.barrage.trim(), metric: item.cnt }));
    }
    if (snapshot.type === 'stale') {
        return snapshot.items
            .filter((item) => typeof item.barrage === 'string' && item.barrage.trim())
            .map((item) => ({ name: item.barrage.trim(), metric: item.staleScore }));
    }
    if (snapshot.type === 'matches') {
        return snapshot.items
            .filter((item) => typeof item.matchesName === 'string' && item.matchesName.trim())
            .map((item) => ({
                name: item.matchesName.trim(),
                level: item.level,
                location: item.matchesLocation,
                startTime: item.startTime,
            }));
    }
    return [];
}

function snapshotSchemaMarkup(route, snapshot) {
    const items = snapshotListItems(snapshot);
    if (!items.length) return '';
    const schema = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: route.title,
        numberOfItems: items.length,
        itemListElement: items.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
        })),
    }).replaceAll('<', '\\u003c');
    return `<script type="application/ld+json">${schema}</script>`;
}

function snapshotMarkup(route, updateVersions, top20Years, apiSnapshot) {
    if (route.path === '/update' && updateVersions.length) {
        const sections = updateVersions.map(({ version, updates }) => `<section><h2>版本 ${escapeHtml(version)}</h2><ul>${updates.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul></section>`).join('');
        return `<div class="seo-content"><p class="seo-lead">${escapeHtml(route.content.lead)}</p>${sections}${apiSnapshotMarkup(route, apiSnapshot)}</div>`;
    }
    if (route.path === '/memeTop20' && top20Years.length) {
        const sections = top20Years.map(({ year, items }) => `<section><h2>${year} 年度 TOP20</h2><ol>${items.map((item) => `<li>${item.award ? `<strong>${escapeHtml(item.award)}</strong> ` : ''}${escapeHtml(item.content)}</li>`).join('')}</ol></section>`).join('');
        return `<div class="seo-content"><p class="seo-lead">${escapeHtml(route.content.lead)}</p>${sections}${apiSnapshotMarkup(route, apiSnapshot)}</div>`;
    }
    return `${contentMarkup(route.content).replace('</div>', `${apiSnapshotMarkup(route, apiSnapshot)}</div>`)}`;
}

for (const route of routes) {
    if (!route.path?.startsWith('/') || route.path.includes('?') || route.path.includes('#')) {
        throw new Error(`Invalid SEO route path: ${route.path}`);
    }
    if (routePaths.has(route.path)) {
        throw new Error(`Duplicate SEO route path: ${route.path}`);
    }
    if (!['shell', 'client', 'static'].includes(route.render)) {
        throw new Error(`SEO route has an invalid render policy: ${route.path}`);
    }
    if (route.indexable !== true && route.indexable !== false) {
        throw new Error(`SEO route is missing indexable policy: ${route.path}`);
    }
    if (route.indexable === true && (!route.title?.trim() || !route.description?.trim() || !route.kind?.trim())) {
        throw new Error(`SEO route is missing metadata: ${route.path}`);
    }
    if (route.indexable === true && route.render === 'shell' && (!route.content?.lead || !Array.isArray(route.content?.sections) || route.content.sections.length === 0)) {
        throw new Error(`SEO shell route is missing static content: ${route.path}`);
    }
    routePaths.add(route.path);
}

function metadataMarkup(route, apiSnapshot) {
    const url = new URL(route.canonicalPath || publicPath(route.path), siteOrigin).href;
    const title = escapeHtml(route.title);
    const description = escapeHtml(route.description);
    const schema = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': route.kind,
        name: route.title,
        description: route.description,
        url,
        isPartOf: { '@type': 'WebSite', name: 'sb6657 玩机器烂梗收集站', url: `${siteOrigin}/` },
    }).replaceAll('<', '\\u003c');

    const markup = [
        `<title>${title}</title>`,
        `<meta name="description" content="${description}">`,
        `<link rel="canonical" href="${url}">`,
        '<meta property="og:type" content="website">',
        '<meta property="og:locale" content="zh_CN">',
        `<meta property="og:title" content="${title}">`,
        `<meta property="og:description" content="${description}">`,
        `<meta property="og:url" content="${escapeHtml(url)}">`,
        '<meta property="og:image" content="https://sb6657oss.wishao.fun/6657boom.webp">',
        '<meta property="og:image:alt" content="6657 玩机器烂梗收集站横幅">',
        '<meta property="og:site_name" content="sb6657 玩机器烂梗收集站">',
        '<meta name="twitter:card" content="summary">',
        '<meta name="twitter:image" content="https://sb6657oss.wishao.fun/6657boom.webp">',
        `<script type="application/ld+json">${schema}</script>`,
    ].join('\n    ');
    return `${markup}${snapshotSchemaMarkup(route, apiSnapshot)}`;
}

function routeOutputPath(route) {
    return route.path === '/' ? 'index.html' : join(route.path.slice(1), 'index.html');
}

function routeShell(route, metadata, fallback) {
    return indexHtml.replace('<!-- SEO_META -->', metadata).replace('<!-- SEO_FALLBACK -->', fallback);
}

const updateVersions = await loadUpdateSnapshot();
await writeFile(join(outputDirectory, 'version.json'), JSON.stringify(updateVersions[0], null, 2) + '\n');

const top20Years = await loadTop20Snapshot();
const apiSnapshots = new Map();
for (const route of routes.filter((item) => item.render === 'shell' && item.snapshot)) {
    apiSnapshots.set(route.path, await fetchApiSnapshot(route));
}

for (const route of routes.filter((item) => (item.render === 'shell' || item.render === 'client') && !item.path.includes(':'))) {
    const relativePath = route.path === '/' ? 'index.html' : join(route.path.slice(1), 'index.html');
    const destination = join(outputDirectory, relativePath);
    const fallbackLinks = indexableRoutes
        .filter((item) => item.indexable && item.path !== route.path && item.path !== '/home')
        .map((item) => `<a href="${escapeHtml(new URL(publicPath(item.path), siteOrigin).href)}">${escapeHtml(item.title)}</a>`)
        .join('');
    const fallback = route.indexable
        ? `<main class="seo-fallback" id="seo-fallback"><h1>${escapeHtml(route.title)}</h1>${snapshotMarkup(route, updateVersions, top20Years, apiSnapshots.get(route.path))}<nav aria-label="公开页面">${fallbackLinks}</nav></main>`
        : '<main class="seo-fallback" id="seo-fallback" hidden></main>';
    const metadata = route.indexable
        ? `<!-- SEO_META_START -->${metadataMarkup(route, apiSnapshots.get(route.path))}<!-- SEO_META_END -->`
        : '<!-- SEO_META_START --><meta name="robots" content="noindex,follow"><!-- SEO_META_END -->';
    const html = routeShell(route, metadata, fallback);

    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, html);
}

const sitemapEntries = [
        ...indexableRoutes.filter((route) => route.sitemap).map((route) => route.path === '/games/流心西瓜.html' ? route.path : publicPath(route.path)),
].filter((path, index, paths) => paths.indexOf(path) === index);
const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sitemapEntries.map((path) => {
        const location = new URL(path, siteOrigin).href;
        return `  <url><loc>${escapeHtml(location)}</loc></url>`;
    }),
    '</urlset>',
    '',
].join(String.fromCharCode(10));

await writeFile(join(outputDirectory, 'sitemap.xml'), sitemap);
await writeFile(join(outputDirectory, '.nojekyll'), '');
console.log(`Generated SEO metadata for ${routes.length} routes and ${sitemapEntries.length} sitemap URLs.`);
