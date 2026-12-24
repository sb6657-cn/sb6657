<template>
    <div class="home">
        <h1 class="home-seo-heading">sb6657 玩机器烂梗收集站</h1>
        <AnnualHotList v-if="isMobile && showAnnualHotList" class="mobile-annual-hot-list" />
        <div class="boom">
            <img src="https://sb6657oss.wishao.fun/6657boom.webp" alt="6657boom" class="boom6657" />
        </div>
        <HotMemeTicker v-if="isMobile" />
        <div class="cards-container">
            <div class="card first-card">
                <HomeIntro />
            </div>
            <div class="card second-card">
                <DidYouKnow />
            </div>
        </div>
        <div class="card third-card">
            <RandomMeme />
        </div>
        <HomeNowStrip />
        <HomePlaza />
        <el-backtop :right="50" :bottom="50" />
        <HomeWordCloudPanel v-if="showInlinePanels" class="mobile-word-cloud" />
        <HomeCheckinStrip v-if="showInlinePanels" class="mobile-checkin" />
    </div>
</template>

<script setup lang="ts">
import AnnualHotList from '@/components/AnnualHotList.vue';
import DidYouKnow from '@/components/home/didYouKnow.vue';
import HomeIntro from '@/components/home/homeIntro.vue';
import HomeCheckinStrip from '@/components/home/home-checkin-strip.vue';
import HomeNowStrip from '@/components/home/home-now-strip.vue';
import HomePlaza from '@/components/home/home-plaza.vue';
import RandomMeme from '@/components/home/random-meme.vue';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useMediaQuery } from '@/composables/useMediaQuery';
import { useIsMobile } from '@/composables/useIsMobile';
import HotMemeTicker from '@/components/hot-meme/hot-meme-ticker.vue';
import HomeWordCloudPanel from '@/views/MainLayout/components/right-sidebar/HomeWordCloudPanel.vue';

const isMobile = useIsMobile();
const showInlinePanels = useMediaQuery('(max-width: 1200px)');
const manualAnnualOpen = ref(false);

const showAnnualHotList = computed(() => {
    if (manualAnnualOpen.value) {
        return true;
    }
    const today = new Date();
    const month = today.getMonth() + 1;
    return (month === 12 && today.getDate() >= 1) || (month === 1 && today.getDate() <= 15);
});

const openAnnualTop20 = () => {
    manualAnnualOpen.value = true;
};

onMounted(() => {
    window.addEventListener('open-annual-top20', openAnnualTop20);
});

onBeforeUnmount(() => {
    window.removeEventListener('open-annual-top20', openAnnualTop20);
});
</script>

<style scoped lang="scss">
.home {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;

    .boom {
        height: 150px;

        .boom6657 {
            height: 100%;
            border-radius: 10px;
        }
    }

    .cards-container {
        width: 100%;
        display: flex;
        gap: 8px;
        margin-top: 10px;
        align-items: stretch;
    }

    .card {
        width: 100%;
        line-height: 25px;

        &.first-card,
        &.second-card {
            flex: 1;
            margin-top: 0;
        }

        &.third-card {
            margin-top: 8px;
            padding: 12px;
        }
    }
}

.home-seo-heading {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
}

.mobile-annual-hot-list {
    display: none;
}

@media (width > 1200px) {
    .mobile-word-cloud,
    .mobile-checkin {
        display: none;
    }
}

@media (max-width: 1200px) {
    .home .cards-container {
        flex-direction: column;
    }
    .mobile-word-cloud,
    .mobile-checkin {
        margin-top: 10px;
        width: 100%;
    }
}

@media (max-width: 768px) {
    .home {
        width: 100%;

        .boom {
            height: auto;
            padding: 6px 0 4px;

            .boom6657 {
                display: block;
                height: 125px;
            }
        }

        .mobile-annual-hot-list {
            display: block;
            width: 100%;
            margin-bottom: 2px;
        }

        .cards-container {
            flex-direction: column;
            margin-top: 2px;
        }

        .mobile-word-cloud,
        .mobile-checkin {
            margin-top: 10px;
            width: 100%;
        }
    }
}
</style>
