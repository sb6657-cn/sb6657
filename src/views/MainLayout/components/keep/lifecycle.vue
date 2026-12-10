<template>
    <div class="lifecycle">
        <!-- 页面标题与生命周期介绍 -->
        <div class="page-header-wrap">
            <h2 class="page-title">梗生命周期看板与演变世系</h2>
            <p class="page-sub">
                每个烂梗都会经历 <b>新生儿 → 爆发期 → 烂大街 → 已入土</b> 四个生命阶段。
                系统综合 <b>梗龄 (ageDays)</b>、<b>复读热度 (cnt)</b> 与 <b>社区认同 (likes)</b> 动态判定生命阶段；
                点击任意烂梗即可唤起 <b>DNA 关联拓扑</b> 与 <b>演变世系 (Evolution Flow)</b>，洞悉其从哪些母体脱胎而来，又开枝散叶出哪些衍生变体。
            </p>
        </div>

        <!-- 演变流程与 DNA 实时溯源控制台 (Hero Console) -->
        <div class="evolution-console-card">
            <div class="console-glow-bg"></div>
            <div class="console-body">
                <div class="console-main-input">
                    <div class="input-icon"><el-icon><Search /></el-icon></div>
                    <el-input
                        v-model="quickSearchKey"
                        placeholder="输入烂梗关键词、ID 或粘贴任意弹幕文本，立即追踪演变世系..."
                        size="large"
                        clearable
                        class="console-input"
                        @keyup.enter="handleConsoleSearch"
                    >
                        <template #append>
                            <el-button type="primary" :loading="quickSearching" @click="handleConsoleSearch">
                                演变溯源
                            </el-button>
                        </template>
                    </el-input>
                </div>
                <div class="console-actions">
                    <el-button class="action-btn glow-teal" size="small" @click="traceLatestMeme" :loading="loadingLatest">
                        一键追踪最新梗
                    </el-button>
                    <el-button class="action-btn glow-orange" size="small" @click="traceHotBoomMeme">
                        追踪爆发期热梗
                    </el-button>
                    <el-button class="action-btn glow-purple" size="small" @click="traceRandomMeme">
                        随机穿梭探索
                    </el-button>
                    <el-button class="action-btn glow-blue" size="small" @click="dnaSearchVisible = true">
                        DNA 深度检索
                    </el-button>
                </div>
            </div>
        </div>

        <!-- DNA Search Dialog -->
        <el-dialog v-model="dnaSearchVisible" title="搜索烂梗查看演变与 DNA 关联" width="560px" :close-on-click-modal="true" class="cyber-dialog">
            <div class="search-dialog-inner">
                <div class="quick-pick-bar">
                    <span class="quick-label">快捷操作：</span>
                    <el-button link type="primary" size="small" @click="traceLatestMeme(); dnaSearchVisible = false">
                        [最新入库梗一键溯源]
                    </el-button>
                    <el-button link type="warning" size="small" @click="traceHotBoomMeme(); dnaSearchVisible = false">
                        [当前爆发热梗]
                    </el-button>
                </div>
                <el-input
                    v-model="dnaSearchKey"
                    placeholder="输入烂梗关键词搜索 (如: 玩机器、这波属于是、急了)..."
                    clearable
                    size="large"
                    @keyup.enter="dnaDoSearch"
                    @clear="dnaSearchResults = []"
                >
                    <template #append>
                        <el-button @click="dnaDoSearch" :loading="dnaSearching">搜索</el-button>
                    </template>
                </el-input>
                <div v-if="dnaSearching" class="dna-search-loading">
                    <div class="mini-spinner"></div>
                    <span>基因库比对搜索中…</span>
                </div>
                <ul v-else-if="dnaSearchResults.length" class="dna-search-list">
                    <li v-for="r in dnaSearchResults" :key="r.id" class="dna-search-item" @click="openDna(r.id); dnaSearchVisible = false">
                        <div class="dna-item-left">
                            <span class="dna-search-id">#{{ r.id }}</span>
                            <span class="dna-search-text" :title="r.barrage">{{ r.barrage }}</span>
                        </div>
                        <div class="dna-item-right">
                            <span class="dna-search-cnt">复{{ r.cnt }}</span>
                            <el-button link size="small" type="primary">穿梭追踪 →</el-button>
                        </div>
                    </li>
                </ul>
                <div v-else-if="dnaSearchKey && !dnaSearching" class="dna-search-empty">
                    <div class="empty-icon-text">[无匹配]</div>
                    <p>未在历史库中匹配到相关词条，可尝试换个关键词或直接在控制台粘贴文本即时测序分析。</p>
                </div>
            </div>
        </el-dialog>

        <!-- Loading State -->
        <div v-if="dashLoading" class="loading">
            <div class="spinner"></div>
            <p>正在同步生命周期全域数据...</p>
        </div>
        <template v-else>
            <!-- Stage Timeline (强化四阶段展示与判定依据) -->
            <div class="stage-timeline-container">
                <div class="timeline-header-tip">
                    <span class="tip-badge">判定体系</span>
                    <span class="tip-text">{{ isMobile ? '点击下方阶段 Tab 可切换阶段，点按或悬停节点查看判定依据：' : '鼠标悬停阶段节点可查看算法判定依据，点击可锚点直达对应阶段：' }}</span>
                </div>
                <div class="stage-timeline">
                    <div
                        v-for="(s, i) in timeline"
                        :key="s.key"
                        class="timeline-node"
                        :class="'node-' + s.key"
                        :style="{ animationDelay: i * 0.12 + 's' }"
                        @click="scrollToStage(s.key)"
                    >
                        <el-popover placement="bottom" :width="320" trigger="hover">
                            <template #reference>
                                <div class="node-interactive-wrap">
                                    <div class="node-icon"><span class="stage-code-pill">{{ s.code }}</span></div>
                                    <div class="node-label">{{ s.name }}</div>
                                    <div class="node-badge-hint">{{ STAGE_CRITERIA[s.key]?.badge }}</div>
                                    <div class="node-count" :class="{ zero: stageCount(s.key) === 0 }">
                                        {{ stageCount(s.key) }} <span class="count-unit">条</span>
                                    </div>
                                </div>
                            </template>
                            <template #default>
                                <div class="criteria-popover">
                                    <div class="crit-title" :style="{ color: STAGE_CRITERIA[s.key]?.color }">
                                        {{ s.name }} · 阶段判定依据
                                    </div>
                                    <div class="crit-desc">{{ STAGE_CRITERIA[s.key]?.desc }}</div>
                                    <el-divider style="margin: 8px 0" />
                                    <div class="crit-rule-item">
                                        <span class="crit-label">算法规则：</span>
                                        <span class="crit-val">{{ STAGE_CRITERIA[s.key]?.rule }}</span>
                                    </div>
                                    <div class="crit-action">
                                        <el-button size="small" type="primary" link @click="scrollToStage(s.key)">
                                            定位至该阶段列表 ↓
                                        </el-button>
                                    </div>
                                </div>
                            </template>
                        </el-popover>
                    </div>
                </div>
            </div>

            <!-- 移动端阶段 Tab：一次只展示一个阶段 -->
            <div class="stage-tabs">
                <button
                    v-for="stage in timeline"
                    :key="stage.key"
                    type="button"
                    class="stage-tab"
                    :class="{ active: activeStage === stage.key }"
                    :style="stageStyle(stage.key)"
                    @click="activeStage = stage.key"
                >
                    <span class="tab-code">{{ stage.code }}</span>
                    <span class="tab-name">{{ stage.name }}</span>
                    <span class="tab-count">{{ stageCount(stage.key) }}</span>
                </button>
            </div>

            <!-- Stage Panels (infinite scroll per panel) -->
            <div class="stage-grid" @mouseover="handleHoverTipEnter" @mouseleave="scheduleHideHoverTip">
                <section
                    v-for="stage in timeline"
                    v-show="!isMobile || activeStage === stage.key"
                    :key="stage.key"
                    :id="'panel-anchor-' + stage.key"
                    class="stage-panel"
                    :class="'panel-' + stage.key.toLowerCase()"
                    :style="stageStyle(stage.key)"
                >
                    <div class="panel-header">
                        <div class="panel-title-left">
                            <span class="hdr-code-badge">{{ stage.code }}</span>
                            <span class="hdr-name">{{ stage.name }}</span>
                            <el-tooltip v-if="!isMobile" :content="STAGE_CRITERIA[stage.key]?.rule" placement="top" :show-after="300" :popper-style="{ maxWidth: '320px', lineHeight: '1.5' }">
                                <span class="hdr-criterion-tag">{{ STAGE_CRITERIA[stage.key]?.badge }}</span>
                            </el-tooltip>
                        </div>
                        <span class="hdr-count">{{ stageCount(stage.key) }} 条</span>
                    </div>

                    <div class="panel-scroll" :ref="(el) => setScrollRef(stage.key, el)" @scroll="handlePanelScroll(stage.key, $event)">
                        <ul class="meme-list">
                            <li v-for="m in panels[stage.key].items" :key="m.barrageId" class="meme-item" @click="openDna(m.barrageId)">
                                <div class="meme-content-wrap">
                                    <span class="meme-text" :data-tip="m.barrage">{{ m.barrage }}</span>
                                </div>
                                <div class="meme-meta">
                                    <span class="meta-main" :data-tip="'复读 ' + m.cnt + ' 次 · 梗龄 ' + getAgeText(m.submitTime)">
                                        <span class="meta-copy">复读 {{ fmtCount(m.cnt) }}</span>
                                        <span v-if="m.trend7d" class="meta-trend" :class="m.trend7d > 0 ? 'up' : 'down'">{{ m.trend7d > 0 ? '↑' + m.trend7d : '↓' + Math.abs(m.trend7d) }}</span>
                                    </span>
                                    <span class="meta-age">{{ getAgeText(m.submitTime) }}</span>
                                </div>
                                <span v-if="!isMobile" class="dna-chevron" aria-hidden="true" data-tip="点击查看母体/衍生演变世系与 DNA 图谱" @click.stop="openDna(m.barrageId)">›</span>
                                <span v-else class="dna-badge" @click.stop="openDna(m.barrageId)">演变</span>
                            </li>
                        </ul>
                        <div v-if="panels[stage.key].loading" class="panel-loading"><div class="mini-spinner"></div></div>
                        <div v-else-if="panels[stage.key].isLast && panels[stage.key].items.length" class="panel-end">已加载全部 {{ panels[stage.key].items.length }} 条</div>
                        <div v-else-if="!panels[stage.key].items.length" class="panel-empty">本阶段暂无数据</div>
                        <div :ref="(el) => setSentinelRef(stage.key, el)" class="sentinel"></div>
                    </div>
                </section>
            </div>

            <Teleport to="body">
                <div v-if="hoverTip.visible" ref="hoverTipRef" class="meme-fulltip" :style="{ left: hoverTip.left, top: hoverTip.top, '--tip-accent': hoverTip.accent }" @mouseenter="clearHoverTipTimers" @mouseleave="scheduleHideHoverTip">
                    {{ hoverTip.text }}
                </div>
            </Teleport>
        </template>

        <!-- DNA & Evolution Dialog: 核心演变流与拓扑穿梭弹窗 -->
        <el-dialog
            draggable
            v-model="dnaVisible"
            width="96%"
            top="4vh"
            :close-on-click-modal="true"
            @close="onDnaDialogClose"
            class="dna-evolution-dialog"
        >
            <template #header>
                <div class="dialog-header-custom">
                    <div class="dialog-title-group">
                        <span class="dialog-badge">[DNA]</span>
                        <span class="dialog-title">梗 DNA 与演变世系追踪</span>
                        <span class="dialog-center-id" v-if="dnaCenterId">#{{ dnaCenterId }}</span>
                    </div>

                    <!-- 穿梭历史轨迹导航 (Breadcrumbs) -->
                    <div class="shuttle-breadcrumbs" v-if="shuttleHistory.length > 0">
                        <span class="trail-label">穿梭轨迹：</span>
                        <div class="trail-chips">
                            <span
                                v-for="(hist, idx) in shuttleHistory"
                                :key="hist.id + '-' + idx"
                                class="trail-chip"
                                @click="shuttleJump(idx)"
                                :title="'点击回跳到 #' + hist.id"
                            >
                                #{{ hist.id }} {{ truncateFlowText(hist.text, 10) }}
                                <span class="trail-sep">→</span>
                            </span>
                            <span class="trail-chip active">#{{ dnaCenterId }} (当前)</span>
                        </div>
                        <el-button link size="small" type="primary" class="back-btn" @click="shuttleBack">
                            ↩ 返回上一站
                        </el-button>
                    </div>

                    <!-- 弹窗内快捷切换模式 Tab -->
                    <div class="dialog-view-tabs">
                        <el-radio-group v-model="activeViewTab" size="small">
                            <el-radio-button label="flow">演变世系流 (Flow)</el-radio-button>
                            <el-radio-button label="topology">DNA 拓扑网 (Graph)</el-radio-button>
                        </el-radio-group>
                    </div>
                </div>
            </template>

            <!-- Loading overlay -->
            <div v-if="dnaLoading || evolutionLoading" class="dna-loading">
                <div class="helix">
                    <span v-for="n in 6" :key="n" class="helix-dot" :style="{ animationDelay: n * 0.15 + 's' }"></span>
                </div>
                <div class="loading-text">
                    正在测序 DNA 基因并溯源演变链路...
                    <span class="loading-sub">解析模板、骨架槽位、谐音变体与衍生世代</span>
                </div>
            </div>

            <!-- View 1: 演变世系流 (Evolution Flow) -->
            <div v-show="!dnaLoading && !evolutionLoading && activeViewTab === 'flow'" class="evolution-flow-container">
                <!-- 演变状态与操作头部 -->
                <div class="flow-summary-bar">
                    <div class="summary-left">
                        <span class="status-indicator live"></span>
                        <span class="summary-stat">
                            <b>{{ currentAncestors.length }}</b> 个母体源头
                            <span class="split">|</span>
                            <b>{{ currentDescendants.length }}</b> 个衍生后代
                        </span>
                        <el-tag v-if="evolutionGraph?.truncated" type="warning" size="small" effect="dark" class="summary-tag">
                            结果较多已截断
                        </el-tag>
                        <el-tag v-if="isFreshMemeDetected" type="success" size="small" effect="dark" class="summary-tag">
                            [实时动态] 已启动即时动态推导
                        </el-tag>
                    </div>

                    <div class="summary-right">
                        <el-radio-group v-model="flowDisplayMode" size="small" class="mode-switch">
                            <el-radio-button label="cards">亲缘卡片链</el-radio-button>
                            <el-radio-button label="timeline">时间流向图</el-radio-button>
                        </el-radio-group>
                        <el-button link size="small" @click="refreshEvolution()">重新测序</el-button>
                    </div>
                </div>

                <!-- 模式 A: 亲缘卡片链 (母体 ← 当前中心 → 衍生) -->
                <div v-if="flowDisplayMode === 'cards'" class="evolution-columns-layout">
                    <!-- Column 1: ◀️ 母体来源（Ancestors / 启发源） -->
                    <div class="evo-column column-ancestors">
                        <div class="column-header">
                            <div class="col-title">
                                <span class="col-icon">&lt;</span>
                                <span>母体启发源 (Ancestors)</span>
                            </div>
                            <span class="col-badge">{{ currentAncestors.length }}</span>
                        </div>

                        <div class="column-cards-scroll">
                            <!-- 有母体卡片列表 -->
                            <div
                                v-for="item in currentAncestors"
                                :key="'anc-' + item.id"
                                class="evolution-card card-ancestor"
                                @click="shuttleTo(item.id, item.text)"
                            >
                                <div class="card-top-row">
                                    <span class="card-id">#{{ item.id }}</span>
                                    <div
                                        class="mutation-tag"
                                        :style="{ background: item.mutationInfo.color + '22', color: item.mutationInfo.color, borderColor: item.mutationInfo.color }"
                                        :title="item.mutationInfo.desc"
                                    >
                                        {{ item.mutationInfo.label }}
                                    </div>
                                    <span class="card-time" v-if="item.submitTime">{{ fmtDate(item.submitTime) }}</span>
                                </div>
                                <div class="card-text" :title="item.text">{{ item.text }}</div>
                                <div class="card-evidence-box">
                                    <span class="evi-score">匹配 {{ (item.edgeScore * 100).toFixed(0) }}%</span>
                                    <span class="evi-highlight" v-if="item.mutationInfo.highlight">{{ item.mutationInfo.highlight }}</span>
                                </div>
                                <div class="card-bottom-action">
                                    <span class="shuttle-prompt">点击以此母体为中心穿梭 →</span>
                                </div>
                            </div>

                            <!-- 优雅容错与原初感知：无上游母体时的展示 -->
                            <div v-if="currentAncestors.length === 0" class="graceful-empty-box root-box">
                                <div class="empty-badge">原初创世母体 (Root Origin)</div>
                                <div class="empty-desc">
                                    此梗在当前社区数据中具备<b>开创性</b>，作为该模板的原初源头存在，暂未检测到更早的启发母体。
                                </div>
                                <div class="empty-sub">
                                    它正作为始祖基因，向后续衍生版本辐射文化影响力。
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Column 2: 当前核心梗 (Center Focus) -->
                    <div class="evo-column column-center">
                        <div class="column-header center-header">
                            <div class="col-title">
                                <span class="col-icon">[核心]</span>
                                <span>当前追踪核心 (Pivot Center)</span>
                            </div>
                            <span class="col-badge center-badge">#{{ dnaCenterId }}</span>
                        </div>

                        <div class="center-focus-card">
                            <div class="focus-pulse-halo"></div>
                            <div class="focus-card-inner">
                                <div class="focus-head">
                                    <span class="focus-id-tag">#{{ centerNodeData?.id || dnaCenterId }}</span>
                                    <span class="focus-time" v-if="centerNodeData?.submitTime">{{ fmtDate(centerNodeData.submitTime) }}</span>
                                </div>
                                <div class="focus-text">
                                    {{ centerNodeData?.text || '加载中...' }}
                                </div>
                                <el-divider style="margin: 10px 0" />
                                <div class="dna-feature-list">
                                    <div class="feature-item" v-if="centerNodeData?.template">
                                        <span class="feat-label">结构模板</span>
                                        <span class="feat-val template-code">{{ formatTemplate(centerNodeData.template) }}</span>
                                    </div>
                                    <div class="feature-item" v-if="centerNodeData?.sentenceSkeleton">
                                        <span class="feat-label">语法骨架</span>
                                        <span class="feat-val">{{ formatSkeleton(centerNodeData.sentenceSkeleton) }}</span>
                                    </div>
                                    <div class="feature-item" v-if="centerNodeData?.fixedParts?.length">
                                        <span class="feat-label">固定片段</span>
                                        <span class="feat-val">{{ centerNodeData.fixedParts.join(' / ') }}</span>
                                    </div>
                                    <div class="feature-item" v-if="centerNodeData?.slots?.length">
                                        <span class="feat-label">可变槽位</span>
                                        <span class="feat-val slot-val">{{ formatSlots(centerNodeData.slots) }}</span>
                                    </div>
                                    <div class="feature-item" v-if="centerNodeData?.keywords?.length">
                                        <span class="feat-label">基因关键词</span>
                                        <span class="feat-val kw-val">{{ centerNodeData.keywords.join('、') }}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Column 3: ▶️ 衍生后代（Descendants / 变体扩展） -->
                    <div class="evo-column column-descendants">
                        <div class="column-header">
                            <div class="col-title">
                                <span class="col-icon">&gt;</span>
                                <span>衍生变体后代 (Descendants)</span>
                            </div>
                            <span class="col-badge">{{ currentDescendants.length }}</span>
                        </div>

                        <div class="column-cards-scroll">
                            <!-- 有衍生后代卡片列表 -->
                            <div
                                v-for="item in currentDescendants"
                                :key="'desc-' + item.id"
                                class="evolution-card card-descendant"
                                @click="shuttleTo(item.id, item.text)"
                            >
                                <div class="card-top-row">
                                    <span class="card-id">#{{ item.id }}</span>
                                    <div
                                        class="mutation-tag"
                                        :style="{ background: item.mutationInfo.color + '22', color: item.mutationInfo.color, borderColor: item.mutationInfo.color }"
                                        :title="item.mutationInfo.desc"
                                    >
                                        {{ item.mutationInfo.label }}
                                    </div>
                                    <span class="card-time" v-if="item.submitTime">{{ fmtDate(item.submitTime) }}</span>
                                </div>
                                <div class="card-text" :title="item.text">{{ item.text }}</div>
                                <div class="card-evidence-box">
                                    <span class="evi-score">亲缘 {{ (item.edgeScore * 100).toFixed(0) }}%</span>
                                    <span class="evi-highlight" v-if="item.mutationInfo.highlight">{{ item.mutationInfo.highlight }}</span>
                                </div>
                                <div class="card-bottom-action">
                                    <span class="shuttle-prompt">点击以此后代为中心穿梭 →</span>
                                </div>
                            </div>

                            <!-- 优雅容错与最新梗感知：无衍生时的展示 -->
                            <div v-if="currentDescendants.length === 0" class="graceful-empty-box frontier-box">
                                <div class="empty-badge">演化前沿分支 (Evolution Frontier)</div>
                                <div class="empty-desc">
                                    该梗目前处于进化链条的<b>最前沿</b>，正在社区中处于萌芽或爆发扩散期，尚未记录到二创衍生分支。
                                </div>
                                <div class="empty-sub">
                                    你可以根据其句式模板，在社区贴吧或造梗 Agent 创作该梗的首个衍生变体！
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 模式 B: 时间流向流程图 (Timeline Chart) -->
                <div v-show="flowDisplayMode === 'timeline'" class="evolution-chart-wrap">
                    <div id="evolution-echarts" class="evolution-echarts"></div>
                    <div class="evolution-chart-hint">
                        <span class="hint-axis">↑ 最早母体源头</span>
                        <span class="hint-axis">↓ 最新衍生变体</span>
                        <span class="hint-line">── 衍生关系</span>
                        <span class="hint-hint">提示：点击图内任意矩形节点，即可以此节点为中心重新穿梭追踪</span>
                    </div>
                </div>
            </div>

            <!-- View 2: DNA 拓扑网 (Topology Graph) -->
            <div v-show="!dnaLoading && !evolutionLoading && activeViewTab === 'topology'" class="dna-topology-container">
                <div v-if="dnaGraphData && dnaGraphData.edges.length" class="dna-graph-layout">
                    <div id="dna-echarts" class="dna-echarts-container"></div>
                    <div class="dna-sidebar">
                        <div v-if="selectedNode" class="dna-info-card">
                            <div class="info-header">
                                <span class="info-id">#{{ selectedNode.id }}</span>
                                <el-button link size="small" @click="selectedNode = null"><el-icon><Close /></el-icon></el-button>
                            </div>
                            <div class="info-text">{{ selectedNode.text }}</div>
                            <div class="info-meta" v-if="selectedNode.submitTime">{{ selectedNode.submitTime }}</div>
                            <el-divider style="margin:8px 0" />
                            <div class="info-row"><span class="info-label">关键词</span><span class="info-value">{{ (selectedNode.keywords || []).join('、') || '—' }}</span></div>
                            <div class="info-row"><span class="info-label">固定片段</span><span class="info-value">{{ (selectedNode.fixedParts || []).join(' / ') || '—' }}</span></div>
                            <div class="info-row"><span class="info-label">可变槽位</span><span class="info-value">{{ formatSlots((selectedNode as any).slots) }}</span></div>
                            <div class="info-row"><span class="info-label">结构模板</span><span class="info-value info-pattern">{{ formatTemplate(selectedNode.template) }}</span></div>
                            <div class="info-row"><span class="info-label">语义骨架</span><span class="info-value info-pattern">{{ formatSkeleton(selectedNode.sentenceSkeleton) }}</span></div>
                            <div class="info-action">
                                <el-button type="primary" size="small" @click="shuttleTo(selectedNode.id, selectedNode.text)">
                                    以此节点为中心穿梭
                                </el-button>
                            </div>
                        </div>
                        <div v-else class="dna-hint">
                            点击拓扑节点查看详情，双击节点直接穿梭追踪
                        </div>
                    </div>
                </div>

                <!-- 拓扑孤立时的优雅展示（绝不展示“暂无关联梗这个梗很孤独”） -->
                <div v-else class="dna-single-genomic-card">
                    <div class="single-card-inner">
                        <div class="dna-pulse-icon">[DNA]</div>
                        <h3 class="single-title">单体原初基因图谱 · 独立演化模式</h3>
                        <p class="single-desc">
                            该烂梗目前保持着独立的原初基因结构。我们已提取其实时模板与骨架特征；
                            由于其高原创度或刚入库发酵，当前拓扑网尚未形成稠密连接。你可以切换至 <b>演变世系流</b> 查看推导关系，或在全库中检索匹配。
                        </p>
                        <div class="single-features" v-if="centerNodeData">
                            <span class="tag-pill">模板：{{ formatTemplate(centerNodeData.template) }}</span>
                            <span class="tag-pill">骨架：{{ formatSkeleton(centerNodeData.sentenceSkeleton) }}</span>
                        </div>
                        <div class="single-actions">
                            <el-button type="primary" @click="activeViewTab = 'flow'">
                                前往演变世系流查看
                            </el-button>
                            <el-button @click="traceLatestMeme">
                                比对最新入库梗
                            </el-button>
                        </div>
                    </div>
                </div>

                <div v-if="dnaGraphData && dnaGraphData.edges.length" class="dna-legend">
                    <div class="legend-header">关系类型过滤</div>
                    <div class="legend-items">
                        <label v-for="t in legendTypes" :key="t.value" class="legend-checkbox">
                            <input type="checkbox" v-model="t.checked" @change="applyFilter" />
                            <span class="legend-dot" :style="{ background: t.color }"></span>
                            {{ t.label }}
                        </label>
                    </div>
                    <span class="legend-hint">提示：双击节点即可以此梗为中心重新穿梭追踪</span>
                </div>
            </div>
        </el-dialog>
    </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted, nextTick, watch } from 'vue';
import { useIsMobile } from '@/composables/useIsMobile';
import { useThemeStore } from '@/stores/themeStore';
import { API } from '@/constants/backend';
import { get, post } from '@/apis/httpInstance';
import * as echarts from 'echarts';
import { getMemeDnaGraphV6, getMemeDnaEvolutionV6, analyzeMemeDnaV6 } from '@/apis/memeDnaV6';
import type {
    MemeEvolutionGraphV6 as EvolutionResult,
    MemeGraphV6 as GraphResult,
    MemeNodeV6,
    MemeEdgeV6,
    MutationTagInfo
} from '@/types/memeDnaV6';
import { ElMessage } from 'element-plus';

interface StageStat { stage: string; cnt: number; }
interface MemeRow { barrageId: number; barrage: string; cnt: number; likes?: number; submitTime?: string; tags?: string; trend7d?: number; }
interface PageResult<T> { list: T[]; total: number; lastPage?: boolean; isLastPage?: boolean; }
interface PanelState { items: MemeRow[]; pageNum: number; isLast: boolean; loading: boolean; error: boolean; retryAt: number; }

const timeline = [
    { key: 'BIRTH', name: '新生儿', code: 'NEW' },
    { key: 'BOOM', name: '爆发期', code: 'HOT' },
    { key: 'STALE', name: '烂大街', code: 'PEAK' },
    { key: 'DEAD', name: '已入土', code: 'OLD' },
];
const STAGE_KEYS = timeline.map(t => t.key);

// 阶段判定准则与量化依据说明
const STAGE_CRITERIA: Record<string, { label: string; badge: string; rule: string; desc: string; color: string; bg: string }> = {
    BIRTH: {
        label: '新生儿',
        badge: '梗龄 ≤ 3天 · 原初发酵',
        rule: '梗龄通常在 3 天以内，点赞与复读次数处于初生萌芽阶段，属于最新热词或刚投稿的原初梗。',
        desc: '初生萌芽，正在小圈子内快速发酵扩散',
        color: '#36cfc9',
        bg: 'rgba(54, 207, 201, 0.12)',
    },
    BOOM: {
        label: '爆发期',
        badge: '热度飙升 · 全网裂变',
        rule: '梗龄通常在 3~15 天，或短期内复读量与点赞数呈现裂变式激增，全网弹幕高频刷屏。',
        desc: '破圈爆火，各大直播间与社区论坛疯狂二创复读',
        color: '#ff6b35',
        bg: 'rgba(255, 107, 53, 0.12)',
    },
    STALE: {
        label: '烂大街',
        badge: '复读过载 · 审美疲劳',
        rule: '梗龄在 15~60 天，累计复读量居高不下但增长斜率放缓，出现大量衍生与过度滥用，引发审美疲劳。',
        desc: '泛滥饱和，人人皆知但新意递减',
        color: '#e6a23c',
        bg: 'rgba(230, 162, 60, 0.12)',
    },
    DEAD: {
        label: '已入土',
        badge: '热度归零 · 历史归档',
        rule: '梗龄超过 60 天且近期活跃度趋近于零，成为历史留档或情怀老梗。',
        desc: '退潮沉淀，作为文化样本封存于社区经典梗博物馆',
        color: '#909399',
        bg: 'rgba(144, 147, 153, 0.12)',
    },
};

const dashLoading = ref(true);
const stageStats = ref<StageStat[]>([]);
const panels = reactive<Record<string, PanelState>>({});
for (const k of STAGE_KEYS) panels[k] = { items: [], pageNum: 0, isLast: false, loading: false, error: false, retryAt: 0 };

// 移动端阶段 Tab：一次只展示一个阶段，切回来不重新请求
const isMobile = useIsMobile();
const activeStage = ref(STAGE_KEYS[0]);

// 阶段色取自 STAGE_CRITERIA，面板色条、色底与 Tab 共用
function withAlpha(hex: string, alpha: number) {
    const raw = hex.replace('#', '');
    const full = raw.length === 3 ? raw.split('').map(c => c + c).join('') : raw;
    const num = parseInt(full, 16);
    return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

function stageStyle(key: string) {
    const color = STAGE_CRITERIA[key]?.color || '#909399';
    return { '--stage-color': color, '--stage-soft': withAlpha(color, 0.08) };
}

// 梗文字/元信息的悬浮全文提示：全局单实例，用事件委托避免每行挂 tooltip
const hoverTip = reactive({ visible: false, text: '', left: '0px', top: '0px', accent: '#409eff' });
const hoverTipRef = ref<HTMLElement | null>(null);
let hoverTipAnchor: HTMLElement | null = null;
let hoverTipShowTimer: number | null = null;
let hoverTipHideTimer: number | null = null;
let lastPointerType: string = 'mouse';

function clearHoverTipTimers() {
    if (hoverTipShowTimer !== null) {
        window.clearTimeout(hoverTipShowTimer);
        hoverTipShowTimer = null;
    }
    if (hoverTipHideTimer !== null) {
        window.clearTimeout(hoverTipHideTimer);
        hoverTipHideTimer = null;
    }
}

function hideHoverTip() {
    clearHoverTipTimers();
    hoverTip.visible = false;
    hoverTipAnchor = null;
}

function scheduleHideHoverTip() {
    if (hoverTipHideTimer !== null) window.clearTimeout(hoverTipHideTimer);
    hoverTipHideTimer = window.setTimeout(hideHoverTip, 120);
}

function handleHoverTipEnter(e: MouseEvent) {
    // 触屏长按会模拟 mouseover，直接忽略，避免浮层残留
    if (lastPointerType !== 'mouse' || !window.matchMedia('(hover: hover)').matches) return;
    const target = (e.target as HTMLElement | null)?.closest('[data-tip]') as HTMLElement | null;
    if (!target) {
        scheduleHideHoverTip();
        return;
    }
    clearHoverTipTimers();
    if (target === hoverTipAnchor && hoverTip.visible) return;
    // 只有被截断的梗文字才需要全文提示
    if (target.classList.contains('meme-text') && target.scrollHeight <= target.clientHeight + 1) {
        hideHoverTip();
        return;
    }
    const text = target.getAttribute('data-tip') || '';
    if (!text) {
        hideHoverTip();
        return;
    }
    hoverTipAnchor = target;
    hoverTip.visible = false;
    const point = { x: e.clientX, y: e.clientY };
    hoverTipShowTimer = window.setTimeout(() => {
        hoverTipShowTimer = null;
        if (!target.isConnected) return;
        hoverTip.text = text;
        hoverTip.visible = true;
        nextTick(() => positionHoverTip(target, point));
    }, 180);
}

function positionHoverTip(anchor: HTMLElement, point: { x: number; y: number }) {
    const tip = hoverTipRef.value;
    if (!tip) return;
    const gapX = 14;
    const gapY = 16;
    const margin = 12;
    const panel = anchor.closest('.stage-panel') as HTMLElement | null;
    hoverTip.accent = (panel && getComputedStyle(panel).getPropertyValue('--stage-color').trim()) || '#409eff';
    // 默认在指针右侧；右边放不下就翻到指针左侧
    let left = point.x + gapX;
    if (left + tip.offsetWidth > window.innerWidth - margin) left = point.x - tip.offsetWidth - gapX;
    if (left < margin) left = margin;
    let top = point.y + gapY;
    if (top + tip.offsetHeight > window.innerHeight - margin) {
        top = Math.max(margin, point.y - tip.offsetHeight - gapY);
    }
    hoverTip.left = `${left}px`;
    hoverTip.top = `${top}px`;
}

function handleViewportScroll(e: Event) {
    const tip = hoverTipRef.value;
    if (tip && e.target instanceof Node && tip.contains(e.target)) return;
    hideHoverTip();
}

function handleGlobalPointerDown(e: PointerEvent) {
    lastPointerType = e.pointerType || 'mouse';
    const tip = hoverTipRef.value;
    if (tip && e.target instanceof Node && tip.contains(e.target)) return;
    hideHoverTip();
}

onMounted(() => {
    window.addEventListener('scroll', handleViewportScroll, true);
    window.addEventListener('resize', hideHoverTip);
    window.addEventListener('pointerdown', handleGlobalPointerDown, true);
    window.addEventListener('online', retryFailedStages);
});

onUnmounted(() => {
    window.removeEventListener('scroll', handleViewportScroll, true);
    window.removeEventListener('resize', hideHoverTip);
    window.removeEventListener('pointerdown', handleGlobalPointerDown, true);
    window.removeEventListener('online', retryFailedStages);
});

// 控制台快捷搜索与操作
const quickSearchKey = ref('');
const quickSearching = ref(false);
const loadingLatest = ref(false);

// 图表的全局字体栈
const CHART_FONT = '"Microsoft YaHei", "微软雅黑", "PingFang SC", "Hiragino Sans GB", sans-serif';
const theme = useThemeStore();
function chartLabelColor() {
    return theme.isDark ? '#e6edf3' : '#222';
}

// 弹窗视图状态
const dnaVisible = ref(false);
const dnaLoading = ref(false);
const dnaGraphData = ref<GraphResult | null>(null);
const dnaCenterId = ref(0);
const selectedNode = ref<MemeNodeV6 | null>(null);
let dnaChart: echarts.ECharts | null = null;

// 演变世系流状态
const activeViewTab = ref<'flow' | 'topology'>('flow');
const flowDisplayMode = ref<'cards' | 'timeline'>('cards');
const evolutionCenterId = ref<number | null>(null);
const evolutionGraph = ref<EvolutionResult | null>(null);
const evolutionLoading = ref(false);
const evolutionError = ref<string>('');
let evolutionChart: echarts.ECharts | null = null;

// 穿梭轨迹栈
interface ShuttleHistoryItem {
    id: number;
    text: string;
}
const shuttleHistory = ref<ShuttleHistoryItem[]>([]);

// 关系颜色映射
const DNA_COLORS: Record<string, string> = {
    DERIVED_FROM: '#fa541c',
    PARENT_OF: '#13c2c2',
    SAME_TEMPLATE: '#2f54eb',
    VARIANT_OF: '#faad14',
    HIGHLY_SIMILAR: '#52c41a',
    INFERRED_ORIGIN: '#10b981',
    PHONETIC_PUN: '#8b5cf6',
    EXTENDED_DERIVATION: '#06b6d4',
};

const legendTypes = reactive([
    { value: 'DERIVED_FROM', label: '衍生自 / 扩展', color: '#fa541c', checked: true },
    { value: 'PARENT_OF', label: '父梗母体', color: '#13c2c2', checked: true },
    { value: 'SAME_TEMPLATE', label: '同模板继承', color: '#2f54eb', checked: true },
    { value: 'VARIANT_OF', label: '词汇替换变体', color: '#faad14', checked: true },
    { value: 'HIGHLY_SIMILAR', label: '高度相似', color: '#52c41a', checked: true },
    { value: 'INFERRED_ORIGIN', label: '推导溯源', color: '#10b981', checked: true },
    { value: 'PHONETIC_PUN', label: '谐音变体', color: '#8b5cf6', checked: true },
    { value: 'EXTENDED_DERIVATION', label: '扩展衍生', color: '#06b6d4', checked: true },
]);

let dnaRequestSeq = 0;
let dnaChartRaf = 0;
let evolutionChartRaf = 0;
let dnaResizeObserver: ResizeObserver | null = null;
let evolutionResizeObserver: ResizeObserver | null = null;

// DNA 搜索弹窗状态
const dnaSearchVisible = ref(false);
const dnaSearchKey = ref('');
const dnaSearching = ref(false);
const dnaSearchResults = ref<{ id: number; barrage: string; cnt: number }[]>([]);

// 智能变异标签分析计算函数
function getMutationInfo(edge?: MemeEdgeV6, sourceText = '', targetText = ''): MutationTagInfo {
    const rel = edge?.relationType || '';
    const breakdown = edge?.breakdown;
    const score = edge?.score || 0;
    const replacements = breakdown?.slotReplacements || [];
    const shared = breakdown?.sharedAnchors || [];

    if (rel === 'SAME_TEMPLATE') {
        return {
            label: '模板继承',
            icon: '',
            color: '#2f54eb',
            desc: '继承原梗经典骨架，语法节奏严密契合',
            highlight: shared.length ? `共享锚点: ${shared.slice(0, 3).join('、')}` : '相同句式模板',
        };
    }
    if (rel === 'VARIANT_OF' || (replacements.length > 0 && score >= 0.7)) {
        return {
            label: '词汇替换',
            icon: '',
            color: '#fa8c16',
            desc: '在核心槽位置换当下热词，实现填槽变异',
            highlight: replacements.length ? `置换: ${replacements.slice(0, 2).join(' / ')}` : '核心槽位词置换',
        };
    }
    if (rel === 'PHONETIC_PUN' || (breakdown?.phoneticScore && breakdown.phoneticScore > 0.6)) {
        return {
            label: '谐音变体',
            icon: '',
            color: '#8b5cf6',
            desc: '读音相近或方言拼音同频变异',
            highlight: '声韵谐音对齐变体',
        };
    }
    if (rel === 'DERIVED_FROM' || rel === 'PARENT_OF' || rel === 'EXTENDED_DERIVATION') {
        return {
            label: '衍生扩展',
            icon: '',
            color: '#13c2c2',
            desc: '在母体基础上进行前缀/后缀扩充演进',
            highlight: `亲缘度 ${(score * 100).toFixed(0)}%`,
        };
    }
    if (rel === 'INFERRED_ORIGIN' || score < 0.72) {
        return {
            label: '推导溯源',
            icon: '',
            color: '#10b981',
            desc: '基于生物序列局部对齐与语义图谱动态推导',
            highlight: `推导置信度 ${(score * 100).toFixed(0)}%`,
        };
    }
    return {
        label: '相似演化',
        icon: '',
        color: '#409eff',
        desc: '核心意象或句式高度吻合的共振表达',
        highlight: `相似匹配 ${(score * 100).toFixed(0)}%`,
    };
}

// 计算中心节点
const centerNodeData = computed<MemeNodeV6 | null>(() => {
    if (evolutionGraph.value?.center) return evolutionGraph.value.center;
    if (dnaGraphData.value?.center) return dnaGraphData.value.center;
    return null;
});

// 计算母体列表（带智能变异标签）
const currentAncestors = computed(() => {
    if (!evolutionGraph.value) return [];
    const list = evolutionGraph.value.ancestors || [];
    const edges = evolutionGraph.value.edges || [];
    const cId = evolutionCenterId.value || dnaCenterId.value;

    return list.map(item => {
        const edge = edges.find(e => (e.sourceId === item.id && e.targetId === cId) || (e.targetId === item.id && e.sourceId === cId));
        const mutationInfo = getMutationInfo(edge, item.text, centerNodeData.value?.text || '');
        return {
            ...item,
            edgeScore: edge?.score || 0.85,
            edgeBreakdown: edge?.breakdown,
            mutationInfo,
        };
    });
});

// 计算衍生列表（带智能变异标签）
const currentDescendants = computed(() => {
    if (!evolutionGraph.value) return [];
    const list = evolutionGraph.value.descendants || [];
    const edges = evolutionGraph.value.edges || [];
    const cId = evolutionCenterId.value || dnaCenterId.value;

    return list.map(item => {
        const edge = edges.find(e => (e.sourceId === cId && e.targetId === item.id) || (e.targetId === cId && e.sourceId === item.id));
        const mutationInfo = getMutationInfo(edge, centerNodeData.value?.text || '', item.text);
        return {
            ...item,
            edgeScore: edge?.score || 0.85,
            edgeBreakdown: edge?.breakdown,
            mutationInfo,
        };
    });
});

// 是否检测到最新梗或冷启动梗
const isFreshMemeDetected = computed(() => {
    if (!centerNodeData.value) return false;
    const days = getAgeDays(centerNodeData.value.submitTime);
    return days <= 3 || currentAncestors.value.length === 0 || currentDescendants.value.length === 0;
});

// 梗龄与日期格式化函数
function getAgeDays(dateStr?: string): number {
    if (!dateStr) return 0;
    const norm = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T');
    const time = Date.parse(norm);
    if (isNaN(time)) return 0;
    const diffMs = Date.now() - time;
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

function fmtCount(n: number): string {
    if (!Number.isFinite(n)) return '0';
    if (n < 10000) return String(n);
    const v = n / 10000;
    return `${v >= 100 ? Math.round(v) : v.toFixed(1).replace(/\.0$/, '')}万`;
}

function getAgeText(dateStr?: string): string {
    if (!dateStr) return '未知';
    const days = getAgeDays(dateStr);
    if (days === 0) return '今天';
    if (days < 30) return `${days}天前`;
    if (days < 365) return `${Math.floor(days / 30)}个月前`;
    return `${Math.floor(days / 365)}年前`;
}

function fmtDate(d: string): string {
    if (!d) return '';
    const dt = new Date(d.includes('T') ? d : d.replace(' ', 'T'));
    if (isNaN(dt.getTime())) return d;
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function formatSlots(slots: any[] | null | undefined): string {
    if (!slots || slots.length === 0) return '—';
    return slots.map(s => {
        if (typeof s === 'string') return s;
        if (s && typeof s === 'object') return s.value || s.type || '?';
        return String(s);
    }).join('、');
}

function formatTemplate(tpl: string | null | undefined): string {
    if (!tpl) return '—';
    return tpl.replace(/\{(\w+)\}/g, (_, label: string) => `[${SLOT_CN[label] || label}]`);
}

function formatSkeleton(skel: string | null | undefined): string {
    if (!skel) return '—';
    return skel.split('-').map(s => SLOT_CN[s] || s).join(' → ');
}

const SLOT_CN: Record<string, string> = {
    PREDICATE: '谓语', ENTITY: '实体', QUANTITY: '数量', LOCATION: '地点',
    TIME: '时间', MODIFIER: '修饰', CONTENT: '任意', FIXED: '固定',
    PARTICLE: '助词', PREDICATE_PARTICLE: '谓助',
};

// 滚动定位到阶段
function scrollToStage(stageKey: string) {
    activeStage.value = stageKey;
    nextTick(() => {
        const el = document.getElementById('panel-anchor-' + stageKey);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
}

// 快速检索与控制台功能
async function handleConsoleSearch() {
    const q = quickSearchKey.value.trim();
    if (!q) {
        ElMessage.info('请输入要溯源的烂梗关键词、ID 或文本');
        return;
    }
    // 如果是数字 ID，直接打开
    if (/^\d+$/.test(q)) {
        openDna(parseInt(q, 10));
        return;
    }
    quickSearching.value = true;
    try {
        const res = await post<any, any>({ url: API.SEARCH_MEME, data: { barrage: q, sort: 0, pageNum: 1, pageSize: 1 } });
        quickSearching.value = false;
        if (!res._failure && res.flatData?.list?.length) {
            const first = res.flatData.list[0];
            openDna(first.id);
        } else {
            // 如果历史库没搜到，打开弹窗并进行即时测序分析
            dnaSearchKey.value = q;
            dnaSearchVisible.value = true;
            dnaDoSearch();
        }
    } catch {
        quickSearching.value = false;
    }
}

// 一键追踪最新入库梗
async function traceLatestMeme() {
    loadingLatest.value = true;
    try {
        // 先检查 BIRTH 面板是否有现成项目
        if (panels['BIRTH'].items.length > 0) {
            const latest = panels['BIRTH'].items[0];
            openDna(latest.barrageId);
            loadingLatest.value = false;
            ElMessage.success(`已锁定最新入库梗 #${latest.barrageId}：${truncateFlowText(latest.barrage, 14)}`);
            return;
        }
        // 若没有则请求接口
        const res = await get<PageResult<MemeRow>>(`${API.LIFECYCLE_STAGE}/BIRTH?pageNum=1&pageSize=1`);
        loadingLatest.value = false;
        if (!res._failure && res.flatData?.list?.length) {
            const latest = res.flatData.list[0];
            openDna(latest.barrageId);
            ElMessage.success(`已锁定最新入库梗 #${latest.barrageId}：${truncateFlowText(latest.barrage, 14)}`);
        } else {
            ElMessage.warning('未能获取到最新梗，尝试随机探索');
            traceRandomMeme();
        }
    } catch {
        loadingLatest.value = false;
    }
}

// 追踪爆发热梗
function traceHotBoomMeme() {
    if (panels['BOOM'].items.length > 0) {
        const boom = panels['BOOM'].items[0];
        openDna(boom.barrageId);
        ElMessage.success(`已锁定爆发热梗 #${boom.barrageId}：${truncateFlowText(boom.barrage, 14)}`);
    } else {
        traceRandomMeme();
    }
}

// 随机穿梭探索
function traceRandomMeme() {
    const allLoaded: MemeRow[] = [];
    for (const key of STAGE_KEYS) {
        allLoaded.push(...panels[key].items);
    }
    if (allLoaded.length > 0) {
        const picked = allLoaded[Math.floor(Math.random() * allLoaded.length)];
        openDna(picked.barrageId);
        ElMessage.success(`随机穿梭至 #${picked.barrageId}：${truncateFlowText(picked.barrage, 14)}`);
    } else {
        openDna(1);
    }
}

async function dnaDoSearch() {
    const q = dnaSearchKey.value.trim();
    if (!q) return;
    dnaSearching.value = true;
    dnaSearchResults.value = [];
    try {
        const res = await post<any, any>({ url: API.SEARCH_MEME, data: { barrage: q, sort: 0, pageNum: 1, pageSize: 20 } });
        dnaSearching.value = false;
        if (!res._failure && res.flatData) {
            dnaSearchResults.value = (res.flatData.list || []).map((item: any) => ({
                id: item.id,
                barrage: item.barrage || item.content,
                cnt: item.cnt || 0,
            }));
        }
    } catch {
        dnaSearching.value = false;
    }
}

const scrollRefs = new Map<string, HTMLElement>();
const sentinelRefs = new Map<string, HTMLElement>();
const observers: IntersectionObserver[] = [];

function setScrollRef(key: string, el: any) { if (el) scrollRefs.set(key, el as HTMLElement); }
function setSentinelRef(key: string, el: any) { if (el) sentinelRefs.set(key, el as HTMLElement); }
function stageCount(key: string) { return stageStats.value.find(s => s.stage === key)?.cnt || 0; }

async function loadDashboard() {
    dashLoading.value = true;
    const res = await get<{ stages: StageStat[] }>(API.LIFECYCLE_DASHBOARD);
    dashLoading.value = false;
    if (!res._failure && res.flatData) stageStats.value = res.flatData.stages || [];
}

// 加载失败只提示一次，用户继续触底仍可重试
let stageErrorTipShown = false;

async function loadStage(key: string) {
    const p = panels[key];
    if (p.loading || p.isLast) return;
    p.loading = true;
    try {
        const res = await get<PageResult<MemeRow>>(`${API.LIFECYCLE_STAGE}/${key}?pageNum=${p.pageNum + 1}&pageSize=20`);
        if (res._failure || !res.flatData) throw new Error('stage request failed');
        const seen = new Set(p.items.map(i => i.barrageId));
        const fresh: MemeRow[] = [];
        for (const row of res.flatData.list || []) {
            if (seen.has(row.barrageId)) continue;
            seen.add(row.barrageId);
            fresh.push(row);
        }
        p.items.push(...fresh);
        p.pageNum++;
        p.error = false;
        p.isLast = !!((res.flatData.lastPage ?? res.flatData.isLastPage) || fresh.length === 0);
    } catch {
        p.error = true;
        if (!stageErrorTipShown) {
            stageErrorTipShown = true;
            ElMessage.error('阶段数据加载失败，请检查网络后重新下滑重试');
        }
    } finally {
        p.loading = false;
    }
}

// 失败后继续下滑或网络恢复时重试
function handlePanelScroll(key: string, e: Event) {
    const p = panels[key];
    if (!p.error || p.loading || p.isLast) return;
    const el = e.currentTarget as HTMLElement | null;
    if (!el || el.scrollTop + el.clientHeight < el.scrollHeight - 80) return;
    const now = Date.now();
    if (now - p.retryAt < 1000) return;
    p.retryAt = now;
    void loadStage(key);
}

function retryFailedStages() {
    for (const key of STAGE_KEYS) {
        if (panels[key].error) void loadStage(key);
    }
}

watch(activeStage, (key) => {
    if (panels[key]?.error) void loadStage(key);
});

function cancelChartRafs() {
    if (dnaChartRaf) {
        window.cancelAnimationFrame(dnaChartRaf);
        dnaChartRaf = 0;
    }
    if (evolutionChartRaf) {
        window.cancelAnimationFrame(evolutionChartRaf);
        evolutionChartRaf = 0;
    }
}

function disconnectChartObservers() {
    if (dnaResizeObserver) {
        dnaResizeObserver.disconnect();
        dnaResizeObserver = null;
    }
    if (evolutionResizeObserver) {
        evolutionResizeObserver.disconnect();
        evolutionResizeObserver = null;
    }
}

function scheduleDnaChartRender(retries = 12) {
    if (dnaChartRaf) {
        window.cancelAnimationFrame(dnaChartRaf);
        dnaChartRaf = 0;
    }
    if (!dnaVisible.value || dnaLoading.value || evolutionLoading.value || activeViewTab.value !== 'topology') return;
    if (!dnaGraphData.value || !dnaGraphData.value.edges?.length) return;

    nextTick(() => {
        const el = document.getElementById('dna-echarts');
        if (!el) return;
        if (el.clientWidth <= 0 || el.clientHeight <= 0) {
            if (retries > 0) {
                dnaChartRaf = window.requestAnimationFrame(() => scheduleDnaChartRender(retries - 1));
            }
            return;
        }
        initDnaChart();
    });
}

function scheduleEvolutionChartRender(retries = 12) {
    if (evolutionChartRaf) {
        window.cancelAnimationFrame(evolutionChartRaf);
        evolutionChartRaf = 0;
    }
    if (!dnaVisible.value || dnaLoading.value || evolutionLoading.value) return;
    if (activeViewTab.value !== 'flow' || flowDisplayMode.value !== 'timeline') return;
    if (!evolutionGraph.value) return;

    nextTick(() => {
        const el = document.getElementById('evolution-echarts');
        if (!el) return;
        if (el.clientWidth <= 0 || el.clientHeight <= 0) {
            if (retries > 0) {
                evolutionChartRaf = window.requestAnimationFrame(() => scheduleEvolutionChartRender(retries - 1));
            }
            return;
        }
        renderEvolutionChart();
    });
}

function scheduleVisibleChartRender() {
    if (activeViewTab.value === 'topology') {
        scheduleDnaChartRender();
    } else if (activeViewTab.value === 'flow' && flowDisplayMode.value === 'timeline') {
        scheduleEvolutionChartRender();
    }
}

// 打开 DNA 与演变弹窗
function openDna(barrageId: number) {
    if (!barrageId || barrageId <= 0) return;
    const reqSeq = ++dnaRequestSeq;
    dnaVisible.value = true;
    dnaLoading.value = true;
    dnaGraphData.value = null;
    dnaCenterId.value = barrageId;
    selectedNode.value = null;

    getMemeDnaGraphV6(barrageId).then((r) => {
        if (reqSeq !== dnaRequestSeq) return;
        dnaLoading.value = false;
        if (!r._failure && (r as any).flatData) {
            dnaGraphData.value = (r as any).flatData as GraphResult;
        }
        scheduleVisibleChartRender();
    }).catch(() => {
        if (reqSeq !== dnaRequestSeq) return;
        dnaLoading.value = false;
    });
    void loadEvolution(barrageId, reqSeq);
}

// 加载演变流程
async function loadEvolution(memeId: number, reqSeq = dnaRequestSeq) {
    evolutionCenterId.value = memeId;
    evolutionLoading.value = true;
    evolutionError.value = '';
    try {
        const r = await getMemeDnaEvolutionV6(memeId);
        if (reqSeq !== dnaRequestSeq) return;
        if (r._failure || !(r as any).flatData) {
            evolutionError.value = (r as any).msg || '拉取演变流程失败';
            evolutionGraph.value = null;
        } else {
            evolutionGraph.value = (r as any).flatData as EvolutionResult;
        }
    } catch (e: any) {
        if (reqSeq !== dnaRequestSeq) return;
        evolutionError.value = e?.message || '拉取演变流程失败';
        evolutionGraph.value = null;
    } finally {
        if (reqSeq === dnaRequestSeq) {
            evolutionLoading.value = false;
            scheduleVisibleChartRender();
        }
    }
}

// 双向穿梭追踪 (Shuttle)
function shuttleTo(id: number, text?: string) {
    if (!id || id <= 0 || id === dnaCenterId.value) return;

    // 记录上一跳历史
    const currentId = dnaCenterId.value;
    const currentText = centerNodeData.value?.text || `#${currentId}`;
    const last = shuttleHistory.value[shuttleHistory.value.length - 1];
    if (!last || last.id !== currentId) {
        shuttleHistory.value.push({ id: currentId, text: currentText });
    }

    pickCenter(id);
}

function shuttleBack() {
    if (!shuttleHistory.value.length) return;
    const prev = shuttleHistory.value.pop()!;
    pickCenter(prev.id);
}

function shuttleJump(index: number) {
    if (index < 0 || index >= shuttleHistory.value.length) return;
    const target = shuttleHistory.value[index];
    shuttleHistory.value = shuttleHistory.value.slice(0, index);
    pickCenter(target.id);
}

function pickCenter(id: number) {
    if (!id || id <= 0) return;
    const reqSeq = ++dnaRequestSeq;
    dnaVisible.value = true;
    dnaLoading.value = true;
    dnaCenterId.value = id;
    selectedNode.value = null;

    getMemeDnaGraphV6(id).then((r) => {
        if (reqSeq !== dnaRequestSeq) return;
        dnaLoading.value = false;
        if (!r._failure && (r as any).flatData) {
            dnaGraphData.value = (r as any).flatData as GraphResult;
        }
        scheduleVisibleChartRender();
    }).catch(() => {
        if (reqSeq !== dnaRequestSeq) return;
        dnaLoading.value = false;
    });
    void loadEvolution(id, reqSeq);
}

function refreshEvolution() {
    if (evolutionCenterId.value) void loadEvolution(evolutionCenterId.value, dnaRequestSeq);
}

function onDnaDialogClose() {
    dnaRequestSeq++;
    cancelChartRafs();
    disconnectChartObservers();
    if (dnaChart) {
        dnaChart.dispose();
        dnaChart = null;
    }
    if (evolutionChart) {
        evolutionChart.dispose();
        evolutionChart = null;
    }
    evolutionCenterId.value = null;
    evolutionGraph.value = null;
    evolutionError.value = '';
    evolutionLoading.value = false;
    shuttleHistory.value = [];
}

function truncateFlowText(text?: string, max = 22) {
    if (!text) return '';
    return text.length > max ? text.slice(0, max) + '…' : text;
}

// 渲染 ECharts 流程图 (时间轴流向)
function renderEvolutionChart() {
    const el = document.getElementById('evolution-echarts');
    if (!el || !evolutionGraph.value || el.clientWidth <= 0 || el.clientHeight <= 0) return;
    if (evolutionChart) {
        evolutionChart.dispose();
        evolutionChart = null;
    }
    if (evolutionResizeObserver) {
        evolutionResizeObserver.disconnect();
        evolutionResizeObserver = null;
    }
    evolutionChart = echarts.init(el);

    const g = evolutionGraph.value;
    const centerId = g.center?.id || dnaCenterId.value;
    const nodeById = new Map<number, MemeNodeV6>();
    (g.nodes || []).forEach(n => {
        if (n && n.id != null) nodeById.set(n.id, n);
    });
    (g.ancestors || []).forEach(n => {
        if (n && n.id != null && !nodeById.has(n.id)) nodeById.set(n.id, n);
    });
    (g.descendants || []).forEach(n => {
        if (n && n.id != null && !nodeById.has(n.id)) nodeById.set(n.id, n);
    });
    if (g.center) nodeById.set(centerId, g.center);

    const centerTime = parseSubmitTime(nodeById.get(centerId)?.submitTime);
    const ancestorSet = new Set<number>((g.ancestors || []).map(a => a.id).filter(id => id !== centerId));
    const descendantSet = new Set<number>((g.descendants || []).map(d => d.id).filter(id => id !== centerId && !ancestorSet.has(id)));

    // 把只在 g.nodes 里出现但未在 ancestors/descendants 分类的节点按时间归类，避免坐标缺失
    nodeById.forEach((n, id) => {
        if (id === centerId || ancestorSet.has(id) || descendantSet.has(id)) return;
        const t = parseSubmitTime(n.submitTime);
        if (centerTime != null && t != null && t < centerTime) {
            ancestorSet.add(id);
        } else {
            descendantSet.add(id);
        }
    });

    const sortByTimeAsc = (ids: number[]) =>
        ids.sort((a, b) => {
            const ta = parseSubmitTime(nodeById.get(a)?.submitTime);
            const tb = parseSubmitTime(nodeById.get(b)?.submitTime);
            if (ta == null && tb == null) return a - b;
            if (ta == null) return 1;
            if (tb == null) return -1;
            return ta - tb;
        });

    const ancestorIds = sortByTimeAsc(Array.from(ancestorSet));
    const descendantIds = sortByTimeAsc(Array.from(descendantSet));

    const chunkRows = (ids: number[], maxPerRow: number): number[][] => {
        if (!ids.length) return [];
        const rows: number[][] = [];
        for (let i = 0; i < ids.length; i += maxPerRow) {
            rows.push(ids.slice(i, i + maxPerRow));
        }
        return rows;
    };

    const canvasWidth = Math.max(el.clientWidth || 900, 720);
    const maxPerRow = Math.max(2, Math.min(4, Math.floor((canvasWidth - 60) / 210)));
    const ancestorRows = chunkRows(ancestorIds, maxPerRow);
    const descendantRows = chunkRows(descendantIds, maxPerRow);
    const orderedRows: number[][] = [...ancestorRows, [centerId], ...descendantRows];
    const centerRowIndex = ancestorRows.length;

    const positions = new Map<number, { x: number; y: number }>();
    const ySpan = 112;
    const xGap = 220;
    orderedRows.forEach((rowIds, rowIdx) => {
        const y = 70 + rowIdx * ySpan;
        const count = rowIds.length;
        const rowSpan = Math.min(canvasWidth - 160, Math.max(count - 1, 0) * xGap);
        const startX = canvasWidth / 2 - rowSpan / 2;
        const stepX = count > 1 ? rowSpan / (count - 1) : 0;
        rowIds.forEach((id, colIdx) => {
            positions.set(id, {
                x: count === 1 ? canvasWidth / 2 : startX + colIdx * stepX,
                y,
            });
        });
    });

    const nodeIdSet = new Set<string>();
    const nodes = Array.from(nodeById.entries()).map(([id, n]) => {
        const strId = String(id);
        nodeIdSet.add(strId);
        const pos = positions.get(id) || { x: canvasWidth / 2, y: 70 + centerRowIndex * ySpan };
        const isCenter = id === centerId;
        const isAncestor = ancestorSet.has(id);
        const displayTitle = truncateFlowText(n.text || `#${id}`, isCenter ? 24 : 18);
        const wrap = wrapText(displayTitle, isCenter ? 14 : 11);
        const dateStr = n.submitTime ? fmtDate(n.submitTime) : '';
        const metaLine = dateStr ? `#${id} · ${dateStr}` : `#${id}`;
        const labelText = `${wrap.text}\n${metaLine}`;
        const fontSize = isCenter ? 12 : 11;
        const w = Math.max(isCenter ? 196 : 168, Math.min(230, Math.max(wrap.maxLineChars * (fontSize + 1) + 28, metaLine.length * 7.5 + 24)));
        const h = Math.max(isCenter ? 64 : 56, wrap.lineCount * 17 + 34);
        return {
            id: strId,
            name: strId,
            x: pos.x,
            y: pos.y,
            fixed: true,
            symbol: 'roundRect',
            symbolSize: [w, h],
            symbolKeepAspect: false,
            itemStyle: {
                color: isCenter
                    ? new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: '#fa8c16' }, { offset: 1, color: '#d46b08' }
                    ])
                    : (isAncestor
                        ? (theme.isDark ? '#2b213a' : '#f9f0ff')
                        : (theme.isDark ? '#143336' : '#e6fffb')),
                borderColor: isCenter ? '#d46b08' : (isAncestor ? '#722ed1' : '#13c2c2'),
                borderWidth: isCenter ? 2 : 1.5,
                shadowBlur: isCenter ? 12 : 4,
                shadowColor: isCenter ? 'rgba(212,107,8,0.4)' : 'rgba(0,0,0,0.08)',
            },
            label: {
                show: true,
                position: 'inside',
                fontSize,
                fontWeight: isCenter ? 700 : 600,
                color: isCenter ? '#fff' : chartLabelColor(),
                fontFamily: CHART_FONT,
                formatter: () => labelText,
                align: 'center',
                verticalAlign: 'middle',
                lineHeight: 16,
            },
            raw: n,
        };
    });

    // 统一按演变流向（母体 -> 衍生）绘制箭头
    const linkKeySet = new Set<string>();
    const links: any[] = [];
    for (const e of g.edges || []) {
        const isUpwardRel = e.relationType === 'DERIVED_FROM' || e.relationType === 'INFERRED_ORIGIN';
        const fromId = String(isUpwardRel ? e.targetId : e.sourceId);
        const toId = String(isUpwardRel ? e.sourceId : e.targetId);
        if (fromId === toId || !nodeIdSet.has(fromId) || !nodeIdSet.has(toId)) continue;
        const linkKey = `${fromId}->${toId}`;
        if (linkKeySet.has(linkKey)) continue;
        linkKeySet.add(linkKey);
        links.push({
            source: fromId,
            target: toId,
            lineStyle: {
                color: DNA_COLORS[e.relationType] || '#8c8c8c',
                width: Math.max(1.8, (e.score || 0) * 3),
                type: e.relationType === 'DERIVED_FROM' || e.relationType === 'PARENT_OF' ? 'solid' : 'dashed',
                curveness: 0.12,
                opacity: 0.85,
            },
            symbol: ['none', 'arrow'],
            symbolSize: 8,
            raw: e,
        });
    }

    evolutionChart.setOption({
        tooltip: {
            trigger: 'item',
            extraCssText: `font-family:${CHART_FONT};font-size:12px;max-width:320px;white-space:normal;background:${theme.isDark ? '#1f2937' : '#fff'};color:${theme.isDark ? '#f3f4f6' : '#111827'};border-color:${theme.isDark ? '#374151' : '#e5e7eb'};`,
            formatter: (p: any) => {
                if (p.dataType === 'node') {
                    const n = p.data?.raw;
                    if (!n) return '';
                    const time = n.submitTime ? `<br/>投稿时间：${fmtDate(n.submitTime)}` : '';
                    const kw = (n.keywords || []).slice(0, 5).join('、') || '—';
                    return `<b>#${n.id} ${n.text ? '· ' + truncateFlowText(n.text, 40) : ''}</b>${time}<br/>关键词：${kw}<br/><span style="color:#409eff">点击可穿梭追踪</span>`;
                }
                if (p.dataType === 'edge') {
                    const e = p.data?.raw;
                    if (!e) return '';
                    const pct = ((e.score || 0) * 100).toFixed(1);
                    return `<b>${e.relationLabel || e.relationType}</b> · ${pct}%<br/>#${p.data.source} → #${p.data.target}`;
                }
                return '';
            }
        },
        animation: true,
        animationDuration: 500,
        series: [{
            type: 'graph',
            layout: 'none',
            roam: true,
            draggable: false,
            scaleLimit: { min: 0.4, max: 2.2 },
            data: nodes,
            links,
            edgeSymbol: ['none', 'arrow'],
            edgeSymbolSize: 8,
            emphasis: { focus: 'adjacency', lineStyle: { width: 4 } },
            z: 3,
        }],
    }, true);

    evolutionChart.on('click', (params: any) => {
        if (params.dataType === 'node' && params.data?.raw?.id) {
            const clickedId = Number(params.data.raw.id);
            if (clickedId !== centerId) shuttleTo(clickedId, params.data.raw.text);
        }
    });

    if (typeof ResizeObserver !== 'undefined') {
        evolutionResizeObserver = new ResizeObserver(() => {
            if (evolutionChart && el.clientWidth > 0 && el.clientHeight > 0) {
                evolutionChart.resize();
            }
        });
        evolutionResizeObserver.observe(el);
    }
}

function parseSubmitTime(s: string | undefined | null): number | null {
    if (!s) return null;
    const norm = s.includes('T') ? s : s.replace(' ', 'T');
    const t = Date.parse(norm);
    return isNaN(t) ? null : t;
}

function wrapText(text: string, maxChars = 36): { text: string; lineCount: number; height: number; maxLineChars: number } {
    if (!text) return { text: '', lineCount: 0, height: 0, maxLineChars: 0 };
    const lines: string[] = [];
    let current = '';
    for (const ch of text) {
        if (current.length >= maxChars) {
            lines.push(current);
            current = ch;
        } else {
            current += ch;
        }
    }
    if (current) lines.push(current);
    const lineCount = lines.length;
    const lineHeight = 18;
    const paddingV = 12;
    const maxLineChars = Math.max(...lines.map(l => l.length), 0);
    return { text: lines.join('\n'), lineCount, height: lineCount * lineHeight + paddingV * 2, maxLineChars };
}

// 初始化力导向 DNA 拓扑图
function initDnaChart() {
    const el = document.getElementById('dna-echarts');
    if (!el || !dnaGraphData.value || el.clientWidth <= 0 || el.clientHeight <= 0) return;
    if (dnaChart) {
        dnaChart.dispose();
        dnaChart = null;
    }
    if (dnaResizeObserver) {
        dnaResizeObserver.disconnect();
        dnaResizeObserver = null;
    }

    const g = dnaGraphData.value;
    if (!g.center) return;
    dnaChart = echarts.init(el);

    const idSet = new Set<string>();
    const nodes: any[] = [];
    const links: any[] = [];

    // 中心节点
    const centerStrId = String(g.center.id);
    const centerTitle = truncateFlowText(g.center.text || `#${g.center.id}`, 32);
    const centerWrap = wrapText(centerTitle, 16);
    const centerFontSize = 13;
    const centerWidth = Math.max(centerWrap.maxLineChars * 14 + 32, 180);
    const centerHeight = Math.max(centerWrap.lineCount * 20 + 24, 52);
    nodes.push({
        id: centerStrId,
        name: centerWrap.text,
        symbol: 'roundRect',
        symbolSize: [centerWidth, centerHeight],
        symbolKeepAspect: false,
        itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#8b5cf6' }, { offset: 1, color: '#5b21b6' }
            ]),
            borderColor: '#7c3aed',
            borderWidth: 2,
            shadowBlur: 12,
            shadowColor: 'rgba(139, 92, 246, 0.45)'
        },
        label: {
            show: true,
            position: 'inside',
            fontSize: centerFontSize,
            fontWeight: 'bold',
            color: '#fff',
            fontFamily: CHART_FONT,
            formatter: () => centerWrap.text,
            align: 'center',
            verticalAlign: 'middle',
            lineHeight: 20,
        },
        raw: g.center
    });
    idSet.add(centerStrId);

    const nodeColor: Record<string, string> = {};
    for (const e of g.edges || []) {
        const sId = String(e.sourceId);
        const tId = String(e.targetId);
        const relColor = DNA_COLORS[e.relationType] || '#8c8c8c';
        if (tId !== centerStrId && !nodeColor[tId]) nodeColor[tId] = relColor;
        if (sId !== centerStrId && !nodeColor[sId]) nodeColor[sId] = relColor;
    }

    for (const n of g.nodes || []) {
        if (!n || n.id == null) continue;
        const nStrId = String(n.id);
        if (idSet.has(nStrId)) continue;
        const displayTitle = truncateFlowText(n.text || `#${n.id}`, 28);
        const wrap = wrapText(displayTitle, 14);
        const nFontSize = 11;
        const nWidth = Math.max(wrap.maxLineChars * 12 + 28, 136);
        const nHeight = Math.max(wrap.lineCount * 17 + 20, 42);
        const accentColor = nodeColor[nStrId] || '#64748b';
        nodes.push({
            id: nStrId,
            name: wrap.text,
            symbol: 'roundRect',
            symbolSize: [nWidth, nHeight],
            symbolKeepAspect: false,
            itemStyle: {
                color: theme.isDark ? '#1e293b' : '#ffffff',
                borderColor: accentColor,
                borderWidth: 2,
                shadowBlur: 6,
                shadowColor: 'rgba(0,0,0,0.12)'
            },
            label: {
                show: true,
                position: 'inside',
                fontSize: nFontSize,
                fontWeight: 500,
                color: chartLabelColor(),
                fontFamily: CHART_FONT,
                formatter: () => wrap.text,
                align: 'center',
                verticalAlign: 'middle',
                lineHeight: 17,
            },
            raw: n
        });
        idSet.add(nStrId);
    }

    for (const e of g.edges || []) {
        const legendItem = legendTypes.find(t => t.value === e.relationType);
        if (legendItem && !legendItem.checked) continue;
        const src = String(e.sourceId);
        const tgt = String(e.targetId);
        if (!idSet.has(src) || !idSet.has(tgt) || src === tgt) continue;
        links.push({
            source: src,
            target: tgt,
            lineStyle: {
                type: e.relationType === 'DERIVED_FROM' || e.relationType === 'PARENT_OF' ? 'solid' : (e.score >= 0.7 ? 'solid' : 'dashed'),
                width: Math.max(1.5, (e.score || 0) * 3),
                color: DNA_COLORS[e.relationType] || '#8c8c8c',
                curveness: 0.08,
                opacity: 0.85,
            },
            raw: e
        });
    }

    dnaChart.setOption({
        tooltip: {
            trigger: 'item',
            extraCssText: `font-family:${CHART_FONT};font-size:12px;max-width:320px;white-space:normal;background:${theme.isDark ? '#1f2937' : '#fff'};color:${theme.isDark ? '#f3f4f6' : '#111827'};border-color:${theme.isDark ? '#374151' : '#e5e7eb'};`,
            formatter: (p: any) => {
                if (p.dataType === 'node') {
                    const n = p.data?.raw;
                    if (!n) return '';
                    const time = n.submitTime ? `<br/>投稿时间：${fmtDate(n.submitTime)}` : '';
                    const kw = (n.keywords || []).slice(0, 5).join('、') || '—';
                    const line = [n.id, n.text].filter(Boolean).join(' · ') + time;
                    return `<b>#${line}</b><br/>关键词：${kw}<br/><span style="color:#409eff">单击看详情，双击可穿梭追踪</span>`;
                }
                if (p.dataType === 'edge') {
                    const e = p.data?.raw;
                    if (!e) return '';
                    const pct = ((e.score || 0) * 100).toFixed(1);
                    const b = e.breakdown || {};
                    const num = (v: any) => `${((v || 0) * 100).toFixed(0)}%`;
                    const shared = (b.sharedAnchors || []).join('、') || '—';
                    const replacements = (b.slotReplacements || []).join('、') || '—';
                    return `<b>${e.relationLabel || e.relationType}</b> 相似度 ${pct}%<br/>`
                        + `模板 ${num(b.templateScore)} · 结构 ${num(b.structureScore)}<br/>`
                        + `固定片段 ${num(b.fixedPartScore)} · 槽位 ${num(b.slotPatternScore)}<br/>`
                        + `共享锚点：${shared}<br/>`
                        + `置换：${replacements}`;
                }
                return '';
            }
        },
        animation: true,
        series: [{
            type: 'graph',
            layout: 'force',
            data: nodes,
            links,
            roam: true,
            draggable: true,
            scaleLimit: { min: 0.35, max: 2.5 },
            edgeSymbol: ['none', 'arrow'],
            edgeSymbolSize: 7,
            force: {
                layoutAnimation: true,
                friction: 0.3,
                repulsion: 720,
                gravity: 0.08,
                edgeLength: [140, 280],
            },
            emphasis: { focus: 'adjacency', lineStyle: { width: 5 } },
        }]
    }, true);

    dnaChart.on('click', (params: any) => {
        if (params.dataType === 'node' && params.data?.raw) {
            selectedNode.value = params.data.raw;
        }
    });

    dnaChart.on('dblclick', (params: any) => {
        if (params.dataType === 'node' && params.data?.raw?.id) {
            shuttleTo(params.data.raw.id, params.data.raw.text);
        }
    });

    if (typeof ResizeObserver !== 'undefined') {
        dnaResizeObserver = new ResizeObserver(() => {
            if (dnaChart && el.clientWidth > 0 && el.clientHeight > 0) {
                dnaChart.resize();
            }
        });
        dnaResizeObserver.observe(el);
    }
}

function applyFilter() {
    if (dnaGraphData.value) {
        scheduleDnaChartRender();
    }
}

onMounted(async () => {
    await loadDashboard();
    await nextTick();
    for (const key of STAGE_KEYS) {
        const sentinel = sentinelRefs.get(key);
        if (!sentinel) continue;
        loadStage(key);
        const obs = new IntersectionObserver(
            (entries) => { if (entries[0].isIntersecting) loadStage(key); },
            { root: scrollRefs.get(key) || null, rootMargin: '120px' }
        );
        obs.observe(sentinel);
        observers.push(obs);
    }
});

watch(
    () => theme.isDark,
    () => {
        scheduleVisibleChartRender();
    },
);

watch(
    () => [dnaVisible.value, dnaLoading.value, evolutionLoading.value, activeViewTab.value, flowDisplayMode.value],
    () => {
        scheduleVisibleChartRender();
    },
);

onUnmounted(() => {
    cancelChartRafs();
    disconnectChartObservers();
    observers.forEach(o => o.disconnect());
    clearHoverTipTimers();
    if (evolutionChart) {
        evolutionChart.dispose();
        evolutionChart = null;
    }
    if (dnaChart) {
        dnaChart.dispose();
        dnaChart = null;
    }
});
</script>

<style scoped lang="scss">
.lifecycle {
    max-width: 95%;
    margin: 0 auto;
    padding: 20px;
    background: var(--content-bg);
}

.page-header-wrap {
    margin-bottom: 16px;
}
.page-title {
    font-size: 26px;
    font-weight: 900;
    background: linear-gradient(90deg, #36cfc9, #409eff, #722ed1);
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
    margin: 0 0 6px;
}
.page-sub {
    color: var(--body-color);
    font-size: 14px;
    line-height: 1.6;
    margin: 0;
    opacity: 0.88;
}

/* 演变流程与 DNA 实时溯源控制台 (Hero Console) */
.evolution-console-card {
    position: relative;
    margin-bottom: 22px;
    border-radius: 16px;
    overflow: hidden;
    border: 1px solid rgba(54, 207, 201, 0.25);
    background: var(--card-bg);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.05);

    html.dark & {
        border-color: rgba(64, 158, 255, 0.25);
        box-shadow: 0 8px 30px rgba(0, 0, 0, 0.3);
    }
}
.console-glow-bg {
    position: absolute;
    inset: 0;
    background: linear-gradient(135deg, rgba(54, 207, 201, 0.08), rgba(64, 158, 255, 0.08), rgba(114, 46, 209, 0.08));
    pointer-events: none;
}
.console-body {
    position: relative;
    z-index: 1;
    padding: 16px 20px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}
.console-main-input {
    display: flex;
    align-items: center;
    gap: 12px;
}
.input-icon {
    font-size: 26px;
}
.console-input {
    flex: 1;
}
.console-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
}
.action-btn {
    border-radius: 8px;
    font-weight: 600;
    transition: transform 0.2s, box-shadow 0.2s;
    &:hover {
        transform: translateY(-1px);
    }
}
.glow-teal:hover {
    box-shadow: 0 0 12px rgba(54, 207, 201, 0.4);
}
.glow-orange:hover {
    box-shadow: 0 0 12px rgba(255, 107, 53, 0.4);
}
.glow-purple:hover {
    box-shadow: 0 0 12px rgba(114, 46, 209, 0.4);
}
.glow-blue:hover {
    box-shadow: 0 0 12px rgba(64, 158, 255, 0.4);
}

/* Stage Timeline */
.stage-timeline-container {
    margin-bottom: 22px;
}
.timeline-header-tip {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: var(--body-color);
    margin-bottom: 8px;
    opacity: 0.85;
}
.tip-badge {
    background: linear-gradient(90deg, #36cfc9, #409eff);
    color: #fff;
    padding: 2px 8px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 700;
}
.stage-timeline {
    display: flex;
    background: linear-gradient(90deg, #e6fffb, #bae7ff, #efdbff, #fff1f0);
    border-radius: 16px;
    padding: 16px 10px;
    position: relative;
    border: 1px solid var(--el-border-color-lighter, #ebeef5);

    html.dark & {
        background: linear-gradient(90deg, #0b1726, #122238, #1a162b, #241424);
        border-color: rgba(255, 255, 255, 0.08);
    }
}
.stage-timeline::before {
    content: '';
    position: absolute;
    top: 36%;
    left: 8%;
    right: 8%;
    height: 3px;
    background: linear-gradient(90deg, #36cfc9, #409eff, #722ed1, #ff4d4f);
    border-radius: 2px;
    z-index: 0;
}
.timeline-node {
    flex: 1;
    text-align: center;
    position: relative;
    z-index: 1;
    opacity: 0;
    animation: node-pop 0.4s ease forwards;
    cursor: pointer;
}
@keyframes node-pop { from { opacity: 0; transform: scale(0.6); } to { opacity: 1; transform: scale(1); } }
.node-interactive-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 4px;
    transition: transform 0.2s;
    &:hover {
        transform: translateY(-2px);
    }
}
.node-icon { font-size: 28px; margin-bottom: 2px; }
.node-label { font-size: 14px; font-weight: 700; color: var(--body-color); margin-top: 10px; }
.node-badge-hint {
    font-size: 11px;
    color: var(--body-color);
    opacity: 0.72;
    margin: 2px 0 6px;
}
.node-count {
    font-size: 13px;
    font-weight: 900;
    background: var(--card-bg);
    min-width: 48px;
    height: 30px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding: 0 10px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    white-space: nowrap;
}
.count-unit { font-size: 10px; font-weight: normal; opacity: 0.7; }
.node-BIRTH .node-count { color: #36cfc9; border: 2px solid #36cfc9; }
.node-BOOM .node-count { color: #ff6b35; border: 2px solid #ff6b35; }
.node-STALE .node-count { color: #e6a23c; border: 2px solid #e6a23c; }
.node-DEAD .node-count { color: #909399; border: 2px solid #909399; }
.node-count.zero { opacity: 0.4; }

/* 判定准则 Popover 样式 */
.criteria-popover {
    font-size: 12px;
    line-height: 1.5;
}
.crit-title {
    font-size: 14px;
    font-weight: 700;
    margin-bottom: 4px;
}
.crit-desc {
    color: var(--body-color);
    opacity: 0.8;
}
.crit-rule-item {
    margin-bottom: 6px;
    display: flex;
    gap: 4px;
}
.crit-label {
    font-weight: 600;
    flex-shrink: 0;
}
.crit-val {
    color: var(--body-color);
}
.crit-action {
    text-align: right;
    margin-top: 6px;
}

/* Stage Grid */
.stage-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 16px;
    align-items: start;
}
.stage-panel {
    background: var(--card-bg);
    border-radius: 14px;
    padding: 14px;
    border: 2px solid var(--el-border-color-lighter, #f0f0f0);
    border-left: 3px solid var(--stage-color, var(--el-border-color-lighter, #f0f0f0));
    scroll-margin-top: calc(var(--layout-header-height, 55px) + 16px);
    transition: border-color 0.3s, box-shadow 0.3s;
}
.stage-panel:hover { box-shadow: 0 6px 20px rgba(0,0,0,0.06); }
.panel-birth { border-color: rgba(54, 207, 201, 0.4); border-left-color: var(--stage-color); }
.panel-boom { border-color: rgba(255, 107, 53, 0.4); border-left-color: var(--stage-color); }
.panel-stale { border-color: rgba(230, 162, 60, 0.4); border-left-color: var(--stage-color); }
.panel-dead { border-color: rgba(144, 147, 153, 0.4); border-left-color: var(--stage-color); }

.panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin: 0 0 8px;
    padding: 6px 10px;
    border-radius: 8px;
    background: var(--stage-soft);
    color: var(--stage-color);
    font-size: 15px;
    font-weight: 700;
}
.panel-title-left {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    min-width: 0;
}
.hdr-code-badge {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.5px;
    padding: 1px 6px;
    border-radius: 4px;
    background: var(--card-bg);
    border: 1px solid currentColor;
    opacity: 0.85;
}
.hdr-name { font-weight: 800; }
.hdr-criterion-tag {
    font-size: 10px;
    padding: 1px 6px;
    border-radius: 4px;
    background: var(--card-bg);
    color: var(--body-color);
    opacity: 0.72;
}
.hdr-count {
    font-size: 12px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    background: var(--card-bg);
    border-radius: 10px;
    padding: 1px 8px;
    color: var(--body-color);
    flex-shrink: 0;
}

.panel-scroll {
    max-height: min(480px, calc(100vh - 240px));
    overflow-y: auto;
    padding-right: 4px;
}

/* 移动端阶段 Tab */
.stage-tabs { display: none; }

@media (max-width: 768px) {
    .stage-tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 12px;
    }
    .stage-tab {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 10px;
        border-radius: 999px;
        border: 1px solid var(--el-border-color-lighter, #f0f0f0);
        background: var(--card-bg);
        color: var(--body-color);
        font-family: inherit;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        transition: background 0.2s, border-color 0.2s, color 0.2s;
    }
    .stage-tab.active {
        color: var(--stage-color);
        border-color: var(--stage-color);
        background: var(--stage-soft);
    }
    .tab-code { font-size: 10px; letter-spacing: 0.5px; opacity: 0.85; }
    .tab-count { font-size: 11px; font-weight: 700; font-variant-numeric: tabular-nums; opacity: 0.7; }
    .stage-grid { grid-template-columns: 1fr; }
    .stage-panel { scroll-margin-top: 0; }
    .panel-scroll { max-height: min(60vh, 480px); }
}

.meme-list { list-style: none; margin: 0; padding: 0; }
.meme-item {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 10px;
    padding: 6px;
    border-bottom: 1px solid var(--el-border-color-lighter, #f0f0f0);
    font-size: 13px;
    cursor: pointer;
    transition: background 0.18s;
    border-radius: 6px;
}
.meme-item:hover {
    background: var(--el-fill-color-light, #fafafa);
}
.meme-content-wrap {
    flex: 1;
    min-width: 0;
}
.meme-text {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-height: 1.45;
    word-break: break-word;
    color: var(--body-color);
}
.meme-meta {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
    flex-shrink: 0;
    padding-top: 1px;
    font-variant-numeric: tabular-nums;
}
.meta-main {
    display: inline-flex;
    align-items: baseline;
    gap: 4px;
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
    color: var(--body-color);
    opacity: 0.82;
}
.meta-trend {
    font-size: 10px;
    font-weight: 700;
}
.meta-trend.up { color: #f56c6c; }
.meta-trend.down { color: #67c23a; }
.meta-age {
    font-size: 11px;
    white-space: nowrap;
    color: var(--body-color);
    opacity: 0.6;
}
.dna-chevron {
    flex-shrink: 0;
    width: 14px;
    padding-top: 1px;
    font-size: 18px;
    line-height: 1;
    text-align: center;
    color: var(--stage-color, #909399);
    opacity: 0;
    cursor: pointer;
    transition: opacity 0.2s;
}
.meme-item:hover .dna-chevron,
.meme-item:focus-within .dna-chevron { opacity: 1; }
@media (hover: none) {
    .dna-chevron { opacity: 1; }
}
.meme-fulltip {
    position: fixed;
    z-index: 1900;
    max-width: min(520px, calc(100vw - 24px));
    max-height: 56vh;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 12px 14px;
    border-radius: 12px;
    border: 1px solid var(--el-border-color-light, #e4e7ed);
    border-color: color-mix(in srgb, var(--tip-accent, #409eff) 45%, var(--el-border-color-light, #e4e7ed));
    background-color: var(--card-bg);
    background-image: linear-gradient(180deg, color-mix(in srgb, var(--tip-accent, #409eff) 8%, transparent), transparent 55%);
    color: var(--body-color);
    font-size: 14px;
    line-height: 1.65;
    letter-spacing: 0.2px;
    white-space: pre-wrap;
    word-break: break-word;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.22), 0 0 14px color-mix(in srgb, var(--tip-accent, #409eff) 20%, transparent);
    pointer-events: auto;
}
.dna-badge {
    background: linear-gradient(135deg, rgba(114, 46, 209, 0.15), rgba(64, 158, 255, 0.15));
    border: 1px solid rgba(114, 46, 209, 0.35);
    color: var(--el-color-primary, #722ed1);
    font-size: 11px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.2s;
    &:hover {
        background: #722ed1;
        color: #fff;
        box-shadow: 0 0 10px rgba(114, 46, 209, 0.5);
    }
}

/* DNA Search Dialog Inner */
.search-dialog-inner {
    display: flex;
    flex-direction: column;
    gap: 12px;
}
.quick-pick-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
}
.quick-label {
    color: var(--body-color);
    opacity: 0.8;
}
.dna-search-loading {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 24px;
    color: var(--body-color);
}
.dna-search-list {
    list-style: none;
    margin: 0;
    padding: 0;
    max-height: 380px;
    overflow-y: auto;
}
.dna-search-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 8px;
    border-bottom: 1px solid var(--el-border-color-lighter, #f0f0f0);
    cursor: pointer;
    transition: background 0.15s;
    &:hover {
        background: var(--el-fill-color-light, #f5f5f5);
    }
}
.dna-item-left {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1;
    min-width: 0;
}
.dna-search-id { font-size: 12px; font-weight: 700; color: #409eff; flex-shrink: 0; }
.dna-search-text { font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--body-color); }
.dna-item-right {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
}
.dna-search-cnt { font-size: 11px; color: var(--body-color); opacity: 0.7; }
.dna-search-empty {
    text-align: center;
    padding: 30px 10px;
    color: var(--body-color);
    opacity: 0.8;
}
.empty-icon { font-size: 32px; display: block; margin-bottom: 6px; }

/* 核心弹窗头部自定义 */
.dialog-header-custom {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-right: 28px;
}
.dialog-title-group {
    display: flex;
    align-items: center;
    gap: 8px;
}
.dialog-icon { font-size: 22px; }
.dialog-title {
    font-size: 18px;
    font-weight: 800;
    background: linear-gradient(90deg, #36cfc9, #409eff, #722ed1);
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
}
.dialog-center-id {
    background: rgba(64, 158, 255, 0.15);
    color: #409eff;
    font-size: 13px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 6px;
}

/* 穿梭轨迹导航 */
.shuttle-breadcrumbs {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    background: var(--el-fill-color-light, #f8f9fa);
    padding: 4px 10px;
    border-radius: 8px;
    font-size: 12px;
}
.trail-label { font-weight: 700; color: var(--body-color); }
.trail-chips {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-wrap: wrap;
}
.trail-chip {
    cursor: pointer;
    color: #409eff;
    transition: opacity 0.2s;
    &:hover { text-decoration: underline; }
}
.trail-sep { margin-left: 4px; color: var(--body-color); opacity: 0.5; }
.trail-chip.active { font-weight: 700; color: #fa8c16; }
.back-btn { margin-left: auto; font-size: 11px; }

.dialog-view-tabs {
    align-self: flex-start;
    margin-top: 2px;
}

/* 演变世系流 (Flow View) 容器 */
.evolution-flow-container {
    display: flex;
    flex-direction: column;
    gap: 12px;
}
.flow-summary-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
    padding: 8px 12px;
    background: var(--card-bg);
    border: 1px solid var(--el-border-color-lighter, #ebeef5);
    border-radius: 10px;
    font-size: 12px;
}
.summary-left {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}
.status-indicator {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #52c41a;
    box-shadow: 0 0 8px #52c41a;
}
.summary-stat { color: var(--body-color); }
.summary-stat .split { margin: 0 6px; opacity: 0.4; }
.summary-right {
    display: flex;
    align-items: center;
    gap: 10px;
}

/* 三栏亲缘卡片链 (母体 ← 当前中心 → 衍生) */
.evolution-columns-layout {
    display: grid;
    grid-template-columns: 1fr 1.15fr 1fr;
    gap: 14px;
    align-items: stretch;
    min-height: 480px;
}
@media (max-width: 900px) {
    .evolution-columns-layout {
        grid-template-columns: 1fr;
    }
}
.evo-column {
    background: var(--card-bg);
    border: 1px solid var(--el-border-color-lighter, #ebeef5);
    border-radius: 12px;
    padding: 12px;
    display: flex;
    flex-direction: column;
}
.column-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 8px;
    margin-bottom: 8px;
    border-bottom: 1px solid var(--el-border-color-lighter, #ebeef5);
}
.col-title {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 700;
    color: var(--body-color);
}
.col-badge {
    background: var(--el-fill-color-light, #f0f0f0);
    padding: 1px 8px;
    border-radius: 10px;
    font-size: 11px;
    font-weight: 700;
}
.center-badge {
    background: rgba(250, 140, 22, 0.15);
    color: #fa8c16;
}
.column-cards-scroll {
    flex: 1;
    overflow-y: auto;
    max-height: 520px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding-right: 4px;
}

/* 亲缘卡片样式 */
.evolution-card {
    background: var(--content-bg);
    border: 1px solid var(--el-border-color-lighter, #ebeef5);
    border-radius: 10px;
    padding: 10px 12px;
    cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
    position: relative;
    &:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
    }
}
.card-ancestor {
    border-left: 3px solid #722ed1;
    &:hover {
        border-color: #722ed1;
    }
}
.card-descendant {
    border-left: 3px solid #13c2c2;
    &:hover {
        border-color: #13c2c2;
    }
}
.card-top-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 6px;
    flex-wrap: wrap;
    gap: 4px;
}
.card-id { font-size: 11px; font-weight: 700; color: #409eff; }
.mutation-tag {
    font-size: 10px;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 4px;
    border: 1px solid;
}
.card-time { font-size: 10px; color: var(--body-color); opacity: 0.6; }
.card-text {
    font-size: 13px;
    font-weight: 600;
    color: var(--body-color);
    line-height: 1.4;
    word-break: break-all;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    margin-bottom: 6px;
}
.card-evidence-box {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 11px;
    margin-bottom: 6px;
    flex-wrap: wrap;
}
.evi-score {
    font-weight: 700;
    color: #409eff;
}
.evi-highlight {
    background: var(--el-fill-color-light, #f0f0f0);
    padding: 1px 6px;
    border-radius: 4px;
    color: var(--body-color);
    opacity: 0.75;
}
.card-bottom-action {
    font-size: 11px;
    color: #409eff;
    opacity: 0.85;
    text-align: right;
    font-weight: 600;
}

/* 优雅容错卡片 */
.graceful-empty-box {
    padding: 24px 16px;
    text-align: center;
    border-radius: 10px;
    margin: auto 0;
}
.root-box {
    background: linear-gradient(135deg, rgba(114, 46, 209, 0.05), rgba(64, 158, 255, 0.05));
    border: 1px dashed rgba(114, 46, 209, 0.3);
}
.frontier-box {
    background: linear-gradient(135deg, rgba(19, 194, 194, 0.05), rgba(82, 196, 26, 0.05));
    border: 1px dashed rgba(19, 194, 194, 0.3);
}
.empty-badge {
    font-size: 13px;
    font-weight: 800;
    color: var(--body-color);
    margin-bottom: 8px;
}
.empty-desc {
    font-size: 12px;
    color: var(--body-color);
    line-height: 1.6;
    margin-bottom: 6px;
    opacity: 0.88;
}
.empty-sub {
    font-size: 11px;
    color: var(--body-color);
    opacity: 0.65;
}

/* 当前核心梗展示卡片 */
.center-focus-card {
    position: relative;
    border-radius: 12px;
    padding: 2px;
    background: linear-gradient(135deg, #fa8c16, #722ed1, #36cfc9);
    box-shadow: 0 4px 24px rgba(250, 140, 22, 0.2);
    margin-top: 10px;
}
.focus-card-inner {
    background: var(--card-bg);
    border-radius: 10px;
    padding: 16px;
}
.focus-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
}
.focus-id-tag {
    font-size: 13px;
    font-weight: 800;
    color: #fa8c16;
}
.focus-time { font-size: 11px; color: var(--body-color); opacity: 0.65; }
.focus-text {
    font-size: 16px;
    font-weight: 700;
    line-height: 1.5;
    color: var(--body-color);
    word-break: break-all;
}
.dna-feature-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 12px;
}
.feature-item {
    display: flex;
    align-items: flex-start;
    gap: 8px;
}
.feat-label {
    min-width: 60px;
    font-weight: 700;
    color: var(--body-color);
    opacity: 0.75;
    flex-shrink: 0;
}
.feat-val {
    color: var(--body-color);
    word-break: break-all;
}
.template-code {
    font-family: monospace;
    color: #722ed1;
    font-weight: 600;
}
.slot-val { color: #fa8c16; }
.kw-val { color: #13c2c2; }

/* 拓扑图与单体原初基因图谱 */
.dna-topology-container {
    display: flex;
    flex-direction: column;
    gap: 10px;
}
.dna-single-genomic-card {
    padding: 60px 20px;
    text-align: center;
    background: var(--card-bg);
    border-radius: 12px;
    border: 1px dashed var(--el-border-color-lighter, #ebeef5);
}
.single-card-inner {
    max-width: 500px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
}
.dna-pulse-icon {
    font-size: 40px;
    animation: helix-bounce 1.4s ease infinite;
}
.single-title {
    font-size: 18px;
    font-weight: 800;
    margin: 0;
    color: var(--body-color);
}
.single-desc {
    font-size: 13px;
    color: var(--body-color);
    opacity: 0.8;
    line-height: 1.6;
    margin: 0;
}
.single-features {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    justify-content: center;
}
.tag-pill {
    background: var(--el-fill-color-light, #f0f0f0);
    padding: 2px 10px;
    border-radius: 6px;
    font-size: 11px;
}
.single-actions {
    display: flex;
    gap: 12px;
    margin-top: 8px;
}

/* Timeline ECharts Wrap */
.evolution-chart-wrap {
    display: flex;
    flex-direction: column;
    gap: 6px;
}
.evolution-echarts {
    width: 100%;
    height: 480px;
    border-radius: 10px;
    background: var(--card-bg);
    border: 1px solid var(--el-border-color-lighter, #ebeef5);
}
.evolution-chart-hint {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    font-size: 11px;
    color: var(--body-color);
    opacity: 0.75;
    padding: 2px 4px;
}
.evolution-chart-hint .hint-axis { color: #409eff; }
.evolution-chart-hint .hint-line { color: #13c2c2; }
.evolution-chart-hint .hint-hint { margin-left: auto; color: #fa8c16; }

/* Force Layout Graph */
.dna-graph-layout {
    display: flex;
    gap: 12px;
    height: 520px;
}
.dna-echarts-container {
    flex: 1;
    min-width: 0;
    height: 100%;
    border-radius: 12px;
    background: var(--card-bg);
    border: 1px solid var(--el-border-color-lighter, #ebeef5);
}
.dna-sidebar {
    width: 270px;
    flex-shrink: 0;
    overflow-y: auto;
    max-height: 100%;
}
@media (max-width: 900px) {
    .dna-graph-layout {
        flex-direction: column;
        height: auto;
    }
    .dna-echarts-container {
        height: 400px;
        flex: none;
    }
    .dna-sidebar {
        width: 100%;
        max-height: 260px;
    }
}
.dna-info-card {
    background: var(--card-bg);
    border: 1px solid var(--el-border-color-lighter, #ebeef5);
    border-radius: 10px;
    padding: 14px;
}
.info-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 6px;
}
.info-id { font-weight: 800; color: #722ed1; font-size: 14px; }
.info-text {
    font-size: 14px;
    color: var(--body-color);
    line-height: 1.5;
    word-break: break-all;
    max-height: 100px;
    overflow-y: auto;
    margin-bottom: 4px;
}
.info-meta { font-size: 11px; color: var(--body-color); opacity: 0.7; margin-bottom: 4px; }
.info-row { display: flex; gap: 6px; margin-bottom: 4px; font-size: 12px; }
.info-label { min-width: 52px; font-weight: 600; color: var(--body-color); opacity: 0.75; flex-shrink: 0; }
.info-value { color: var(--body-color); word-break: break-all; }
.info-action { margin-top: 10px; text-align: center; }
.dna-hint { text-align: center; color: var(--body-color); opacity: 0.7; padding: 60px 10px; font-size: 13px; }

/* DNA Legend */
.dna-legend {
    margin-top: 10px;
    padding: 10px 14px;
    background: var(--card-bg);
    border: 1px solid var(--el-border-color-lighter, #ebeef5);
    border-radius: 8px;
    font-size: 12px;
}
.legend-header { font-weight: 700; color: var(--body-color); margin-bottom: 6px; }
.legend-items { display: flex; flex-wrap: wrap; gap: 8px 16px; }
.legend-checkbox {
    display: flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
    padding: 2px 6px;
    border-radius: 4px;
    transition: background 0.15s;
    &:hover { background: rgba(0,0,0,0.05); }
}
.legend-checkbox input { width: 14px; height: 14px; accent-color: #409eff; }
.legend-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.legend-hint { color: var(--body-color); opacity: 0.65; font-size: 11px; margin-top: 6px; display: block; }

/* General animations & Spinners */
.loading { text-align: center; color: var(--body-color); padding: 40px; }
.spinner { width: 36px; height: 36px; border: 3px solid #eee; border-top-color: #36cfc9; border-radius: 50%; margin: 0 auto 10px; animation: spin 0.8s linear infinite; }
.mini-spinner { width: 18px; height: 18px; border: 2px solid #eee; border-top-color: #409eff; border-radius: 50%; margin: 0 auto; animation: spin 0.7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.dna-loading { text-align: center; padding: 40px 10px; color: var(--body-color); }
.helix { display: flex; justify-content: center; gap: 6px; margin-bottom: 12px; }
.helix-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: linear-gradient(135deg, #36cfc9, #409eff);
    animation: helix-bounce 1.2s ease-in-out infinite;
}
@keyframes helix-bounce { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
.loading-text { font-size: 14px; font-weight: 700; }
.loading-sub { font-size: 12px; font-weight: normal; opacity: 0.75; display: block; margin-top: 4px; }
.panel-loading { text-align: center; padding: 10px; }
.panel-end { text-align: center; color: var(--body-color); opacity: 0.6; font-size: 12px; padding: 10px; }
.panel-empty { text-align: center; color: var(--body-color); opacity: 0.6; padding: 20px; }
.sentinel { height: 1px; }
</style>
