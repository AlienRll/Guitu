<template>
  <div class="page-container" style="animation: fadeIn 0.25s ease">
    <!-- Toolbar -->
    <div class="kanban-toolbar">
      <el-input
        v-model="searchQuery"
        placeholder="🔍 搜公司或岗位…"
        clearable
        style="max-width: 240px"
      />
      <div class="kanban-filters">
        <el-check-tag
          v-for="ch in channelFilters"
          :key="ch"
          :checked="activeChannel === ch"
          @change="activeChannel = activeChannel === ch ? '' : ch"
        >
          {{ ch === '全部' ? '🌐 全部' : `${channelEmoji(ch)} ${ch}` }}
        </el-check-tag>
      </div>
    </div>

    <p class="kanban-summary" v-if="appStore.applications.length">
      {{ summaryLine }}
    </p>

    <!-- Empty state -->
    <div v-if="appStore.applications.length === 0" class="card empty-state">
      <div class="empty-illustration">📮</div>
      <h3>这里还空着，慢慢来</h3>
      <p>
        第一条记录最难，之后就会顺起来。<br>
        只要公司名和岗位名，30 秒就能存下来。
      </p>
      <el-button type="primary" size="large" @click="openNew">🌱 记录第一个机会</el-button>
    </div>

    <template v-else>
      <!-- Mobile tabs -->
      <el-tabs v-model="mobileTab" class="kanban-mobile-tabs">
        <el-tab-pane
          v-for="col in columns"
          :key="'tab-' + col.key"
          :label="`${col.icon} ${col.label} ${getFilteredApps(col.key).length}`"
          :name="col.key"
        />
      </el-tabs>

      <!-- Desktop Board -->
      <div class="kanban-board">
        <div
          v-for="col in columns"
          :key="col.key"
          class="kanban-column"
          :class="['col-' + col.key, { 'drag-over': dragOverKey === col.key }]"
          @dragover.prevent="dragOverKey = col.key"
          @dragleave="dragOverKey === col.key && (dragOverKey = null)"
          @drop="onDrop($event, col.key)"
        >
          <div class="column-header">
            <div class="column-title">
              <span class="column-icon">{{ col.icon }}</span>
              {{ col.label }}
              <span class="column-count">{{ getFilteredApps(col.key).length }}</span>
            </div>
            <div class="column-hint">{{ col.hint }}</div>
          </div>

          <div class="column-body">
            <div v-if="getFilteredApps(col.key).length === 0" class="column-empty">
              {{ col.emptyText }}
            </div>
            <div
              v-for="app in getFilteredApps(col.key)"
              :key="app.id"
              class="kanban-card"
              draggable="true"
              @dragstart="onDragStart($event, app)"
              @dragend="dragOverKey = null"
              @click="openDetail(app)"
            >
              <div class="company">{{ app.company_name }}</div>
              <div class="position">{{ app.position }}</div>
              <div class="tags" v-if="(app.tags || []).length || app.salary || app.commute_time">
                <span v-for="tag in (app.tags || [])" :key="tag" class="tag" :class="tagClass(tag)">
                  {{ tagEmoji(tag) }} {{ tag }}
                </span>
                <span v-if="app.salary" class="tag tag-gray">💰 {{ app.salary }}</span>
                <span v-if="app.commute_time" class="tag tag-gray">🚗 {{ app.commute_time }}</span>
              </div>
              <div class="kanban-card-footer">
                <span class="channel-badge">{{ channelEmoji(app.channel) }} {{ app.channel }}</span>
                <span>{{ daysLabel(app) }}</span>
              </div>
              <span v-if="app.has_offer" class="offer-flag">🎉 Offer</span>
            </div>

            <button class="column-add-btn" @click="openNew(col.key)">＋ 记到这一列</button>
          </div>
        </div>
      </div>

      <!-- Mobile single column -->
      <div class="kanban-mobile-list">
        <div v-if="getFilteredApps(mobileTab).length === 0" class="card-empty-hint">
          这一列还空着，不着急 🍃
        </div>
        <div
          v-for="app in getFilteredApps(mobileTab)"
          :key="app.id"
          class="kanban-card"
          :class="'edge-' + mobileTab"
          @click="openDetail(app)"
        >
          <div class="company">{{ app.company_name }}</div>
          <div class="position">{{ app.position }}</div>
          <div class="tags">
            <span v-for="tag in (app.tags || [])" :key="tag" class="tag" :class="tagClass(tag)">
              {{ tagEmoji(tag) }} {{ tag }}
            </span>
          </div>
          <div class="kanban-card-footer">
            <span class="channel-badge">{{ channelEmoji(app.channel) }} {{ app.channel }}</span>
            <span>{{ daysLabel(app) }}</span>
          </div>
        </div>
      </div>
    </template>

    <!-- Detail drawer -->
    <el-drawer v-model="showDetail" title="🌿 这条记录" size="400px" direction="rtl">
      <template v-if="selectedApp">
        <div class="detail-head">
          <div class="detail-company">{{ selectedApp.company_name }}</div>
          <div class="detail-position">{{ selectedApp.position }}</div>
          <div class="detail-meta">
            {{ channelEmoji(selectedApp.channel) }} {{ selectedApp.channel }} ·
            {{ selectedApp.apply_date }} 投出 · {{ daysLabel(selectedApp) }}
          </div>
        </div>

        <div class="detail-mood">{{ detailMood }}</div>

        <div class="detail-block">
          <div class="detail-block-title">现在到哪一步了</div>
          <div class="stage-row">
            <button
              v-for="col in columns"
              :key="'stage-' + col.key"
              class="stage-btn"
              :class="{ active: selectedApp.status === col.key }"
              @click="moveTo(selectedApp, col.key)"
            >{{ col.icon }} {{ col.label }}</button>
          </div>
          <p class="stage-tip">手机上不能拖卡片，点一下就能换阶段。</p>
        </div>

        <div class="detail-block">
          <div class="detail-block-title">记录的信息</div>
          <div class="detail-grid">
            <div class="detail-field"><label>💰 薪资</label><span>{{ selectedApp.salary || '还没写，之后可以补' }}</span></div>
            <div class="detail-field"><label>🚗 通勤</label><span>{{ selectedApp.commute_time || '还没写，之后可以补' }}</span></div>
            <div class="detail-field wide"><label>🏷️ 标签</label>
              <span>
                <template v-if="(selectedApp.tags || []).length">
                  <span v-for="tag in selectedApp.tags" :key="tag" class="tag" :class="tagClass(tag)" style="margin: 0 4px 4px 0;">
                    {{ tagEmoji(tag) }} {{ tag }}
                  </span>
                </template>
                <template v-else>还没打标签</template>
              </span>
            </div>
            <div class="detail-field wide"><label>📝 备注</label><span class="notes">{{ selectedApp.notes || '想起来了就写两句' }}</span></div>
          </div>
        </div>

        <div class="detail-actions">
          <el-button v-if="!selectedApp.has_offer" type="primary" @click="markOffer(selectedApp)">🎉 收到 Offer 了</el-button>
          <el-button v-else type="success" plain @click="$router.push('/offer')">🧭 去 Offer 对比</el-button>
          <el-button @click="toggleFollowFlag(selectedApp)">
            {{ selectedApp.needs_followup ? '📌 取消跟进标记' : '📌 标记要跟进' }}
          </el-button>
          <el-button @click="editApp(selectedApp)">✏️ 补充信息</el-button>
          <el-popconfirm
            title="删掉这条记录吗？删了就找不回来了"
            confirm-button-text="确定删除"
            cancel-button-text="再想想"
            @confirm="deleteApp(selectedApp.id)"
          >
            <template #reference>
              <el-button type="danger" plain>🗑️ 删除</el-button>
            </template>
          </el-popconfirm>
        </div>
      </template>
    </el-drawer>

    <ApplicationDrawer v-model="showDrawer" :editing="editingApp" :initial-status="drawerStatus" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useApplicationStore } from '../stores/applications'
import { useMotivationStore } from '../stores/motivation'
import { CHANNELS, tagClass, tagEmoji, channelEmoji } from '../constants/tags'
import ApplicationDrawer from '../components/ApplicationDrawer.vue'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'

const appStore = useApplicationStore()
const motivation = useMotivationStore()

const searchQuery = ref('')
const activeChannel = ref('')
const mobileTab = ref('applied')
const showDrawer = ref(false)
const showDetail = ref(false)
const selectedApp = ref(null)
const editingApp = ref(null)
const draggedApp = ref(null)
const dragOverKey = ref(null)

const channelFilters = ['全部', ...CHANNELS]

const columns = [
  { key: 'applied', label: '已投递', icon: '📮', hint: '种子撒出去了，等风来', emptyText: '这一列空空的，先记一条吧' },
  { key: 'viewed', label: '有回应了', icon: '💬', hint: '有人在看你，别急着催', emptyText: '还没有回音，很正常' },
  { key: 'interviewing', label: '面试中', icon: '🤝', hint: '去见见他们，也看看他们', emptyText: '面试会来的，先把手头的准备好' },
  { key: 'closed', label: '有结果了', icon: '🌾', hint: '无论好坏，都是走过的一段', emptyText: '还没有结果，不用急着要答案' }
]

onMounted(() => { appStore.fetchAll() })

const summaryLine = computed(() => {
  const s = appStore.stats
  const parts = [`你已经记录了 ${s.total} 个机会`]
  if (s.total - s.closed > 0) parts.push(`${s.total - s.closed} 个还在路上`)
  if (s.interviewing) parts.push(`${s.interviewing} 个在面试`)
  if (s.offerCount) parts.push(`${s.offerCount} 个 Offer 在手`)
  return parts.join(' · ') + '。这本身就是一件了不起的事。'
})

function getFilteredApps(status) {
  return appStore.groupedByStatus[status]?.filter(app => {
    const q = searchQuery.value.trim()
    const matchSearch = !q || `${app.company_name}${app.position}`.includes(q)
    const matchChannel = !activeChannel.value || activeChannel.value === '全部' || app.channel === activeChannel.value
    return matchSearch && matchChannel
  }) || []
}

function daysLabel(app) {
  const days = dayjs().diff(dayjs(app.apply_date), 'day')
  if (days <= 0) return '今天投的'
  if (days === 1) return '昨天投的'
  return `${days} 天前投的`
}

const detailMood = computed(() => {
  const app = selectedApp.value
  if (!app) return ''
  if (app.has_offer) return '🎉 有 Offer 在手，你可以慢慢挑，不用将就。'
  if (app.status === 'interviewing') return '🤝 走到面试这一步，说明简历已经打动过人了。'
  if (app.status === 'viewed') return '💬 有人看过了，回音需要一点时间，别自己先否定自己。'
  if (app.status === 'closed') return '🌾 这一条告一段落了。它让你更清楚自己想要什么，这就够了。'
  return '📮 已经投出去了，剩下的不归你控制，先去做别的事吧。'
})

function openNew(status) {
  editingApp.value = null
  drawerStatus.value = status || 'applied'
  showDetail.value = false
  showDrawer.value = true
}
const drawerStatus = ref('applied')

function openDetail(app) {
  selectedApp.value = app
  showDetail.value = true
}

// Drag & Drop
function onDragStart(e, app) {
  draggedApp.value = app
  e.dataTransfer.effectAllowed = 'move'
}
async function onDrop(e, newStatus) {
  dragOverKey.value = null
  const app = draggedApp.value
  draggedApp.value = null
  if (!app || app.status === newStatus) return
  await moveTo(app, newStatus)
}

async function moveTo(app, newStatus) {
  if (app.status === newStatus) return
  const { error } = await appStore.update(app.id, { status: newStatus })
  if (error) {
    ElMessage.error('没移动成功：' + error.message)
    return
  }
  const col = columns.find(c => c.key === newStatus)
  motivation.logActivity()
  motivation.celebrate({
    emoji: col.icon,
    text: `「${app.company_name}」移到 ${col.label} 了 —— ${motivation.pick(['又往前走了一步 🚶', '进度更新了，这是看得见的成长', '状态变了，你也在往前'])}`
  })
  if (selectedApp.value?.id === app.id) selectedApp.value = appStore.applications.find(a => a.id === app.id) || selectedApp.value
}

async function markOffer(app) {
  const { error } = await appStore.update(app.id, { has_offer: true, status: 'closed' })
  if (error) {
    ElMessage.error('没存上：' + error.message)
    return
  }
  selectedApp.value = appStore.applications.find(a => a.id === app.id) || app
  motivation.celebrate({
    tone: 'full',
    emoji: '🎉',
    title: `${app.company_name} 给你 Offer 了`,
    text: '有人看见了你的价值。先去对比页看看它合不合你的心意，不着急答应。',
    cta: '好，我去看看'
  })
}

async function toggleFollowFlag(app) {
  const next = !app.needs_followup
  const { error } = await appStore.update(app.id, { needs_followup: next })
  if (error) {
    ElMessage.error('没存上：' + error.message)
    return
  }
  selectedApp.value = appStore.applications.find(a => a.id === app.id) || app
  if (next) motivation.celebrate({ emoji: '📌', text: '标记好了，首页会提醒你轻轻问一句' })
}

function editApp(app) {
  editingApp.value = app
  showDetail.value = false
  showDrawer.value = true
}

async function deleteApp(id) {
  await appStore.remove(id)
  showDetail.value = false
  ElMessage.success('已经删掉了')
}
</script>

<style scoped>
.kanban-toolbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; gap: 12px; flex-wrap: wrap; }
.kanban-filters { display: flex; gap: 6px; flex-wrap: wrap; }
.kanban-summary { font-size: 12.5px; color: var(--text-secondary); margin-bottom: 18px; }

.card-empty-hint { color: var(--text-light); font-size: 12.5px; padding: 26px 0; text-align: center; }

.kanban-mobile-tabs { display: none; margin-bottom: 12px; }
.kanban-mobile-list { display: none; }

.kanban-board { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; align-items: start; }
.kanban-column {
  border-radius: var(--radius); padding: 14px;
  min-height: 320px; border: 1px solid var(--border-light);
  border-top: 3px solid transparent;
  transition: var(--transition);
}
.kanban-column.col-applied { border-top-color: var(--col-applied); background: var(--col-applied-bg); }
.kanban-column.col-viewed { border-top-color: var(--col-talking); background: var(--col-talking-bg); }
.kanban-column.col-interviewing { border-top-color: var(--col-interview); background: var(--col-interview-bg); }
.kanban-column.col-closed { border-top-color: var(--col-ended); background: var(--col-ended-bg); }
.kanban-column.drag-over { box-shadow: inset 0 0 0 2px var(--primary); transform: scale(1.008); }

.column-header { margin-bottom: 12px; padding: 0 4px; }
.column-title { display: flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 600; }
.column-icon { font-size: 14px; }
.column-count {
  background: rgba(255,255,255,0.75); color: var(--text-secondary);
  font-size: 11px; padding: 1px 8px; border-radius: 10px; font-weight: 600;
}
.column-hint { font-size: 10.5px; color: var(--text-light); margin-top: 4px; line-height: 1.5; }
.column-empty { font-size: 11.5px; color: var(--text-light); padding: 18px 8px; text-align: center; line-height: 1.7; }

.kanban-card {
  position: relative;
  background: var(--card); border-radius: var(--radius-sm);
  padding: 13px 14px; margin-bottom: 10px;
  box-shadow: var(--shadow-card); cursor: pointer;
  transition: var(--transition);
  border: 1px solid var(--border-light);
  border-left: 3px solid var(--col-applied);
}
.col-viewed .kanban-card, .kanban-card.edge-viewed { border-left-color: var(--col-talking); }
.col-interviewing .kanban-card, .kanban-card.edge-interviewing { border-left-color: var(--col-interview); }
.col-closed .kanban-card, .kanban-card.edge-closed { border-left-color: var(--col-ended); }
.kanban-card:hover { box-shadow: var(--shadow-hover); transform: translateY(-2px); }
.kanban-card .company { font-size: 14px; font-weight: 600; margin-bottom: 3px; }
.kanban-card .position { font-size: 12px; color: var(--text-secondary); margin-bottom: 9px; }
.kanban-card .tags { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 9px; }
.kanban-card-footer { display: flex; align-items: center; justify-content: space-between; font-size: 11px; color: var(--text-light); }
.channel-badge { display: inline-flex; align-items: center; gap: 3px; }
.offer-flag {
  position: absolute; top: 10px; right: 10px;
  font-size: 10px; font-weight: 600; color: var(--primary-dark);
  background: var(--primary-light); border: 1px solid var(--primary-muted);
  padding: 1px 7px; border-radius: 20px;
}

.column-add-btn {
  width: 100%; padding: 9px; margin-top: 2px;
  border: 1px dashed var(--border); border-radius: var(--radius-sm);
  background: rgba(255,255,255,0.5); color: var(--text-light);
  font-size: 12px; cursor: pointer; transition: var(--transition); font-family: inherit;
}
.column-add-btn:hover { border-color: var(--primary); color: var(--primary); background: var(--card); }

/* 详情抽屉 */
.detail-head { padding-bottom: 14px; border-bottom: 1px solid var(--border-light); margin-bottom: 14px; }
.detail-company { font-size: 19px; font-weight: 700; }
.detail-position { font-size: 13.5px; color: var(--text-secondary); margin-top: 3px; }
.detail-meta { font-size: 11.5px; color: var(--text-light); margin-top: 8px; }
.detail-mood {
  font-size: 12.5px; line-height: 1.8; color: var(--primary-dark);
  background: var(--primary-light); border: 1px solid var(--primary-muted);
  border-radius: var(--radius-sm); padding: 11px 13px; margin-bottom: 18px;
}
.detail-block { margin-bottom: 18px; }
.detail-block-title { font-size: 11px; font-weight: 600; color: var(--text-light); letter-spacing: 0.6px; margin-bottom: 9px; }
.stage-row { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
.stage-btn {
  padding: 9px 6px; font-size: 12px; font-family: inherit;
  border: 1px solid var(--border); border-radius: var(--radius-sm);
  background: var(--card); color: var(--text-secondary);
  cursor: pointer; transition: var(--transition);
}
.stage-btn:hover { border-color: var(--primary); color: var(--primary-dark); }
.stage-btn.active { background: var(--primary-grad); border-color: transparent; color: #fff; font-weight: 600; }
.stage-tip { font-size: 10.5px; color: var(--text-light); margin-top: 7px; }
.detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.detail-field { background: var(--bg); border: 1px solid var(--border-light); border-radius: var(--radius-sm); padding: 10px 12px; }
.detail-field.wide { grid-column: 1 / -1; }
.detail-field label { display: block; font-size: 10.5px; color: var(--text-light); margin-bottom: 4px; }
.detail-field span { font-size: 12.5px; color: var(--text); }
.detail-field .notes { line-height: 1.75; color: var(--text-secondary); white-space: pre-wrap; }
.detail-actions { display: flex; flex-wrap: wrap; gap: 8px; padding-top: 14px; border-top: 1px solid var(--border-light); }

@media (max-width: 768px) {
  .kanban-board { display: none; }
  .kanban-mobile-tabs { display: block; }
  .kanban-mobile-list { display: block; overflow-x: hidden; }
  .kanban-toolbar {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    overflow-x: hidden;
  }
  .kanban-toolbar .el-input { max-width: 100% !important; }
  .kanban-filters {
    overflow-x: auto;
    flex-wrap: nowrap;
    padding-bottom: 4px;
    -webkit-overflow-scrolling: touch;
  }
  .kanban-filters .el-check-tag { flex-shrink: 0; }
  .kanban-card { word-break: break-all; }
}
</style>
