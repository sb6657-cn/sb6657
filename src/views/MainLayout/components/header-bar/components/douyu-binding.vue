<template>
    <div class="douyu-binding">
        <div v-if="account.uid" class="bound-account">
            <el-tag type="success">已绑定</el-tag>
            <span>{{ account.nickname }}（UID {{ account.uid }}）</span>
        </div>
        <template v-else>
            <p class="instructions">生成五位码后，前往下方显示的斗鱼直播间发送该码，再确认弹幕中的账号。</p>
            <el-button v-if="!claim" type="primary" :loading="loading" @click="start">{{ candidate.state === 'expired' ? '绑定码已过期，重新生成' : '生成五位码' }}</el-button>
            <template v-if="claim">
                <p class="claim-hint">绑定监听房间：{{ claim.roomId }}</p>
                <div class="claim-code">{{ claim.code }}</div>
                <p class="claim-hint">{{ remaining }} 秒内发送有效，请保持此页面打开。</p>
                <div v-if="candidate.uid" class="candidate">
                    <strong>检测到斗鱼账号</strong>
                    <span>{{ candidate.nickname }}（UID {{ candidate.uid }}）</span>
                    <el-button type="primary" :loading="loading" @click="confirm">确认绑定</el-button>
                </div>
                <el-button v-else-if="!poller" :loading="checking" @click="checkStatus">我已发送，检查状态</el-button>
                <el-button link @click="reset">重新生成</el-button>
            </template>
        </template>
    </div>
</template>

<script setup lang="ts">
import { onUnmounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { douyuBindingApi, type DouyuAccount, type DouyuClaim, type DouyuClaimStatus } from '@/apis/douyuBinding';

const props = defineProps<{ mode: 'account' | 'registration' }>();
const emit = defineEmits<{ verified: [ticket: string] }>();
const account = ref<DouyuAccount>({});
const claim = ref<DouyuClaim | null>(null);
const candidate = ref<DouyuClaimStatus>({ state: 'pending' });
const remaining = ref(0);
const loading = ref(false);
const checking = ref(false);
let timer: number | undefined;
let poller: number | undefined;

async function loadAccount() {
    if (props.mode !== 'account') return;
    const response = await douyuBindingApi.getAccount();
    if (response.code === 200) account.value = response.data || {};
}

async function start() {
    loading.value = true;
    try {
        const response = props.mode === 'registration'
            ? await douyuBindingApi.startRegistration()
            : await douyuBindingApi.startAccount();
        if (response.code !== 200) throw new Error(response.msg || '生成五位码失败');
        claim.value = response.data as DouyuClaim;
        remaining.value = claim.value?.expiresIn || 300;
        timer = window.setInterval(() => {
            remaining.value -= 1;
            if (remaining.value <= 0) reset();
        }, 1000);
        poller = window.setInterval(() => void checkStatus(), 3000);
    } catch (error) {
        ElMessage.error(error instanceof Error ? error.message : '生成五位码失败');
    } finally {
        loading.value = false;
    }
}

async function checkStatus() {
    if (!claim.value) return;
    checking.value = true;
    try {
        const response = props.mode === 'registration'
            ? await douyuBindingApi.registrationStatus(claim.value.ticket)
            : await douyuBindingApi.accountStatus(claim.value.ticket);
        if (response.code === 200) {
            candidate.value = response.data as DouyuClaimStatus;
            if (candidate.value.state === 'expired') reset();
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
    if (!claim.value) return;
    loading.value = true;
    try {
        if (props.mode === 'registration') {
            emit('verified', claim.value.ticket);
            reset();
            return;
        }
        const response = await douyuBindingApi.confirmAccount(claim.value.ticket);
        if (response.code !== 200) throw new Error(response.msg || '绑定失败');
        ElMessage.success('斗鱼账号绑定成功');
        reset();
        await loadAccount();
    } catch (error) {
        ElMessage.error(error instanceof Error ? error.message : '绑定失败');
    } finally {
        loading.value = false;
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
    }
}

void loadAccount();
onUnmounted(() => reset());
</script>

<style scoped>
.douyu-binding { display: grid; gap: 12px; }
.instructions, .claim-hint { margin: 0; color: var(--el-text-color-secondary); line-height: 1.6; }
.claim-code { color: var(--el-color-primary); font-size: 36px; font-weight: 700; letter-spacing: 8px; text-align: center; }
.candidate, .bound-account { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
</style>
