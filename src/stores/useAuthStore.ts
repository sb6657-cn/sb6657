import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { douyuBindingApi, type DouyuAccount } from '@/apis/douyuBinding'

export const useAuthStore = defineStore('auth', () => {
    const loginVisible = ref(false)
    const userId = ref<number>(0)
    // 登录成功计数器：每次登录成功自增，供任意组件 watch 后刷新自身登录态
    const loginSuccessTick = ref(0)
    const douyuAccount = ref<DouyuAccount | null>(null)
    const douyuLoaded = ref(false)
    const isDouyuBound = computed(() => Boolean(douyuAccount.value?.uid))
    let pendingDouyuFetch: Promise<DouyuAccount | null> | null = null

    function showLogin() {
        loginVisible.value = true
    }

    function hideLogin() {
        loginVisible.value = false
    }

    function setUserId(id: number) {
        userId.value = id
    }

    /** 登录成功后调用：关闭登录弹窗并广播成功信号 */
    function notifyLoginSuccess() {
        loginVisible.value = false
        loginSuccessTick.value++
    }

    function setDouyuAccount(account: DouyuAccount | null) {
        const parsedBadgeLevel = account?.badgeLevel != null ? Number(account.badgeLevel) : undefined
        douyuAccount.value = account?.uid
            ? {
                  uid: account.uid,
                  nickname: account.nickname,
                  avatarUrl: account.avatarUrl,
                  badgeLevel: parsedBadgeLevel && parsedBadgeLevel > 0 ? parsedBadgeLevel : undefined,
              }
            : null
        douyuLoaded.value = true
    }

    function clearDouyuAccount() {
        douyuAccount.value = null
        douyuLoaded.value = false
        pendingDouyuFetch = null
    }

    async function fetchDouyuAccount(force = false): Promise<DouyuAccount | null> {
        if (!force && douyuLoaded.value) {
            return douyuAccount.value
        }
        if (pendingDouyuFetch) {
            return pendingDouyuFetch
        }
        pendingDouyuFetch = douyuBindingApi
            .getAccount()
            .then((res) => {
                if (res.code === 200) {
                    setDouyuAccount(res.data || null)
                } else {
                    douyuLoaded.value = true
                }
                return douyuAccount.value
            })
            .catch(() => {
                douyuLoaded.value = true
                return douyuAccount.value
            })
            .finally(() => {
                pendingDouyuFetch = null
            })
        return pendingDouyuFetch
    }

    return {
        loginVisible,
        userId,
        loginSuccessTick,
        douyuAccount,
        douyuLoaded,
        isDouyuBound,
        showLogin,
        hideLogin,
        setUserId,
        notifyLoginSuccess,
        setDouyuAccount,
        clearDouyuAccount,
        fetchDouyuAccount
    }
})