<script setup lang="ts">
import { computed, ref } from 'vue';
import { getMemeDnaGraphV6 } from '@/apis/memeDnaV6';
import type { MemeGraphV6 } from '@/types/memeDnaV6';
import { entryId, type Entry } from '@/components/awards/ballot';

const props = defineProps<{ entry: Entry }>();
defineEmits<{ close: [] }>();
const graph = ref<MemeGraphV6>();
const pending = ref(false);
const id = Number(entryId(props.entry));
const related = computed(() => (graph.value?.nodes ?? []).filter((node) => Number(node.id) !== id && node.text).sort((a, b) => (a.submitTime || '9999').localeCompare(b.submitTime || '9999')));

async function load() {
    if (!id) return;
    pending.value = true;
    try {
        const result = await getMemeDnaGraphV6(id);
        if (!result._failure && result.flatData?.center) graph.value = result.flatData;
    } catch {
        graph.value = undefined;
    } finally {
        pending.value = false;
    }
}
load();
</script>

<template>
    <el-dialog :model-value="true" title="梗历史" width="min(92vw, 600px)" align-center @closed="$emit('close')">
        <div class="history">
            <b>{{ entry.barrage }}</b>
            <p v-if="pending">正在查找投稿记录…</p>
            <template v-else-if="graph">
                <p>投稿于 {{ graph.center.submitTime || '未知时间' }} · 累计复制 {{ graph.center.cnt ?? '—' }} 次</p>
                <h3>相关弹幕 · 按投稿时间排列</h3>
                <small>根据站内梗 DNA 匹配，关联不代表出处。</small>
                <p v-if="!related.length">暂无关联记录</p>
                <ol v-else>
                    <li v-for="node in related" :key="node.id">
                        <small>{{ node.submitTime || '时间未知' }} · #{{ node.id }}</small>
                        {{ node.text }}
                    </li>
                </ol>
            </template>
            <p v-else-if="!id">缺少烂梗编号，无法查询。</p>
            <p v-else>
                暂时查不到记录
                <el-button link type="primary" @click="load">重试</el-button>
            </p>
        </div>
    </el-dialog>
</template>

<style scoped lang="scss">
.history {
    max-height: 65dvh;
    overflow: auto;
    overflow-wrap: anywhere;
    line-height: 1.7;
    color: var(--el-text-color-primary);
}
h3 {
    margin: 20px 0 0;
}
small {
    display: block;
    color: var(--el-text-color-secondary);
}
ol {
    padding-left: 18px;
    border-left: 2px solid #ffd34c;
}
li {
    margin: 14px 0;
    list-style: disc;
}
li::marker {
    color: #dfad10;
}
</style>
