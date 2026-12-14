<template>
  <div class="app-layout">
    <!-- Sidebar (Desktop) -->
    <nav class="sidebar">
      <div class="sidebar-brand">
        <h1><span class="brand-dot"></span> 归途</h1>
        <span>慢慢来，好的机会值得等待</span>
      </div>

      <div class="sidebar-nav">
        <div class="nav-section-label">主导航</div>
        <router-link
          v-for="item in navItems"
          :key="item.path"
          :to="item.path"
          class="nav-item"
          :class="{ active: isActive(item.path) }"
        >
          <span class="icon">{{ item.icon }}</span>
          <span>{{ item.label }}</span>
          <span v-if="item.badge" class="nav-badge" :class="{ urgent: item.badgeUrgent }">
            {{ item.badge }}
          </span>
        </router-link>
      </div>

      <!-- 陪伴感：不是打卡压力，是"我们一起走了多久" -->
      <div class="sidebar-companion">
        <div class="companion-line">
          <span>🔥</span>
          <span>连续记录 <strong>{{ motivation.streak }}</strong> 天</span>
        </div>
        <div class="companion-line soft">
          <span>🏡</span>
          <span>归途已陪你 {{ motivation.daysTogether }} 天</span>
        </div>
        <div class="companion-progress">
          <div class="companion-progress-fill" :style="{ width: progressWidth }"></div>
        </div>
        <div class="companion-hint">{{ companionHint }}</div>
      </div>

      <div class="sidebar-footer">
        <div class="user-info">
          <div class="user-avatar">{{ displayName[0] }}</div>
          <div>
            <div class="user-name">{{ displayName }}</div>
            <div class="user-status">{{ authStore.isGuest ? '访客模式 · 数据在本机' : '已登录 · 云端同步' }}</div>
          </div>
        </div>
        <div v-if="authStore.isGuest" class="guest-upgrade-hint">
          <router-link to="/register">注册后换设备也不会丢 →</router-link>
        </div>
      </div>
    </nav>

    <!-- Main Content -->
    <div class="main-content">
      <header class="topbar">
        <div class="topbar-left">
          <h2>{{ currentPageTitle }}</h2>
          <p>{{ currentPageSubtitle }}</p>
        </div>
        <div class="topbar-actions">
          <div class="today-chip" :title="motivation.recordedToday ? '今天已经记录过了' : '今天还没有记录，随手记一条吧'">
            {{ motivation.recordedToday ? '🌿 今天已记录' : '🌱 今天还没记录' }}
          </div>
          <button class="btn-icon" @click="toggleTheme" :title="isDark ? '切换到白天' : '切换到夜晚'">
            {{ isDark ? '☀️' : '🌙' }}
          </button>
          <el-button type="primary" size="small" @click="showDrawer = true">
            {{ fabLabel }}
          </el-button>
        </div>
      </header>

      <router-view />
    </div>

    <!-- Mobile TabBar -->
    <div class="mobile-tabbar">
      <div class="mobile-tabbar-inner">
        <button
          v-for="item in navItems"
          :key="'m-' + item.path"
          class="tabbar-item"
          :class="{ active: isActive(item.path) }"
          @click="$router.push(item.path)"
        >
          <span class="tab-icon">{{ item.icon }}</span>
          <span class="tab-label">{{ item.shortLabel }}</span>
          <span v-if="item.badgeUrgent" class="tab-dot urgent"></span>
        </button>
        <button class="tabbar-fab" @click="showDrawer = true" title="记一个机会">＋</button>
      </div>
    </div>

    <!-- Application Drawer -->
    <ApplicationDrawer v-model="showDrawer" />

    <!-- 情绪反馈层：轻提示 / 徽章庆祝 -->
    <CelebrationOverlay />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, provide } from 'vue'
import { useRoute } from 'vue-router'
import dayjs from 'dayjs'
import { useAuthStore } from '../stores/auth'
import { useApplicationStore } from '../stores/applications'
import { useInterviewStore } from '../stores/interviews'
import { useMotivationStore } from '../stores/motivation'
import { isDark, toggleTheme } from '../composables/theme'
import ApplicationDrawer from '../components/ApplicationDrawer.vue'
import CelebrationOverlay from '../components/CelebrationOverlay.vue'

const route = useRoute()
const authStore = useAuthStore()
const appStore = useApplicationStore()
const interviewStore = useInterviewStore()
const motivation = useMotivationStore()

const showDrawer = ref(false)

// 任意页面都能唤起"记一个机会"，减少操作层级
provide('openApplicationDrawer', () => { showDrawer.value = true })

const displayName = computed(() => authStore.nickname || '朋友')

// 角标去焦虑化：只有"今天真的要去做的事"才用主色高亮
const hasTodayInterview = computed(() =>
  interviewStore.interviews.some(i =>
    dayjs(i.interview_time).isSame(dayjs(), 'day') && dayjs(i.interview_time).isAfter(dayjs())
  )
)

const navItems = computed(() => [
  { path: '/', label: '求职总览', shortLabel: '总览', icon: '🌤️' },
  { path: '/kanban', label: '投递看板', shortLabel: '投递', icon: '📮', badge: appStore.stats.total || null },
  { path: '/interview', label: '面试中心', shortLabel: '面试', icon: '🤝', badge: interviewStore.upcomingInterviews.length || null, badgeUrgent: hasTodayInterview.value },
  { path: '/offer', label: 'Offer 对比', shortLabel: 'Offer', icon: '🧭' },
  { path: '/settings', label: '我的', shortLabel: '我的', icon: '🏡' }
])

const pageMeta = {
  '/': { title: '求职总览', subtitle: '一步一步来，路会自己展开' },
  '/kanban': { title: '投递看板', subtitle: '每一条记录，都是你在为自己争取机会' },
  '/interview': { title: '面试中心', subtitle: '别紧张，你准备得比自己以为的更好' },
  '/offer': { title: 'Offer 对比', subtitle: '没有标准答案，适合你的就是最好的' },
  '/settings': { title: '我的', subtitle: '你的数据和足迹，都只属于你' }
}

const currentPageTitle = computed(() => pageMeta[route.path]?.title || '归途')
const currentPageSubtitle = computed(() => pageMeta[route.path]?.subtitle || '')

const fabLabels = {
  '/': '＋ 记一笔进展',
  '/kanban': '＋ 记一个机会',
  '/interview': '＋ 记一场面试',
  '/offer': '＋ 添加 Offer',
  '/settings': '＋ 记一个机会'
}
const fabLabel = computed(() => fabLabels[route.path] || '＋ 记一个机会')

const progressWidth = computed(() => {
  const next = [3, 7, 14, 30].find(n => motivation.streak < n) || 30
  return `${Math.min(100, Math.round((motivation.streak / next) * 100))}%`
})
const companionHint = computed(() => {
  if (motivation.recordedToday) return '今天已经记下啦，可以休息了'
  if (motivation.streak > 0) return '随手记一条，就把今天接上了'
  return '记一条，就是今天的开始'
})

function isActive(path) {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

onMounted(async () => {
  motivation.load()
  await Promise.all([appStore.fetchAll(), interviewStore.fetchAll()])
  motivation.syncBadges()
})

// 数据变化时结算徽章（新点亮的会弹出庆祝）
watch(
  () => [
    appStore.applications.length,
    appStore.applications.filter(a => a.has_offer).length,
    appStore.applications.filter(a => a.status !== 'closed').length,
    interviewStore.interviews.length,
    interviewStore.interviews.filter(i => i.review_notes || i.review_rating).length,
    motivation.followups,
    motivation.streak
  ],
  () => { motivation.syncBadges() }
)
</script>

<style scoped>
.app-layout {
  display: flex;
  min-height: 100vh;
}

/* Sidebar */
.sidebar {
  width: 224px;
  min-height: 100vh;
  background: var(--sidebar-grad);
  background-color: var(--sidebar-bg);
  padding: 24px 0 16px;
  display: flex;
  flex-direction: column;
  position: fixed;
  left: 0; top: 0; bottom: 0;
  z-index: 100;
}
.sidebar-brand {
  padding: 0 20px 20px;
  border-bottom: 1px solid rgba(255,255,255,0.07);
  margin-bottom: 10px;
}
.sidebar-brand h1 {
  color: #F3EFE7; font-size: 19px; font-weight: 700;
  display: flex; align-items: center; gap: 8px; letter-spacing: 1px;
}
.brand-dot {
  width: 8px; height: 8px;
  background: var(--primary-bright); border-radius: 50%;
  box-shadow: 0 0 10px rgba(99,195,164,0.7);
  animation: breathe 3.6s ease-in-out infinite;
}
.sidebar-brand span {
  color: var(--sidebar-text); font-size: 11px;
  display: block; margin-top: 7px; letter-spacing: 0.2px;
}
.sidebar-nav { padding: 8px 10px; }
.nav-section-label {
  font-size: 10px; color: rgba(255,255,255,0.26);
  text-transform: uppercase; letter-spacing: 1.2px;
  padding: 12px 12px 6px; font-weight: 600;
}
.nav-item {
  display: flex; align-items: center; gap: 11px;
  padding: 10px 14px; border-radius: var(--radius-sm);
  color: var(--sidebar-text); cursor: pointer;
  transition: var(--transition); margin-bottom: 2px;
  font-size: 13.5px; text-decoration: none;
}
.nav-item:hover { background: var(--sidebar-hover); color: #E8E3D9; transform: translateX(2px); }
.nav-item.active {
  background: var(--primary-grad); color: #fff; font-weight: 600;
  box-shadow: 0 3px 12px rgba(61,156,129,0.32);
}
.nav-item .icon { width: 20px; text-align: center; font-size: 15px; flex-shrink: 0; }
.nav-badge {
  margin-left: auto;
  background: rgba(255,255,255,0.1);
  color: var(--sidebar-text);
  font-size: 10px; padding: 2px 7px;
  border-radius: 10px; font-weight: 500;
}
.nav-badge.urgent { background: var(--accent); color: #3A2E1E; font-weight: 600; }
.nav-item.active .nav-badge { background: rgba(255,255,255,0.28); color: #fff; }

/* 陪伴卡 */
.sidebar-companion {
  margin: auto 12px 12px;
  padding: 13px 14px;
  background: rgba(255,255,255,0.045);
  border: 1px solid rgba(255,255,255,0.06);
  border-radius: var(--radius-sm);
}
.companion-line {
  display: flex; align-items: center; gap: 7px;
  font-size: 12px; color: #DCD6C9;
}
.companion-line.soft { color: var(--sidebar-text); font-size: 11px; margin-top: 3px; }
.companion-line strong { color: var(--primary-bright); font-size: 14px; }
.companion-progress {
  height: 4px; border-radius: 4px; margin: 10px 0 7px;
  background: rgba(255,255,255,0.09); overflow: hidden;
}
.companion-progress-fill {
  height: 100%; border-radius: 4px;
  background: var(--primary-grad);
  transition: width 0.6s ease;
}
.companion-hint { font-size: 10.5px; color: rgba(255,255,255,0.4); line-height: 1.5; }

.sidebar-footer {
  padding: 14px 16px 0;
  border-top: 1px solid rgba(255,255,255,0.07);
}
.user-info { display: flex; align-items: center; gap: 10px; }
.user-avatar {
  width: 36px; height: 36px; border-radius: 50%;
  background: var(--primary-grad);
  display: flex; align-items: center; justify-content: center;
  color: #fff; font-size: 14px; font-weight: 600;
  box-shadow: 0 2px 10px rgba(61,156,129,0.35);
}
.user-name { color: #E8E3D9; font-size: 13px; font-weight: 500; }
.user-status { color: var(--sidebar-text); font-size: 10.5px; }
.guest-upgrade-hint { margin-top: 8px; }
.guest-upgrade-hint a { color: var(--primary-bright); font-size: 11px; text-decoration: none; }
.guest-upgrade-hint a:hover { text-decoration: underline; }

/* Main */
.main-content {
  margin-left: 224px; flex: 1; min-height: 100vh;
  transition: margin-left 0.3s ease;
}

/* Topbar */
.topbar {
  background: rgba(255,255,255,0.86);
  backdrop-filter: blur(8px);
  padding: 13px 32px;
  display: flex; align-items: center; justify-content: space-between;
  border-bottom: 1px solid var(--border-light);
  position: sticky; top: 0; z-index: 50;
  transition: background-color 0.3s ease;
}
[data-theme="dark"] .topbar { background: rgba(33,38,36,0.86); }
.topbar-left h2 { font-size: 17px; font-weight: 600; letter-spacing: 0.2px; }
.topbar-left p { color: var(--text-secondary); font-size: 12px; margin-top: 2px; }
.topbar-actions { display: flex; gap: 8px; align-items: center; }
.today-chip {
  font-size: 11.5px; color: var(--text-secondary);
  background: var(--primary-light); border: 1px solid var(--primary-muted);
  padding: 5px 11px; border-radius: 20px; white-space: nowrap;
}
.btn-icon {
  width: 36px; height: 36px; padding: 0;
  display: flex; align-items: center; justify-content: center;
  border-radius: var(--radius-sm); background: var(--card);
  border: 1px solid var(--border); cursor: pointer;
  color: var(--text-secondary); transition: var(--transition); font-size: 16px;
}
.btn-icon:hover { border-color: var(--primary); color: var(--primary); transform: translateY(-1px); }

/* Mobile TabBar */
.mobile-tabbar {
  display: none;
  position: fixed; bottom: 0; left: 0; right: 0;
  background: rgba(255,255,255,0.94);
  backdrop-filter: blur(10px);
  border-top: 1px solid var(--border);
  z-index: 100; padding: 6px 0 env(safe-area-inset-bottom, 6px);
}
[data-theme="dark"] .mobile-tabbar { background: rgba(33,38,36,0.94); }
.mobile-tabbar-inner {
  display: flex; justify-content: space-around; align-items: center;
}
.tabbar-item {
  display: flex; flex-direction: column; align-items: center; gap: 2px;
  padding: 6px 10px; cursor: pointer; transition: var(--transition);
  color: var(--text-light); font-size: 10px; border: none; background: none;
  font-family: inherit; position: relative;
}
.tabbar-item.active { color: var(--primary); }
.tabbar-item.active .tab-icon { transform: translateY(-1px) scale(1.08); }
.tabbar-item .tab-icon { font-size: 20px; transition: var(--transition); }
.tabbar-item .tab-dot {
  position: absolute; top: 4px; right: 4px;
  width: 6px; height: 6px; border-radius: 50%;
  background: var(--accent);
}
.tabbar-item .tab-dot.urgent { background: var(--accent); animation: breathe 1.8s infinite; }
.tabbar-fab {
  width: 44px; height: 44px; border-radius: 50%;
  border: none; background: var(--primary-grad); color: #fff;
  font-size: 24px; line-height: 1; cursor: pointer;
  box-shadow: 0 4px 16px rgba(61,156,129,0.4);
  margin-bottom: 22px; transition: var(--transition);
}
.tabbar-fab:hover { transform: scale(1.06); }

@media (max-width: 768px) {
  .sidebar { display: none; }
  .main-content { margin-left: 0; overflow-x: hidden; }
  .mobile-tabbar { display: block; }
  .topbar { padding: 12px 16px; }
  .today-chip { display: none; }
}
</style>
