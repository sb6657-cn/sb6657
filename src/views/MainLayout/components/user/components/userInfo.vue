<template>
  <el-form ref="userRef" :model="form" :rules="rules" label-width="80px">
    <el-form-item label="昵称" prop="nickName">
      <el-input v-model="form.nickName" maxlength="30" :disabled="renameQuota <= 0" />
      <span class="rename-tip" v-if="renameQuota >= 0">剩余改名次数：{{ renameQuota }}</span>
    </el-form-item>
    <el-form-item label="手机号">
      <el-input :model-value="form.phonenumber" disabled maxlength="11" />
    </el-form-item>
    <el-form-item label="邮箱">
      <el-input :model-value="form.email" disabled maxlength="50" />
    </el-form-item>
    <el-form-item label="斗鱼账号">
      <div v-if="authStore.isDouyuBound" class="douyu-status-row">
        <div class="douyu-avatar-box">
          <img
            v-if="authStore.douyuAccount?.avatarUrl && !douyuAvatarFailed"
            :src="authStore.douyuAccount.avatarUrl"
            alt="斗鱼头像"
            class="douyu-avatar-img"
            referrerpolicy="no-referrer"
            @error="douyuAvatarFailed = true"
          />
          <span v-else class="douyu-avatar-fallback">{{ douyuAvatarInitial }}</span>
        </div>
        <div class="douyu-account-meta">
          <div class="douyu-account-header">
            <span class="douyu-account-name">{{ authStore.douyuAccount?.nickname || '斗鱼水友' }}</span>
            <el-tag type="success" size="small">已绑定</el-tag>
            <span v-if="authStore.douyuAccount?.badgeLevel > 0" class="douyu-badge-pill">
              <span class="douyu-badge-name">6657粉丝牌</span>
              <span class="douyu-badge-level">Lv.{{ authStore.douyuAccount?.badgeLevel }}</span>
            </span>
          </div>
          <span class="douyu-account-uid">UID：{{ authStore.douyuAccount?.uid }}</span>
          <span v-if="!(authStore.douyuAccount?.badgeLevel > 0)" class="douyu-badge-tip">
            6657粉丝牌：暂未同步（佩戴6657粉丝牌在直播间发言后自动同步）
          </span>
        </div>
      </div>
      <div v-else class="douyu-status-row">
        <el-tag type="info">未绑定</el-tag>
        <el-button type="primary" link @click="douyuBindingVisible = true">绑定斗鱼账号</el-button>
      </div>
    </el-form-item>
    <el-form-item>
      <el-button type="primary" @click="submit">保存</el-button>
    </el-form-item>
  </el-form>
  <el-dialog v-model="douyuBindingVisible" title="绑定斗鱼账号" :width="dialogWidth" :append-to-body="true">
    <douyu-binding v-if="douyuBindingVisible" mode="account" @bound="handleDouyuBound" />
  </el-dialog>
</template>

<script setup>
import { ref, computed, getCurrentInstance, watch } from 'vue';
import httpInstance from "@/apis/httpInstance";
import { useAuthStore } from "@/stores/useAuthStore";
import { useIsMobile } from "@/composables/useIsMobile";
import DouyuBinding from "@/views/MainLayout/components/header-bar/components/douyu-binding.vue";

const props = defineProps({
  user: {
    type: Object,
    default: () => ({})
  }
});
const emit = defineEmits(['nickname-updated']);

const { proxy } = getCurrentInstance();
const authStore = useAuthStore();
const isMobile = useIsMobile();

const form = ref({});
const renameQuota = ref(-1);
const douyuBindingVisible = ref(false);
const douyuAvatarFailed = ref(false);
const dialogWidth = computed(() => (isMobile.value ? '95%' : '420px'));
const douyuAvatarInitial = computed(() => (authStore.douyuAccount?.nickname || '鱼').trim().charAt(0).toUpperCase());

void authStore.fetchDouyuAccount(true);

watch(() => authStore.douyuAccount?.avatarUrl, () => {
  douyuAvatarFailed.value = false;
});

function handleDouyuBound() {
  douyuBindingVisible.value = false;
}

const rules = ref({
  nickName: [{ required: true, message: "用户昵称不能为空", trigger: "blur" }],
});

function submit() {
  proxy.$refs.userRef.validate(valid => {
    if (valid) {
      if (form.value.nickName === props.user?.nickName) {
        proxy.$modal.msgSuccess("修改成功");
        return;
      }
      httpInstance.put("/system/user/profile", { nickName: form.value.nickName }).then(res => {
        proxy.$modal.msgSuccess("修改成功");
        emit('nickname-updated', form.value.nickName);
        if (res && res.data && res.data.renameQuota !== undefined) {
          renameQuota.value = Number(res.data.renameQuota);
        } else if (renameQuota.value > 0) {
          renameQuota.value = renameQuota.value - 1;
        }
      });
    }
  });
}

watch(() => props.user, user => {
  if (user) {
    form.value = { nickName: user.nickName, phonenumber: user.phonenumber, email: user.email };
    if (user.renameQuota === undefined || user.renameQuota === null || user.renameQuota === '') {
      renameQuota.value = 1;
    } else {
      renameQuota.value = Number(user.renameQuota);
    }
  }
},{ immediate: true });
</script>

<style lang="scss" scoped>
.rename-tip {
  margin-left: 12px;
  color: #909399;
  font-size: 12px;

  html.dark & {
    color: var(--el-text-color-secondary);
  }
}

.douyu-status-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.douyu-avatar-box {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
  background: var(--el-color-primary-light-8);
  border: 1px solid var(--el-border-color-light);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.douyu-avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.douyu-avatar-fallback {
  color: var(--el-color-primary);
  font-size: 16px;
  font-weight: 600;
}

.douyu-account-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  line-height: 1.4;
}

.douyu-account-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.douyu-account-name {
  color: var(--el-text-color-primary);
  font-size: 14px;
  font-weight: 600;
}

.douyu-account-uid {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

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
  padding: 3px 8px;
  background: #f59e0b;
  color: #fff;
  font-weight: 600;
}

.douyu-badge-level {
  padding: 3px 8px;
  background: var(--el-bg-color);
  color: #d97706;
  font-weight: 700;
}

.douyu-badge-tip {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
</style>
