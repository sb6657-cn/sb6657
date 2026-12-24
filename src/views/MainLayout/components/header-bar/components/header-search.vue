<template>
    <div class="header-search" @focusout="handleFocusOut" @keydown.esc="handleEscape">
        <div class="header-search-box" :class="{ 'is-focused': isFocused }">
            <input ref="inputRef" v-model="enteringSearchKey" class="header-search-input" type="search" inputmode="search" enterkeyhint="search" placeholder="输入以搜索烂梗..." aria-label="搜索烂梗" @focus="isFocused = true" @keyup.enter.prevent.stop="handleSearchMeme()" />
            <button v-if="enteringSearchKey" type="button" class="header-search-icon header-search-clear" aria-label="清空搜索内容" @mousedown.prevent @click="clearSearchKey">
                <X :size="14" />
            </button>
            <button type="button" class="header-search-icon header-search-submit" aria-label="搜索" @click="handleSearchMeme()">
                <Search :size="15" />
            </button>
        </div>

        <transition name="history-fade">
            <div v-if="showSuggestions && searchGroups.length" class="search-panel" @mousedown.prevent>
                <section v-for="group in searchGroups" :key="group.title" class="search-group" :class="{ hot: group.hot }">
                    <div class="search-group-title">
                        <component :is="group.hot ? Flame : Clock" :size="13" aria-hidden="true" />
                        {{ group.title }}
                        <el-button v-if="!group.hot" link type="info" size="small" :icon="Trash2" aria-label="清空搜索记录" @click="clearSearchHistory">清空</el-button>
                    </div>
                    <button v-for="word in group.words" :key="word" type="button" class="search-tag" :title="word" @click="handleSearchMeme(word)">{{ word }}</button>
                </section>
            </div>
        </transition>
    </div>
</template>

<script setup lang="ts">
import httpInstance from '@/apis/httpInstance';
import { Clock, Flame, X, Trash2, Search } from '@lucide/vue';
import { ElMessage } from 'element-plus';
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const SEARCH_QUERY_KEY = 'search';
const SEARCH_HISTORY_STORAGE_KEY = 'sb6657-search-history';
const SEARCH_HISTORY_MAX_COUNT = 5;
const enteringSearchKey = ref('');
const isFocused = ref(false);
const inputRef = ref<HTMLInputElement | null>(null);
const route = useRoute();
const router = useRouter();
const searchHistory = ref<string[]>(loadSearchHistory());
const hotSearches = ref<string[]>([]);
const showSuggestions = computed(() => isFocused.value && !enteringSearchKey.value.trim());
const searchGroups = computed(() =>
    [
        { title: '热门搜索', hot: true, words: hotSearches.value },
        { title: '搜索记录', hot: false, words: searchHistory.value },
    ].filter((group) => group.words.length)
);

let nextRefresh = 0;
watch(showSuggestions, async (visible) => {
    if (!visible || Date.now() < nextRefresh) return;
    nextRefresh = Date.now() + 5 * 60 * 1000;
    try {
        const res = await httpInstance.get('/machine/WordCloud');
        const words = Array.isArray(res) ? res : res.data;
        if (!Array.isArray(words)) return;

        const ranked = words
            .map((word) => ({ name: typeof word?.name === 'string' ? word.name.trim() : '', value: Number(word?.value) }))
            .filter(({ name, value }) => name && Number.isFinite(value) && value > 0)
            .sort((a, b) => b.value - a.value);
        hotSearches.value = [...new Set(ranked.map((word) => word.name))].slice(0, 5);
    } catch {
        nextRefresh = 0;
    }
});

function loadSearchHistory(): string[] {
    try {
        const raw = localStorage.getItem(SEARCH_HISTORY_STORAGE_KEY);
        if (!raw) return [];
        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.filter((item): item is string => typeof item === 'string' && item.trim() !== '').slice(0, SEARCH_HISTORY_MAX_COUNT);
    } catch {
        return [];
    }
}

function saveSearchHistory(searchKey: string) {
    const next = [searchKey, ...searchHistory.value.filter((item) => item !== searchKey)].slice(0, SEARCH_HISTORY_MAX_COUNT);
    searchHistory.value = next;
    try {
        localStorage.setItem(SEARCH_HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
        // 存储异常时仅保留内存记录
    }
}

function clearSearchHistory() {
    searchHistory.value = [];
    inputRef.value?.focus();
    try {
        localStorage.removeItem(SEARCH_HISTORY_STORAGE_KEY);
    } catch {
        // 忽略移除异常
    }
}

function handleSearchMeme(searchKey = enteringSearchKey.value) {
    const nextSearchKey = searchKey.trim();
    if (nextSearchKey === '') {
        ElMessage.warning('请输入搜索内容');
        inputRef.value?.focus();
        return;
    }

    enteringSearchKey.value = nextSearchKey;
    isFocused.value = false;
    inputRef.value?.blur();
    saveSearchHistory(nextSearchKey);
    void router.push({
        query: {
            ...route.query,
            [SEARCH_QUERY_KEY]: nextSearchKey,
        },
    });
}

function handleFocusOut(event: FocusEvent) {
    const container = event.currentTarget as HTMLElement;
    if (!container.contains(event.relatedTarget as Node | null)) isFocused.value = false;
}

function clearSearchKey() {
    enteringSearchKey.value = '';
    inputRef.value?.focus();
}

function handleEscape(event: KeyboardEvent) {
    event.preventDefault();
    (event.target as HTMLElement).blur();
}
</script>

<style scoped lang="scss">
.header-search {
    position: relative;
}

.header-search-box {
    width: 100%;
    height: 32px;
    display: flex;
    align-items: center;
    gap: 2px;
    padding-left: 9px;
    border: 1px solid var(--el-border-color);
    border-radius: 4px;
    background: var(--el-fill-color-blank);
    transition: border-color 0.2s;

    &.is-focused {
        border-color: var(--el-color-primary);
    }
}

.header-search-input {
    min-width: 0;
    flex: 1;
    height: 100%;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--el-text-color-primary);
    font-size: 13px;
    -webkit-appearance: none;
    appearance: none;

    &::placeholder {
        color: var(--el-text-color-placeholder);
    }

    &::-webkit-search-cancel-button {
        display: none;
    }

    &::-webkit-search-decoration {
        display: none;
    }
}

.header-search-icon {
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    margin-right: 3px;
    border: 0;
    border-radius: 3px;
    background: transparent;
    color: var(--el-text-color-secondary);
    cursor: pointer;
    transition:
        color 0.2s,
        background-color 0.2s;

    &:hover {
        background-color: var(--el-fill-color-light);
        color: var(--el-color-primary);
    }
}

.search-panel {
    width: 300px;
    max-height: 50dvh;
    overflow-y: auto;
    position: absolute;
    top: calc(100% + 4px);
    left: 0;
    z-index: 200;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 4px;
    background: var(--el-bg-color-overlay);
    box-shadow: var(--el-box-shadow-light);
}

.search-group {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 10px 12px;

    & + & {
        border-top: 1px solid var(--el-border-color-lighter);
    }
}

.search-group-title {
    width: 100%;
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 4px;
    color: var(--el-text-color-regular);
    font-size: 12px;
    font-weight: 600;
    line-height: 20px;
}

.search-tag {
    max-width: 100%;
    height: 24px;
    padding: 0 7px;
    border: 0;
    border-radius: 6px;
    background: var(--el-fill-color-light);
    color: var(--el-text-color-primary);
    font-size: 12px;
    cursor: pointer;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;

    &:hover {
        box-shadow: inset 0 0 0 1px currentColor;
    }
}

.hot .search-tag {
    background: var(--el-color-danger-light-9);
    color: var(--el-color-danger-dark-2);
}

@media (max-width: 768px) {
    .header-search {
        position: static;
    }

    .search-panel {
        width: 100%;
    }

    .search-tag {
        height: 28px;
    }
}

.history-fade-enter-active,
.history-fade-leave-active {
    transition:
        opacity 0.15s,
        transform 0.15s;
}

.history-fade-enter-from,
.history-fade-leave-to {
    opacity: 0;
    transform: translateY(-4px);
}
</style>
