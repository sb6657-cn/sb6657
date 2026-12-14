<template>
    <div class="site-online-count" role="status" aria-live="polite">
        <span class="site-online-count__dot" :class="{ 'is-offline': !connected }"></span>
        <span>当前在线人数: {{ onlineCount }}</span>
    </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { WS_SERVER_ADDRESS } from '@/constants/backend';

const props = withDefaults(defineProps<{ wsPath?: string }>(), { wsPath: '/machine/ws' });
const clientId = Math.random().toString(36).slice(2);
const onlineCount = ref(0);
const connected = ref(false);
let websocket: WebSocket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let stopped = false;

const scheduleReconnect = () => {
    if (!stopped && reconnectTimer === null) {
        reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            connect();
        }, 5000);
    }
};

const connect = () => {
    if (stopped || typeof WebSocket === 'undefined') {
        return;
    }
    if (websocket && (websocket.readyState === WebSocket.CONNECTING || websocket.readyState === WebSocket.OPEN)) {
        return;
    }

    try {
        websocket = new WebSocket(WS_SERVER_ADDRESS + props.wsPath + '/' + clientId);
        websocket.onopen = () => {
            connected.value = true;
        };
        websocket.onmessage = event => {
            try {
                const data = JSON.parse(event.data);
                if (data.type === 'onlineCount' && data.count !== undefined) {
                    onlineCount.value = Number(data.count);
                }
            } catch {
                connected.value = false;
            }
        };
        websocket.onerror = () => {
            connected.value = false;
        };
        websocket.onclose = () => {
            connected.value = false;
            websocket = null;
            scheduleReconnect();
        };
    } catch {
        connected.value = false;
        websocket = null;
        scheduleReconnect();
    }
};

onMounted(connect);

onBeforeUnmount(() => {
    stopped = true;
    if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }
    websocket?.close();
    websocket = null;
});
</script>

<style scoped lang="scss">
.site-online-count {
    position: fixed;
    left: 8px;
    bottom: calc(1.5rem + env(safe-area-inset-bottom));
    z-index: 1004;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 7px;
    border-radius: 999px;
    color: var(--body-color);
    background: color-mix(in srgb, var(--card-bg) 86%, transparent);
    font-size: 0.7rem;
    line-height: 1.35;
    white-space: nowrap;
    pointer-events: none;
}

.site-online-count__dot {
    width: 6px;
    height: 6px;
    flex: 0 0 6px;
    border-radius: 50%;
    background: #27ae60;
}

.site-online-count__dot.is-offline {
    background: #909399;
}
</style>