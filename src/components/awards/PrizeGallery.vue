<script setup lang="ts">
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { CopyDocument } from '@element-plus/icons-vue';
import type { Entry } from '@/components/awards/ballot';

defineProps<{ winners: Entry[] }>();
const expanded = ref(new Set<number>());
async function copy(text: string) {
    try {
        await navigator.clipboard.writeText(text);
        ElMessage.success('弹幕已复制');
    } catch {
        ElMessage.warning('请长按或选中弹幕复制');
    }
}
</script>

<template>
    <p v-if="!winners.length" class="notice">单项奖待公布</p>
    <ol v-else class="gallery">
        <li v-for="(item, i) in winners" :key="item.awards">
            <h3>
                {{ item.awards?.replace(/^年度/, '') }}
            </h3>
            <div class="quote">
                <p :class="{ folded: !expanded.has(i) }">{{ item.barrage }}</p>
                <button v-if="item.barrage.length > 65" :aria-expanded="expanded.has(i)" @click="expanded.has(i) ? expanded.delete(i) : expanded.add(i)">{{ expanded.has(i) ? '收起' : '展开全文' }}</button>
            </div>
            <small v-if="item.pickCnt != null">
                <b>{{ item.pickCnt }}</b>
                票
            </small>
            <button class="copy" @click="copy(item.barrage)">
                <el-icon><CopyDocument /></el-icon>
                复制
            </button>
        </li>
    </ol>
</template>

<style scoped lang="scss">
.gallery {
    padding: 0;
    margin: 0;
    list-style: none;
}
li {
    display: grid;
    grid-template-columns: 148px minmax(0, 1fr) 78px 60px;
    align-items: center;
    gap: 24px;
    padding: 18px 14px;
    border-bottom: 1px solid var(--edge);
}
li:nth-child(odd) {
    background: #1b2939;
}
li:hover {
    background: #24364b;
}
h3 {
    display: flex;
    align-items: center;
    gap: 14px;
    margin: 0;
    font-size: 16px;
    color: #ffc28f;
}
.quote {
    min-width: 0;
}
p {
    font-size: 16px;
    line-height: 1.65;
    margin: 0;
    white-space: pre-wrap;
}
.folded:has(+ button) {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
}
small {
    text-align: right;
    color: #bbb;
}
b {
    font: bold 19px monospace;
    color: #fff;
}
button {
    background: transparent;
    color: #ffb77b;
    border: none;
    padding: 7px 0;
}
.copy {
    color: #bbb;
    display: flex;
    gap: 5px;
    align-items: center;
    justify-content: center;
    font-size: 14px;
}
button:hover {
    color: white;
    text-decoration: underline;
}
@media (max-width: 950px) {
    li {
        grid-template-columns: 1fr auto auto;
        gap: 10px 14px;
        padding: 14px 10px;
    }
    .quote {
        grid-row: 2;
        grid-column: 1/-1;
    }
    p,
    h3 {
        font-size: 16px;
    }
    h3 {
        gap: 8px;
    }
    b {
        font-size: 20px;
    }
}
</style>
