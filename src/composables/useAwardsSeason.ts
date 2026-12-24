import { computed, onUnmounted, ref } from 'vue';

export function awardsSeason(time: number) {
    const year = new Date(time + 8 * 3600000).getUTCFullYear();
    if (time < Date.UTC(year, 0, 15, 16)) return { year: year - 1, phase: 'results' };
    if (time < Date.UTC(year, 10, 30, 16)) return { year, phase: 'closed' };
    if (time < Date.UTC(year, 11, 24)) return { year, phase: 'early' };
    return { year, phase: 'vote' };
}

export function useAwardsSeason() {
    const now = ref(Date.now());
    const timer = window.setInterval(() => (now.value = Date.now()), 1000);
    onUnmounted(() => window.clearInterval(timer));
    const season = computed(() => awardsSeason(now.value));
    const year = computed(() => (preview.value ? 2025 : season.value.year));
    const preview = computed(() => import.meta.env.DEV && season.value.phase === 'vote' && new URLSearchParams(window.location.search).get('preview') !== 'vote');
    const phase = computed(() => (preview.value ? 'results' : season.value.phase));
    const countdown = computed(() => {
        const seconds = Math.ceil((Date.UTC(year.value, 11, 31, 16) - now.value) / 1000);
        const clock = new Date(seconds * 1000).toISOString().slice(11, 19);
        return Math.floor(seconds / 86400) + ' 天 ' + clock;
    });
    return { year, phase, countdown, preview };
}
