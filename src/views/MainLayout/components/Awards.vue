<script setup lang="ts">
import { computed, defineAsyncComponent, onUnmounted, ref, watch } from 'vue';
import { ArrowLeft } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import CandidateHistory from '@/components/awards/CandidateHistory.vue';
import { createCountedCopy } from '@/utils/clipboard';
import { copyCountPlus1, plus1Error } from '@/apis/setMeme';
import PrizeGallery from '@/components/awards/PrizeGallery.vue';
import httpInstance from '@/apis/httpInstance';
import { awardsSeason, useAwardsSeason } from '@/composables/useAwardsSeason';
import { type Entry, entryId, readBallot } from '@/components/awards/ballot';

const AnnualHotList = defineAsyncComponent(() => import('@/components/AnnualHotList.vue'));
const { year, phase, countdown, preview } = useAwardsSeason();
const results = computed(() => phase.value === 'results');
const ballot = ref(readBallot(year.value));
const active = ref('');
const expanded = ref(false);
const search = ref('');
const rows = ref<(Entry & { weightedScore?: number; breakdown?: { label: string; score: number; weight: number }[] })[]>([]);
const showPrizes = ref(true);
const winners = ref<Entry[]>([]);
const filtered = computed(() => rows.value.filter((row) => row.barrage.toLowerCase().includes(search.value.trim().toLowerCase())));
const selected = ref<Entry>();
const choice = ref('');
const sending = ref(false);
const loading = ref(false);
const error = ref(false);
const endpoint = '/machine/hotTop20/loadTop20';
let revision = 0;

async function load() {
    const current = ++revision;
    loading.value = true;
    error.value = false;
    try {
        if (import.meta.env.DEV && preview.value) {
            const archive = (await import('@/components/awards/results2025.json')).default;
            if (current !== revision) return;
            rows.value = archive.top;
            winners.value = archive.winners;
        } else if (results.value) {
            const { data } = await httpInstance.get<{ Top20List: Entry[]; AwardsList: Entry[] }>(endpoint, { params: { pageNum: 1, pageSize: 20 } });
            if (current !== revision) return;
            rows.value = data.Top20List ?? [];
            winners.value = data.AwardsList ?? [];
        } else {
            const candidates: Entry[] = [];
            for (let pageNum = 1; pageNum <= 5; pageNum++) {
                const { data } = await httpInstance.get<{ list: Entry[]; total: number }>(endpoint, { params: { pageNum, pageSize: 10 } });
                if (current !== revision) return;
                candidates.push(...data.list);
                if (data.list.length < 10 || candidates.length >= data.total) break;
            }
            rows.value = candidates;
        }
    } catch {
        if (current === revision) error.value = true;
    } finally {
        if (current === revision) loading.value = false;
    }
}

function sync() {
    ballot.value = readBallot(year.value);
    if (!ballot.value.left || ballot.value.slots.some((slot) => slot.used && slot.name === active.value)) active.value = '';
}
window.addEventListener('storage', sync);
onUnmounted(() => {
    revision++;
    window.removeEventListener('storage', sync);
});
watch(
    [phase, preview],
    () => {
        revision++;
        selected.value = undefined;
        rows.value = [];
        winners.value = [];
        sync();
        if (results.value || phase.value === 'vote') load();
    },
    { immediate: true }
);

const historyEntry = ref<Entry>();
const copy = createCountedCopy();
async function copyCandidate(row: Entry) {
    const id = entryId(row);
    if (copy(row.barrage) && id && !(await copyCountPlus1('', String(id)))) plus1Error();
}

function choose(row: Entry) {
    choice.value = active.value;
    selected.value = row;
}

async function submit() {
    if (preview.value || sending.value || !selected.value || awardsSeason(Date.now()).phase !== 'vote') return;
    sync();
    const slot = ballot.value.slots.find((item) => item.name === choice.value && !item.used);
    if (!slot || !ballot.value.left) return ElMessage.warning('请重新选择可用奖项');
    const row = selected.value;
    const barrageId = entryId(row);
    if (barrageId == null || barrageId === '') return ElMessage.error('缺少烂梗编号，请刷新后重试');
    sending.value = true;
    try {
        const res = await httpInstance.post<string>('/machine/hotTop20/pick', { barrageId, awards: slot.name });
        const { key, left } = readBallot(year.value);
        if (res.code === 600) {
            if (res.data === 'lst=0') localStorage.setItem(key, '0');
            ElMessage.warning(res.msg || '投票未成功');
        } else if (res.code === 200) {
            localStorage.setItem(slot.id, '1');
            localStorage.setItem(key, String(Math.max(0, left - 1)));
            localStorage.setItem(slot.id + '-barrage', row.barrage);
            active.value = '';
            ElMessage.success(slot.name + '投票成功');
        }
        selected.value = undefined;
        sync();
        if (!ballot.value.left && phase.value === 'vote') load();
    } catch {
        ElMessage.warning('未能确认投票结果，请核对后重试');
    } finally {
        sending.value = false;
    }
}
</script>

<template>
    <main class="awards">
        <nav>
            <RouterLink to="/home">
                <el-icon><ArrowLeft /></el-icon>
                返回首页
            </RouterLink>
            <RouterLink to="/memeTop20">历届 TOP20 ↗</RouterLink>
        </nav>
        <AnnualHotList v-if="phase === 'early'" class="legacy" />
        <header v-else class="special">
            <div>
                <div class="mast">斗鱼玩机器 · 6657</div>
                <h1>{{ year }} 年度烂梗大赏</h1>
            </div>
            <img src="@/components/awards/commentator.svg" alt="" />
        </header>
        <p v-if="phase === 'closed'" class="notice">本届评选尚未开始，先去看看历届榜单吧。</p>
        <section v-if="phase === 'vote'" class="brief">
            <div class="deadline">
                终选还剩
                <strong>{{ countdown }}</strong>
            </div>
            <p>
                <strong>一票两用</strong>
                · 按去年规则，这票既算进 TOP20，也算进你选的单项奖。
            </p>
            <details>
                <summary>怎么算分？</summary>
                每人 6 票，每个奖项限投一次。选中烂梗和奖项后逐票确认，投完可查看票数。北京时间 1 月 1 日零点揭晓。
                <p>2025 年综合分 = 投票得分 × 75% + 复制得分 × 15% + 投稿时间得分 × 10%。今年权重以最终公布为准。</p>
            </details>
        </section>
        <template v-if="results || phase === 'vote'">
            <p v-if="loading" class="notice">正在加载{{ results ? '榜单' : '入围烂梗' }}…</p>
            <div v-else-if="error || (!rows.length && !winners.length)" class="notice">
                {{ error ? '加载失败' : results ? '榜单正在统计中' : '入围名单暂未公布' }}
                <button @click="load">重新加载</button>
            </div>
            <section v-else-if="results">
                <div class="boards" role="group" aria-label="切换榜单">
                    <button :aria-pressed="showPrizes" @click="showPrizes = true">年度单项奖</button>
                    <button :aria-pressed="!showPrizes" @click="showPrizes = false">综合 TOP20</button>
                    <small v-if="preview">2025 结果预览</small>
                </div>
                <PrizeGallery v-if="showPrizes" :winners="winners" />
                <template v-else>
                    <p v-if="!rows.length">榜单待公布</p>
                    <div class="podium">
                        <article v-for="(row, i) in rows.slice(0, 3)" :key="i">
                            <strong>第 {{ i + 1 }} 名</strong>
                            <p>{{ row.barrage }}</p>
                            <div v-if="preview && i === 0 && row.breakdown" class="report">
                                <div>
                                    冠军成绩单
                                    <span>编号 {{ row.barrageId }}</span>
                                </div>
                                <dl>
                                    <div v-for="part in row.breakdown" :key="part.label">
                                        <dt>{{ part.label }}</dt>
                                        <dd>{{ part.score }}</dd>
                                        <dd>权重 {{ part.weight }}%</dd>
                                    </div>
                                </dl>
                            </div>
                            <small v-if="preview && row.weightedScore != null">综合分 {{ row.weightedScore.toFixed(2) }}</small>
                        </article>
                    </div>
                    <div v-for="(row, i) in rows.slice(3, 20)" :key="i" class="line">
                        <strong>{{ String(i + 4).padStart(2, '0') }}</strong>
                        <p>{{ row.barrage }}</p>
                        <small v-if="preview && row.weightedScore != null">综合分 {{ row.weightedScore.toFixed(2) }}</small>
                    </div>
                </template>
                <nav>
                    <a v-for="n in ['一', '二', '三']" :key="n" :href="'https://cdn.hguofichp.cn/sb6657.cn' + year + 'TOP20第' + n + '阶段评选结果.xlsx'">第{{ n }}阶段数据 ↓</a>
                </nav>
            </section>
            <section v-else class="voting">
                <div>
                    <div class="tools">
                        <h2>
                            入围烂梗
                            <small>{{ filtered.length }} / {{ rows.length }}</small>
                        </h2>
                        <input v-model="search" type="search" placeholder="搜烂梗" aria-label="搜索入围烂梗" />
                    </div>
                    <p v-if="!filtered.length" class="notice">
                        没找到这个梗
                        <button @click="search = ''">清空搜索</button>
                    </p>
                    <div v-for="row in filtered" :key="entryId(row)" class="line candidate">
                        <small class="index">{{ String(rows.indexOf(row) + 1).padStart(2, '0') }}</small>
                        <p>{{ row.barrage }}</p>
                        <div class="actions">
                            <button @click="copyCandidate(row)">复制</button>
                            <button @click="historyEntry = row">梗历史</button>
                        </div>
                        <button v-if="ballot.left" @click="choose(row)">投票</button>
                        <small v-else-if="row.pickCnt != null">{{ row.pickCnt }} 票</small>
                    </div>
                </div>
                <CandidateHistory v-if="historyEntry" :entry="historyEntry" @close="historyEntry = undefined" />
                <aside :class="{ expanded }">
                    <h2>我的选票 · 剩余 {{ ballot.left }} 票</h2>
                    <button class="toggle" :aria-expanded="expanded" @click="expanded = !expanded">{{ active || '我的选票' }} · 剩 {{ ballot.left }} 票 {{ expanded ? '▾' : '▴' }}</button>
                    <div class="slots">
                        <small>{{ ballot.left ? '先挑奖或先挑梗都行' : '本轮已投完' }} · 本机记录</small>
                        <button
                            v-for="(slot, index) in ballot.slots"
                            :key="slot.id"
                            :disabled="slot.used || !ballot.left"
                            :aria-pressed="active === slot.name"
                            @click="
                                active = active === slot.name ? '' : slot.name;
                                expanded = false;
                            ">
                            <span class="stub">0{{ index + 1 }}</span>
                            <span class="paper">
                                <b>{{ slot.name }}</b>
                                <span v-if="slot.used">{{ slot.text || '本机未保存原文' }}</span>
                                <span v-else>{{ active === slot.name ? '去挑一条梗' : '待投' }}</span>
                            </span>
                            <i v-if="slot.used">已投</i>
                        </button>
                    </div>
                </aside>
                <el-dialog class="vote-sheet" :model-value="!!selected" title="确认投票" width="min(92vw, 460px)" align-center :close-on-click-modal="false" :show-close="!sending" :close-on-press-escape="!sending" @close="selected = undefined">
                    <div class="confirm">
                        <p>{{ selected?.barrage }}</p>
                        <el-radio-group v-model="choice" :disabled="sending">
                            <el-radio v-for="slot in ballot.slots" :key="slot.id" :value="slot.name" :disabled="slot.used">{{ slot.name }} {{ slot.used ? '· 已投' : '' }}</el-radio>
                        </el-radio-group>
                    </div>
                    <template #footer>
                        <el-button :disabled="sending" @click="selected = undefined">取消</el-button>
                        <el-button type="primary" :disabled="!choice || !ballot.left" :loading="sending" @click="submit">确认投出 1 票</el-button>
                    </template>
                </el-dialog>
            </section>
        </template>
    </main>
</template>

<style scoped lang="scss" src="@/components/awards/awards.scss"></style>
