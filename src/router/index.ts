import { createRouter, createWebHistory } from 'vue-router';
import NotFoundView from '@/views/404.vue';
import seoRoutes from '@/seo/routes.json';

const seoPolicyByPath = new Map(seoRoutes.map((route) => [route.path, route]));
const canonicalOrigin = 'https://sb6657.cn';
const seoMeta = (path: string) => ({ seo: seoPolicyByPath.get(path) ?? { path, indexable: false, sitemap: false, render: 'client' } });

const applyRobotsMeta = (indexable: boolean) => {
    const content = indexable ? 'index,follow' : 'noindex,follow';
    let robots = document.head.querySelector('meta[name="robots"]');
    if (!robots) {
        robots = document.createElement('meta');
        robots.setAttribute('name', 'robots');
        document.head.appendChild(robots);
    }
    robots.setAttribute('content', content);
};

const applySeoHead = (to: { matched: Array<{ meta: Record<string, unknown> }>; path: string }) => {
    const policy = [...to.matched]
        .reverse()
        .map((record) => record.meta.seo as { indexable?: boolean; title?: string; description?: string; canonicalPath?: string } | undefined)
        .find(Boolean);
    const indexable = policy?.indexable === true;
    const title = policy?.title || 'sb6657 玩机器烂梗收集站';
    const description = policy?.description || '';
    const canonical = policy?.canonicalPath || (to.path === '/' ? '/' : `${to.path.replace(/\/+$/, '')}/`);

    document.title = title;
    let descriptionMeta = document.head.querySelector('meta[name="description"]');
    if (!descriptionMeta) {
        descriptionMeta = document.createElement('meta');
        descriptionMeta.setAttribute('name', 'description');
        document.head.appendChild(descriptionMeta);
    }
    descriptionMeta.setAttribute('content', description);

    const updateMeta = (property: string, content: string) => {
        let meta = document.head.querySelector(`meta[property="${property}"]`);
        if (!meta) {
            meta = document.createElement('meta');
            meta.setAttribute('property', property);
            document.head.appendChild(meta);
        }
        meta.setAttribute('content', content);
    };
    updateMeta('og:title', title);
    updateMeta('og:description', description);
    const canonicalUrl = new URL(canonical, canonicalOrigin).href;
    updateMeta('og:url', canonicalUrl);

    const existingCanonical = document.head.querySelector('link[rel="canonical"]');
    if (indexable) {
        const canonicalLink = existingCanonical || document.head.appendChild(document.createElement('link'));
        canonicalLink.setAttribute('rel', 'canonical');
        canonicalLink.setAttribute('href', canonicalUrl);
    } else {
        existingCanonical?.remove();
    }
};

const redirect = sessionStorage.getItem('spa_redirect');
if (redirect) {
    sessionStorage.removeItem('spa_redirect');
    window.history.replaceState(null, '', redirect);
}

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: '/',
            name: 'MainLayout',
            meta: seoMeta('/'),
            component: () => import('@/views/MainLayout/MainLayout.vue'),
            children: [
                // 路由映射
                { path: '', name: 'HomeRoot', meta: seoMeta('/'), component: () => import('@/views/MainLayout/components/Home.vue') },
                { path: 'home', name: 'Home', meta: seoMeta('/home'), component: () => import('@/views/MainLayout/components/Home.vue') },
                { path: 'ChatRoom', name: 'ChatRoom', meta: seoMeta('/ChatRoom'), component: () => import('@/components/ChatRoom.vue') },
                { path: 'aichat', name: 'AIChat', meta: seoMeta('/aichat'), component: () => import('@/views/MainLayout/components/AiGenerateMemes/AIChat.vue') },
                { path: 'image', name: 'image', meta: seoMeta('/image'), component: () => import('@/views/MainLayout/components/image.vue') },
                { path: 'test', name: 'test', meta: seoMeta('/test'), component: () => import('@/views/MainLayout/components/test.vue') },
                { path: 'Starrysky', name: 'Starrysky', meta: seoMeta('/Starrysky'), component: () => import('@/views/Starrysky.vue') },
                { path: 'Tampermonkey', name: 'Tampermonkey', meta: seoMeta('/Tampermonkey'), component: () => import('@/views/MainLayout/components/Tampermonkey.vue') },
                { path: 'UserInfo', name: 'UserInfo', meta: seoMeta('/UserInfo'), component: () => import('@/views/MainLayout/components/user/components/index.vue') },
                { path: 'post-bar', name: 'post-bar', meta: seoMeta('/post-bar'), component: () => import('@/views/MainLayout/components/post-bar/post-bar-main.vue') },
                { path: 'me-post', name: 'me-post', meta: seoMeta('/me-post'), component: () => import('@/views/MainLayout/components/post-bar/Me-Post.vue') },
                { path: 'me-memes', name: 'me-memes', meta: seoMeta('/me-memes'), component: () => import('@/views/MainLayout/components/user/components/Me-memes.vue') },
                { path: 'me-msg', name: 'me-msg', meta: seoMeta('/me-msg'), component: () => import('@/views/MainLayout/components/post-bar/Post-Message.vue') },
                { path: 'memes/:category', name: 'memes', meta: seoMeta('/memes/:category'), component: () => import('@/views/MainLayout/components/memes-view.vue') },
                { path: 'matchPrediction', name: 'matchPrediction', meta: seoMeta('/matchPrediction'), component: () => import('@/views/MainLayout/components/match-prediction/CS2Major.vue') },
                { path: 'matchLib', name: 'matchLib', meta: seoMeta('/matchLib'), component: () => import('@/views/MainLayout/components/match-prediction/matchLib.vue') },
                { path: 'dejaVuNiko', name: 'dejaVuNiko', meta: seoMeta('/dejaVuNiko'), component: () => import('@/views/MainLayout/components/deja-vu-niko.vue') },
                { path: '15warriorsDonk', name: '15warriorsDonk', meta: seoMeta('/15warriorsDonk'), component: () => import('@/views/MainLayout/components/15warriorsDonk.vue') },
                { path: 'update', name: 'update-timeline', meta: seoMeta('/update'), component: () => import('@/views/MainLayout/components/update-timeline.vue') },
                { path: 'shieldWord', name: 'shieldWord', meta: seoMeta('/shieldWord'), component: () => import('@/views/MainLayout/components/shieldWord.vue') },
                { path: 'memeTop20', name: 'memeTop20', meta: seoMeta('/memeTop20'), component: () => import('@/views/MainLayout/components/memeTop20.vue') },
                { path: 'stale', name: 'stale', meta: seoMeta('/stale'), component: () => import('@/views/MainLayout/components/stale-hot/stale.vue') },
                { path: 'hotwall', name: 'hotwall', meta: seoMeta('/hotwall'), component: () => import('@/views/MainLayout/components/stale-hot/hotwall.vue') },
                { path: 'arena', name: 'arena', meta: seoMeta('/arena'), component: () => import('@/views/MainLayout/components/play/arena.vue') },
                { path: 'growth', name: 'growth', meta: seoMeta('/growth'), component: () => import('@/views/MainLayout/components/play/growth.vue') },
                { path: 'lifecycle', name: 'lifecycle', meta: seoMeta('/lifecycle'), component: () => import('@/views/MainLayout/components/keep/lifecycle.vue') },
                { path: 'checkin', name: 'checkin', meta: seoMeta('/checkin'), component: () => import('@/views/MainLayout/components/keep/checkin.vue') },
                { path: 'lieDetector', name: 'lieDetector', meta: seoMeta('/lieDetector'), component: () => import('@/views/MainLayout/components/play/lie-detector.vue') },
            ],
        },
        {
            path: '/:catchAll(.*)', // 使用正则表达式捕获所有路径
            name: 'NotFound',
            meta: seoMeta('/:catchAll(.*)'),
            component: NotFoundView,
        },
    ],
});

router.afterEach((to) => {
    const matchedPolicy = [...to.matched]
        .reverse()
        .map((record) => record.meta.seo as { indexable?: boolean } | undefined)
        .find(Boolean);
    applyRobotsMeta(matchedPolicy?.indexable === true);
    applySeoHead(to);
});

export default router;

