<template>
  <div class="page-container" style="animation: fadeIn 0.25s ease">
    <div class="settings-wrap">
      <!-- 称呼 -->
      <div class="card settings-card">
        <div class="settings-head">
          <div class="section-title">🏡 怎么称呼你</div>
          <span class="section-hint">会显示在首页的问候里</span>
        </div>
        <div class="nickname-row">
          <div class="user-avatar">{{ authStore.nickname[0] }}</div>
          <el-input
            v-if="authStore.isGuest"
            v-model="nicknameInput"
            placeholder="写个你想被叫的名字，比如：琳琳"
            maxlength="12"
            style="max-width: 260px"
            @change="saveNickname"
          />
          <div v-else class="nickname-fixed">
            <div class="nickname-name">{{ authStore.nickname }}</div>
            <div class="nickname-mail">{{ authStore.user?.email }}</div>
          </div>
        </div>
        <p class="settings-hint">
          {{ authStore.isGuest
            ? '现在是访客模式，所有记录都存在这台设备上，刷新不会丢。'
            : '已登录，记录会同步到云端，换设备也还在。' }}
        </p>
      </div>

      <!-- 外观 -->
      <div class="card settings-card">
        <div class="settings-head">
          <div class="section-title">🌗 看着舒服最重要</div>
          <span class="section-hint">晚上用暗色，眼睛不容易累</span>
        </div>
        <div class="theme-row">
          <button class="theme-btn" :class="{ active: !isDark }" @click="setTheme(false)">☀️ 白天</button>
          <button class="theme-btn" :class="{ active: isDark }" @click="setTheme(true)">🌙 夜晚</button>
        </div>
      </div>

      <!-- 成长足迹 -->
      <div class="card settings-card full-width">
        <AchievementWall />
      </div>

      <!-- 数据 -->
      <div class="card settings-card">
        <div class="settings-head">
          <div class="section-title">🗂️ 我的数据</div>
          <span class="section-hint">{{ dataSummary }}</span>
        </div>
        <p class="settings-hint">这些记录只属于你。想留一份备份，随时可以导出。</p>
        <div class="btn-row">
          <el-button @click="exportApps">📥 导出投递记录</el-button>
          <el-button @click="exportInterviews">📥 导出面试记录</el-button>
        </div>
      </div>

      <!-- 云端同步 -->
      <div class="card settings-card upgrade" v-if="authStore.isGuest">
        <div class="settings-head">
          <div class="section-title">☁️ 想换设备也不丢吗</div>
        </div>
        <p class="settings-hint">
          注册之后，记录会同步到云端，手机和电脑都能看到。<br>
          不注册也完全能用，这里不会催你。
        </p>
        <el-button type="primary" @click="$router.push('/register')">去注册 →</el-button>
      </div>

      <!-- 账号 -->
      <div class="card settings-card" v-if="authStore.isLoggedIn && !authStore.isGuest">
        <div class="settings-head">
          <div class="section-title">👋 账号</div>
        </div>
        <el-button type="danger" plain @click="handleLogout">退出登录</el-button>
      </div>

      <p class="about-line">归途 JobTracker · 愿你早日回到想回的地方，做一份不用咬牙坚持的工作。</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useApplicationStore } from '../stores/applications'
import { useInterviewStore } from '../stores/interviews'
import { useMotivationStore } from '../stores/motivation'
import { isDark, setTheme } from '../composables/theme'
import AchievementWall from '../components/AchievementWall.vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'

const authStore = useAuthStore()
const appStore = useApplicationStore()
const interviewStore = useInterviewStore()
const motivation = useMotivationStore()
const router = useRouter()

const nicknameInput = ref(authStore.nickname === '朋友' ? '' : authStore.nickname)

onMounted(() => {
  appStore.fetchAll()
  interviewStore.fetchAll()
})

const dataSummary = computed(() =>
  `${appStore.applications.length} 条投递 · ${interviewStore.interviews.length} 场面试 · ${motivation.badgeCount} 枚徽章`
)

function saveNickname() {
  authStore.setGuestNickname(nicknameInput.value)
  motivation.celebrate({ emoji: '🌿', text: `好，以后就叫你${authStore.nickname}了` })
}

function downloadInterviews() {
  const headers = ['面试时间', '地点', '联系人', '联系电话', '自我评分', '复盘笔记']
  const rows = interviewStore.interviews.map(i => [
    i.interview_time ? dayjs(i.interview_time).format('YYYY-MM-DD HH:mm') : '',
    i.location || '',
    i.contact_person || '',
    i.contact_phone || '',
    i.review_rating || '',
    (i.review_notes || '').replace(/\n/g, ' ')
  ])
  const csv = '\uFEFF' + [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `归途-面试记录-${new Date().toISOString().split('T')[0]}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

function exportApps() {
  if (!appStore.applications.length) return ElMessage.info('还没有投递记录可以导出')
  appStore.exportData()
  motivation.celebrate({ emoji: '📥', text: '导出好了，备份在手心就不慌' })
}

function exportInterviews() {
  if (!interviewStore.interviews.length) return ElMessage.info('还没有面试记录可以导出')
  downloadInterviews()
  motivation.celebrate({ emoji: '📥', text: '面试记录也存好了' })
}

async function handleLogout() {
  await authStore.signOut()
  router.push('/login')
}
</script>

<style scoped>
.settings-wrap {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  align-items: stretch;
}
.settings-wrap > .about-line {
  grid-column: 1 / -1;
}
.settings-wrap > .settings-card.full-width {
  grid-column: 1 / -1;
}
.settings-card { padding: 20px 22px; }
.settings-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
.settings-hint { color: var(--text-secondary); font-size: 12.5px; line-height: 1.85; margin-top: 10px; }

.nickname-row { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.user-avatar {
  width: 44px; height: 44px; border-radius: 50%;
  background: var(--primary-grad); color: #fff;
  display: flex; align-items: center; justify-content: center;
  font-size: 17px; font-weight: 600; flex-shrink: 0;
  box-shadow: 0 3px 12px rgba(61,156,129,0.3);
}
.nickname-name { font-size: 15px; font-weight: 600; }
.nickname-mail { font-size: 12px; color: var(--text-light); }

.theme-row { display: flex; gap: 10px; }
.theme-btn {
  flex: 1; max-width: 160px; padding: 12px;
  border: 1px solid var(--border); border-radius: var(--radius-sm);
  background: var(--card); color: var(--text-secondary);
  font-size: 13px; font-family: inherit; cursor: pointer; transition: var(--transition);
}
.theme-btn:hover { border-color: var(--primary); color: var(--primary-dark); }
.theme-btn.active { background: var(--primary-light); border-color: var(--primary-muted); color: var(--primary-dark); font-weight: 600; }

.btn-row { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 4px; }
.upgrade { background: linear-gradient(135deg, var(--primary-light), var(--card) 60%); }
.about-line { text-align: center; font-size: 11.5px; color: var(--text-light); line-height: 1.9; padding: 6px 0 10px; }

@media (max-width: 768px) {
  .settings-wrap { grid-template-columns: 1fr; }
}
</style>
