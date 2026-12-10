<template>
    <div class="douyu-binding">
        <div v-if="account.uid" class="bound-account">
            <div class="douyu-avatar-box">
                <img
                    v-if="account.avatarUrl && !accountAvatarFailed"
                    :src="account.avatarUrl"
                    alt="斗鱼头像"
                    class="douyu-avatar-img"
                    referrerpolicy="no-referrer"
                    @error="accountAvatarFailed = true"
                />
                <span v-else class="douyu-avatar-fallback">{{ getInitial(account.nickname) }}</span>
            </div>
            <el-tag type="success">已绑定</el-tag>
            <span>{{ account.nickname }}（UID：{{ account.uid }}）</span>
            <span v-if="account.badgeLevel && account.badgeLevel > 0" class="douyu-badge-pill">
                <span class="douyu-badge-name">6657粉丝牌</span>
                <span class="douyu-badge-level">Lv.{{ account.badgeLevel }}</span>
            </span>
        </div>
        <template v-else>
            <p class="instructions">
                请前往斗鱼直播间
                <a class="room-link" :href="roomUrl" target="_blank" rel="noopener noreferrer">{{ targetRoomId }}</a>
                发送下方 4 位绑定码，系统识别弹幕后即可确认绑定。
            </p>
            <div class="room-entry">
                <span class="room-label">目标直播间：{{ targetRoomId }}</span>
                <a class="room-jump-btn" :href="roomUrl" target="_blank" rel="noopener noreferrer">
                    跳转直播间 {{ targetRoomId }} 发送
                </a>
            </div>
            <div v-if="loading && !claim" class="loading-box">正在自动加载 4 位绑定码...</div>
            <template v-else-if="claim">
                <div class="claim-code-row">
                    <div class="claim-code">{{ claim.code }}</div>
                    <el-button size="small" @click="copyCode">复制绑定码</el-button>
                </div>
                <p class="claim-hint">{{ remaining }} 秒内发送有效，请保持此页面打开。</p>
                <div v-if="candidate.uid" class="candidate">
                    <div class="douyu-avatar-box">
                        <img
                            v-if="candidate.avatarUrl && !candidateAvatarFailed"
                            :src="candidate.avatarUrl"
                            alt="斗鱼头像"
                            class="douyu-avatar-img"
                            referrerpolicy="no-referrer"
                            @error="candidateAvatarFailed = true"
                        />
                        <span v-else class="douyu-avatar-fallback">{{ getInitial(candidate.nickname) }}</span>
                    </div>
                    <strong>检测到斗鱼账号</strong>
                    <span>{{ candidate.nickname }}（UID：{{ candidate.uid }}）</span>
                    <span v-if="candidate.badgeLevel && candidate.badgeLevel > 0" class="douyu-badge-pill">
                        <span class="douyu-badge-name">6657粉丝牌</span>
                        <span class="douyu-badge-level">Lv.{{ candidate.badgeLevel }}</span>
                    </span>
                    <el-button type="primary" :loading="confirming" @click="confirm">确认绑定</el-button>
                </div>
                <div class="claim-actions">
                    <el-button v-if="!candidate.uid && !poller" :loading="checking" @click="checkStatus">我已发送，检查状态</el-button>
                    <el-button link :loading="loading" @click="regenerate">重新生成</el-button>
                </div>
            </template>
            <div v-else class="retry-box">
                <el-button type="primary" :loading="loading" @click="start(true)">
                    {{ candidate.state === 'expired' ? '绑定码已过期，重新获取' : '获取 4 位绑定码' }}
                </el-button>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import {
    DEFAULT_DOUYU_BINDING_ROOM_ID,
    douyuBindingApi,
    getDouyuRoomUrl,
    type DouyuAccount,
    type DouyuClaim,
    type DouyuClaimStatus,
} from '@/apis/douyuBinding';
import { useAuthStore } from '@/stores/useAuthStore';

const props = defineProps<{ mode: 'account' | 'registration' }>();
const emit = defineEmits<{
    verified: [ticket: string];
    bound: [account: DouyuAccount];
}>();

const authStore = useAuthStore();
const account = ref<DouyuAccount>({});
const claim = ref<DouyuClaim | null>(null);
const candidate = ref<DouyuClaimStatus>({ state: 'pending' });
const remaining = ref(0);
const loading = ref(false);
const confirming = ref(false);
const checking = ref(false);
const accountAvatarFailed = ref(false);
const candidateAvatarFailed = ref(false);
let timer: number | undefined;
let poller: number | undefined;
let unmounted = false;

const targetRoomId = computed(() => claim.value?.roomId || DEFAULT_DOUYU_BINDING_ROOM_ID);
const roomUrl = computed(() => getDouyuRoomUrl(targetRoomId.value));

watch(() => account.value.avatarUrl, () => {
    accountAvatarFailed.value = false;
});

watch(() => candidate.value.avatarUrl, () => {
    candidateAvatarFailed.value = false;
});

function getInitial(name?: string): string {
    return (name || '鱼').trim().charAt(0).toUpperCase();
}

async function loadAccount(): Promise<boolean> {
    if (props.mode !== 'account') return false;
    try {
        const response = await douyuBindingApi.getAccount();
        if (unmounted) return false;
        if (response.code === 200) {
            account.value = response.data || {};
            authStore.setDouyuAccount(account.value.uid ? account.value : null);
            return Boolean(account.value.uid);
        }
    } catch {
        // 忽略初始化查询异常，允许用户重试
    }
    return false;
}

async function start(force = false) {
    if (loading.value) return;
    reset(false);
    loading.value = true;
    try {
        const response = props.mode === 'registration'
            ? await douyuBindingApi.startRegistration()
            : await douyuBindingApi.startAccount(force);
        if (unmounted) return;
        if (response.code !== 200) throw new Error(response.msg || '获取4位绑定码失败');
        claim.value = response.data as DouyuClaim;
        candidate.value = { state: 'pending' };
        remaining.value = claim.value?.expiresIn || 600;
        timer = window.setInterval(() => {
            remaining.value -= 1;
            if (remaining.value <= 0) {
                reset(true);
                candidate.value = { state: 'expired' };
            }
        }, 1000);
        poller = window.setInterval(() => void checkStatus(), 3000);
        void checkStatus();
    } catch (error) {
        if (!unmounted) {
            ElMessage.error(error instanceof Error ? error.message : '获取4位绑定码失败');
        }
    } finally {
        loading.value = false;
    }
}

function regenerate() {
    void start(true);
}

async function copyCode() {
    if (!claim.value?.code) return;
    try {
        await navigator.clipboard.writeText(claim.value.code);
        ElMessage.success(`4位绑定码已复制，请前往直播间 ${targetRoomId.value} 发送`);
    } catch {
        ElMessage.warning('复制失败，请手动输入绑定码：' + claim.value.code);
    }
}

async function checkStatus() {
    if (!claim.value || checking.value) return;
    checking.value = true;
    try {
        const ticket = claim.value.ticket;
        const response = props.mode === 'registration'
            ? await douyuBindingApi.registrationStatus(ticket)
            : await douyuBindingApi.accountStatus(ticket);
        if (unmounted || !claim.value || claim.value.ticket !== ticket) return;
        if (response.code === 200) {
            candidate.value = response.data as DouyuClaimStatus;
            if (candidate.value.state === 'expired') {
                reset(true);
                candidate.value = { state: 'expired' };
            }
            if (candidate.value.state === 'verified' && poller !== undefined) {
                window.clearInterval(poller);
                poller = undefined;
            }
        }
    } finally {
        checking.value = false;
    }
}

async function confirm() {
    if (!claim.value || confirming.value) return;
    confirming.value = true;
    try {
        if (props.mode === 'registration') {
            emit('verified', claim.value.ticket);
            reset(true);
            return;
        }
        const boundCandidate: DouyuAccount = {
            uid: candidate.value.uid,
            nickname: candidate.value.nickname,
            avatarUrl: candidate.value.avatarUrl,
            badgeLevel: candidate.value.badgeLevel,
        };
        const response = await douyuBindingApi.confirmAccount(claim.value.ticket);
        if (response.code !== 200) throw new Error(response.msg || '绑定失败');
        ElMessage.success('斗鱼账号绑定成功');
        reset(true);
        if (boundCandidate.uid) {
            account.value = boundCandidate;
            authStore.setDouyuAccount(boundCandidate);
        } else {
            await loadAccount();
        }
        emit('bound', account.value);
    } catch (error) {
        ElMessage.error(error instanceof Error ? error.message : '绑定失败');
    } finally {
        confirming.value = false;
    }
}

function reset(clearClaim = true) {
    if (timer !== undefined) window.clearInterval(timer);
    if (poller !== undefined) window.clearInterval(poller);
    timer = undefined;
    poller = undefined;
    if (clearClaim) {
        claim.value = null;
        candidate.value = { state: 'pending' };
        remaining.value = 0;
    }
}

async function initialize() {
    const alreadyBound = await loadAccount();
    if (!alreadyBound && !unmounted) {
        await start(false);
    }
}

void initialize();
onUnmounted(() => {
    unmounted = true;
    reset(true);
});
</script>

<style scoped>
.douyu-binding { display: grid; gap: 12px; }
.instructions, .claim-hint { margin: 0; color: var(--el-text-color-secondary); line-height: 1.6; font-size: 13px; }
.room-link { color: var(--el-color-primary); font-weight: 600; text-decoration: underline; }
.room-entry {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 12px;
    border-radius: 8px;
    background: var(--el-fill-color-light);
}
.room-label { font-size: 13px; color: var(--el-text-color-regular); font-weight: 500; }
.room-jump-btn {
    display: inline-flex;
    align-items: center;
    padding: 6px 12px;
    border-radius: 6px;
    background: var(--el-color-primary);
    color: #fff;
    font-size: 13px;
    font-weight: 500;
    text-decoration: none;
    transition: opacity 0.2s;
}
.room-jump-btn:hover { opacity: 0.9; }
.loading-box { padding: 18px 0; text-align: center; color: var(--el-text-color-secondary); font-size: 14px; }
.claim-code-row { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 6px 0; }
.claim-code { color: var(--el-color-primary); font-size: 38px; font-weight: 700; letter-spacing: 10px; text-align: center; }
.candidate, .bound-account { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.douyu-avatar-box {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    overflow: hidden;
    flex-shrink: 0;
    background: var(--el-color-primary-light-8);
    display: inline-flex;
    align-items: center;
    justify-content: center;
}
.douyu-avatar-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.douyu-avatar-fallback { color: var(--el-color-primary); font-size: 14px; font-weight: 600; }
.douyu-badge-pill {
    display: inline-flex;
    align-items: center;
    overflow: hidden;
    border-radius: 999px;
    border: 1px solid #f59e0b;
    font-size: 12px;
    line-height: 1;
}
.douyu-badge-name {
    padding: 3px 7px;
    background: #f59e0b;
    color: #fff;
    font-weight: 600;
}
.douyu-badge-level {
    padding: 3px 7px;
    background: var(--el-bg-color);
    color: #d97706;
    font-weight: 700;
}
.claim-actions, .retry-box { display: flex; align-items: center; justify-content: center; gap: 12px; }
</style>
