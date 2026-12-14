<template>
  <div class="page-container" style="animation: fadeIn 0.25s ease">
    <!-- Greeting -->
    <div class="greeting-bar">
      <div class="greeting-text">
        <h3>{{ greetingText }}，{{ displayName }} <span class="wave">👋</span></h3>
        <p>{{ greetingLine }}</p>
      </div>
      <div class="greeting-date">📅 {{ fullDateText }}</div>
    </div>

    <!-- 移动端的陪伴条（桌面在侧边栏） -->
    <div class="companion-mobile">
      <span>🔥 连续记录 <strong>{{ motivation.streak }}</strong> 天</span>
      <span>🏡 归途已陪你 {{ motivation.daysTogether }} 天</span>
      <span>{{ motivation.recordedToday ? '🌿 今天已记录' : '🌱 今天还没记录' }}</span>
    </div>

    <!-- Empty state for new users -->
    <div v-if="appStore.applications.length === 0" class="card empty-state">
      <div class="empty-illustration">🧳</div>
      <h3>慢慢来，好的机会值得等待</h3>
      <p>
        回家找工作这件事，本来就不容易。<br>
        先记下第一个机会吧——只要公司名和岗位名，30 秒就好，<br>
        剩下的都可以之后再补。
      </p>
      <el-button type="primary" size="large" @click="openDrawer">🌱 记录第一个机会</el-button>
      <div class="empty-assurance">记录只保存在你自己的账号里，不会公开，也不会打扰你。</div>
    </div>

    <template v-else>
      <!-- Next Step Card -->
      <div class="next-step-card" v-if="interviewStore.nextInterview">
        <div class="next-step-accent" :class="countdownState"></div>
        <div class="next-step-body">
          <div class="next-step-left">
            <div class="next-step-label" :class="countdownState">
              <span class="pulse" v-if="countdownState !== 'ended'"></span>
              {{ countdownState === 'ended' ? '刚结束的一场面试' : '下一场面试' }}
            </div>
            <div class="next-step-title">{{ nextInterviewTitle }}</div>
            <div class="next-step-meta">
              📍 {{ interviewStore.nextInterview.location || '地点待确认' }}
              <span v-if="interviewStore.nextInterview.contact_person"> · 👤 {{ interviewStore.nextInterview.contact_person }}</span>
            </div>
            <div class="next-step-prep" v-if="prepTotal">
              准备清单 {{ prepDone }}/{{ prepTotal }}
              <span class="prep-bar"><span class="prep-bar-fill" :style="{ width: prepPercent + '%' }"></span></span>
              <em>{{ prepHint }}</em>
            </div>
          </div>
          <div class="next-step-right">
            <div class="countdown" :class="countdownState">{{ countdownText }}</div>
            <el-button type="primary" size="small" @click="$router.push('/interview')">
              {{ countdownState === 'ended' ? '✍️ 写两句复盘' : '📝 看准备清单' }}
            </el-button>
          </div>
        </div>
      </div>

      <!-- 今天只做一件小事 -->
      <div class="card small-task">
        <div class="small-task-emoji">{{ todayTask.emoji }}</div>
        <div class="small-task-body">
          <div class="small-task-label">今天只做一件小事</div>
          <div class="small-task-title">{{ todayTask.title }}</div>
          <div class="small-task-text">{{ todayTask.text }}</div>
        </div>
        <el-button size="small" type="primary" plain @click="onTaskCta">{{ todayTask.cta }} →</el-button>
      </div>

      <!-- Stats -->
      <div class="stats-row">
        <div
          v-for="stat in statCards"
          :key="stat.key"
          class="stat-card"
          :class="'tone-' + stat.tone"
          @click="$router.push(stat.to)"
        >
          <div class="stat-icon">{{ stat.icon }}</div>
          <div class="stat-value">{{ stat.value }}</div>
          <div class="stat-label">{{ stat.label }}</div>
          <div class="stat-hint">{{ stat.hint }}</div>
        </div>
      </div>

      <!-- Bottom Grid -->
      <div class="dashboard-grid">
        <!-- Follow-up list -->
        <div class="card" id="followup-card">
          <div class="card-header">
            <h4 class="section-title">💌 可以轻轻问一句</h4>
            <span class="section-hint">{{ followUpList.length ? `${followUpList.length} 个机会在等回音` : '' }}</span>
          </div>
          <div v-if="followUpList.length === 0" class="card-empty-hint">
            暂时没有要跟进的，歇一下也很好 🍃
          </div>
          <div
            v-for="app in followUpList"
            :key="app.id"
            class="followup-item"
            :class="{ followed: followedIds.has(app.id) }"
          >
            <div class="followup-info">
              <div class="followup-company">{{ app.company_name }} · {{ app.position }}</div>
              <div class="followup-hint">
                {{ followedIds.has(app.id) ? '✅ 已经问过了，剩下的交给时间' : getFollowUpHint(app) }}
              </div>
            </div>
            <button
              class="followup-btn"
              :class="{ done: followedIds.has(app.id) }"
              :title="followedIds.has(app.id) ? '撤销标记' : '标记为已跟进'"
              @click="toggleFollowup(app)"
            >✓</button>
          </div>
        </div>

        <!-- 7-day timeline -->
        <div class="card">
          <div class="card-header">
            <h4 class="section-title">🗓️ 近 7 天面试日程</h4>
            <router-link class="card-link" to="/interview">全部 →</router-link>
          </div>
          <div v-if="interviewStore.weekInterviews.length === 0" class="card-empty-hint">
            近期没有面试安排。<br>这段时间正好用来准备自己 🌿
          </div>
          <div
            v-for="interview in interviewStore.weekInterviews"
            :key="interview.id"
            class="mini-tl-item"
            :class="{ today: isToday(interview.interview_time), upcoming: isFuture(interview.interview_time) }"
            @click="$router.push('/interview')"
          >
            <div class="mini-tl-dot-col">
              <div class="mini-tl-dot"></div>
              <div class="mini-tl-line"></div>
            </div>
            <div>
              <div class="mini-tl-text">{{ getInterviewLabel(interview) }}</div>
              <div class="mini-tl-time">{{ formatTime(interview.interview_time) }} · {{ interview.location || '地点待确认' }}</div>
            </div>
            <div class="mini-tl-tag">{{ relativeDay(interview.interview_time) }}</div>
          </div>
        </div>
      </div>

    </template>
  </div>
</template>

<script setup>
import { ref, computed, inject, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useApplicationStore, needsAttention } from '../stores/applications'
import { useInterviewStore } from '../stores/interviews'
import { useMotivationStore } from '../stores/motivation'
import dayjs from 'dayjs'

const router = useRouter()
const authStore = useAuthStore()
const appStore = useApplicationStore()
const interviewStore = useInterviewStore()
const motivation = useMotivationStore()
const openDrawer = inject('openApplicationDrawer', () => router.push('/kanban'))

const FOLLOWED_KEY = 'guitu_followed_ids'
const followedIds = ref(new Set(JSON.parse(localStorage.getItem(FOLLOWED_KEY) || '[]')))
let countdownTimer = null
const now = ref(dayjs())

onMounted(() => {
  appStore.fetchAll()
  interviewStore.fetchAll()
  countdownTimer = setInterval(() => { now.value = dayjs() }, 30000)
})
onUnmounted(() => { clearInterval(countdownTimer) })

watch(followedIds, (val) => {
  localStorage.setItem(FOLLOWED_KEY, JSON.stringify([...val]))
}, { deep: true })

const displayName = computed(() => authStore.nickname || '朋友')

// Greeting · 不同时段说不同的话，晚上不催、深夜劝睡
const greetingText = computed(() => {
  const h = now.value.hour()
  if (h < 6) return '夜深了'
  if (h < 11) return '早上好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
})
const greetingLine = computed(() => {
  const h = now.value.hour()
  if (h < 6) return '这个点还醒着，辛苦了。看完这一眼就去睡吧，明天再战。'
  if (h < 11) return '新的一天，先喝口水。今天只挑一件小事做就好。'
  if (h < 14) return '记得吃午饭。求职是长跑，身体比进度重要。'
  if (h < 18) return '下午容易乏，做一件小事就够了，不用逼自己。'
  return '今天也辛苦了。剩下的交给明天，你已经做得够多了。'
})
const fullDateText = computed(() => {
  const days = ['日','一','二','三','四','五','六']
  return `${now.value.year()}年${now.value.month() + 1}月${now.value.date()}日 · 周${days[now.value.day()]}`
})

// Next interview
function companyOf(interview) {
  const app = appStore.applications.find(a => a.id === interview.application_id)
  return app?.company_name || '这场面试'
}
const nextInterviewTitle = computed(() => {
  const ni = interviewStore.nextInterview
  if (!ni) return ''
  const t = dayjs(ni.interview_time)
  return `${relativeDay(ni.interview_time)} ${t.format('HH:mm')} · ${companyOf(ni)}`
})

const prepList = computed(() => interviewStore.nextInterview?.prep_checklist || [])
const prepTotal = computed(() => prepList.value.length)
const prepDone = computed(() => prepList.value.filter(i => i.done).length)
const prepPercent = computed(() => (prepTotal.value ? Math.round((prepDone.value / prepTotal.value) * 100) : 0))
const prepHint = computed(() => {
  if (!prepTotal.value) return ''
  if (prepDone.value === prepTotal.value) return '全打勾了，稳'
  if (prepDone.value === 0) return '先从最简单的一项开始'
  return '一项一项来，不着急'
})

// Countdown
const countdownState = computed(() => {
  const ni = interviewStore.nextInterview
  if (!ni) return 'ended'
  if (dayjs(ni.interview_time).isBefore(now.value)) return 'ended'
  if (dayjs(ni.interview_time).diff(now.value, 'hour') < 2) return 'soon'
  return 'normal'
})
const countdownText = computed(() => {
  const ni = interviewStore.nextInterview
  if (!ni) return ''
  const target = dayjs(ni.interview_time)
  const diff = target.diff(now.value)
  if (diff <= 0) return '🌿 已经结束啦，去写两句复盘吧'
  const hours = diff / (1000 * 60 * 60)
  if (hours > 24) {
    const days = Math.floor(hours / 24)
    const h = Math.floor(hours % 24)
    return `⏳ 还有 ${days} 天 ${h} 小时，时间很充裕`
  }
  if (hours < 2) {
    const mins = Math.max(1, Math.floor(diff / (1000 * 60)))
    return `🌿 还有 ${mins} 分钟，深呼吸，你可以的`
  }
  const h = Math.floor(hours)
  const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  return `⏳ 还有 ${h} 小时 ${m} 分钟`
})

// Stats · 每张卡都可点，数字下面配一句人话
const weekNew = computed(() =>
  appStore.applications.filter(a => dayjs(a.apply_date).isAfter(dayjs().subtract(7, 'day'))).length
)
const statCards = computed(() => [
  {
    key: 'active', icon: '🌱', tone: 'green', to: '/kanban',
    value: appStore.stats.total - appStore.stats.closed,
    label: '在投机会',
    hint: weekNew.value ? `本周新增 ${weekNew.value} 条，节奏很好` : '都在路上，别急'
  },
  {
    key: 'interview', icon: '🤝', tone: 'amber', to: '/interview',
    value: appStore.stats.interviewing,
    label: '面试中',
    hint: appStore.stats.interviewing ? '有人在等你，好好准备' : '会有的，先积累着'
  },
  {
    key: 'offer', icon: '🎉', tone: 'green', to: '/offer',
    value: appStore.stats.offerCount,
    label: '已拿 Offer',
    hint: appStore.stats.offerCount ? '你的价值被看见了' : '好饭不怕晚'
  },
  {
    key: 'followup', icon: '💌', tone: 'amber', to: '/kanban',
    value: appStore.stats.followUpCount,
    label: '可以跟进',
    hint: '轻轻问一句就好，不吃亏'
  }
])

// Follow-up
const followUpList = computed(() => appStore.applications.filter(needsAttention))
function getFollowUpHint(app) {
  if (app.notes) return app.notes
  const days = dayjs().diff(dayjs(app.apply_date), 'day')
  if (days >= 7) return `投出 ${days} 天了，问一句进度不吃亏`
  if (days >= 3) return `${days} 天前投的，可以轻轻问一句`
  return `刚投 ${days} 天，再给它一点时间`
}
function toggleFollowup(app) {
  const next = new Set(followedIds.value)
  if (next.has(app.id)) {
    next.delete(app.id)
    followedIds.value = next
    return
  }
  next.add(app.id)
  followedIds.value = next
  motivation.logFollowup()
  motivation.celebrateKind('followup')
}

// 今天只做一件小事
const todayTask = computed(() => {
  const pending = followUpList.value.find(a => !followedIds.value.has(a.id))
  if (pending) {
    return {
      emoji: '💌',
      title: `给「${pending.company_name}」发一句问候`,
      text: '问一句不吃亏，最坏也只是没有回复。你已经做了能做的。',
      cta: '去看这条记录', to: '/kanban'
    }
  }
  const ni = interviewStore.nextInterview
  if (ni) {
    const list = ni.prep_checklist || []
    const left = list.filter(i => !i.done).length
    if (left > 0) {
      return {
        emoji: '📝',
        title: `把「${companyOf(ni)}」的准备清单再勾 ${left} 项`,
        text: '勾掉一项，心里就踏实一分。不用一次做完。',
        cta: '去准备清单', to: '/interview'
      }
    }
    return {
      emoji: '🌿',
      title: '清单都打勾了，今天可以松口气',
      text: '面试当天你不需要超常发挥，只要做你自己。',
      cta: '再看看详情', to: '/interview'
    }
  }
  return {
    emoji: '🧩',
    title: '给某个机会补一条信息',
    text: '补上薪资或通勤时间，之后对比 Offer 时会清楚很多。',
    cta: '去投递看板', to: '/kanban'
  }
})
function onTaskCta() {
  if (todayTask.value.to) router.push(todayTask.value.to)
  else openDrawer()
}

// Timeline helpers
function isToday(time) { return dayjs(time).isSame(dayjs(), 'day') }
function isFuture(time) { return dayjs(time).isAfter(dayjs()) }
function relativeDay(time) {
  const t = dayjs(time)
  const diff = t.startOf('day').diff(dayjs().startOf('day'), 'day')
  if (diff === 0) return '今天'
  if (diff === 1) return '明天'
  if (diff === 2) return '后天'
  if (diff === -1) return '昨天'
  if (diff < 0) return '已结束'
  return `${diff} 天后`
}
function getInterviewLabel(interview) {
  return `${companyOf(interview)} · 面试`
}
function formatTime(time) {
  return dayjs(time).format('M月D日 HH:mm')
}
</script>

<style scoped>
.greeting-bar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; }
.greeting-text h3 { font-size: 19px; font-weight: 600; letter-spacing: 0.2px; }
.greeting-text p { color: var(--text-secondary); font-size: 13px; margin-top: 4px; }
.wave { display: inline-block; animation: wave 3.4s ease-in-out infinite; transform-origin: 70% 70%; }
@keyframes wave {
  0%, 88%, 100% { transform: rotate(0deg); }
  91% { transform: rotate(14deg); }
  94% { transform: rotate(-8deg); }
  97% { transform: rotate(10deg); }
}
.greeting-date {
  color: var(--text-secondary); font-size: 12.5px;
  background: var(--card); padding: 6px 14px; border-radius: 20px;
  border: 1px solid var(--border-light); box-shadow: var(--shadow-card);
}

.companion-mobile { display: none; }

.empty-state { padding: 72px 32px; }
.empty-assurance { margin-top: 16px; font-size: 11.5px; color: var(--text-light); }

.card-empty-hint { color: var(--text-light); font-size: 12.5px; padding: 22px 0; text-align: center; line-height: 1.9; }
.card-link { font-size: 12px; color: var(--primary); text-decoration: none; font-weight: 500; }
.card-link:hover { text-decoration: underline; }

/* 下一场面试 */
.next-step-card {
  background: var(--card-grad); background-color: var(--card);
  border-radius: var(--radius-lg); margin-bottom: 16px;
  box-shadow: var(--shadow); border: 1px solid var(--border-light);
  display: flex; overflow: hidden;
}
.next-step-accent { width: 6px; background: var(--primary-grad); flex-shrink: 0; }
.next-step-accent.soon { background: var(--accent-grad); }
.next-step-accent.ended { background: var(--border); }
.next-step-body { flex: 1; padding: 20px 26px; display: flex; align-items: center; justify-content: space-between; gap: 20px; }
.next-step-left { flex: 1; }
.next-step-label {
  font-size: 11px; color: var(--primary-dark); font-weight: 600;
  letter-spacing: 0.6px; margin-bottom: 6px;
  display: flex; align-items: center; gap: 6px;
}
.next-step-label.soon { color: var(--accent-dark); }
.next-step-label.ended { color: var(--text-light); }
.pulse { width: 6px; height: 6px; background: var(--primary); border-radius: 50%; animation: pulse 2.4s infinite; }
.next-step-title { font-size: 18px; font-weight: 700; margin-bottom: 5px; }
.next-step-meta { font-size: 12.5px; color: var(--text-secondary); }
.next-step-prep {
  display: flex; align-items: center; gap: 8px;
  margin-top: 10px; font-size: 11.5px; color: var(--text-secondary);
}
.next-step-prep em { font-style: normal; color: var(--text-light); }
.prep-bar { width: 90px; height: 5px; border-radius: 5px; background: var(--border-light); overflow: hidden; }
.prep-bar-fill { display: block; height: 100%; background: var(--primary-grad); border-radius: 5px; transition: width 0.5s ease; }
.next-step-right { display: flex; flex-direction: column; align-items: flex-end; gap: 10px; flex-shrink: 0; }
.countdown { padding: 7px 15px; border-radius: 20px; font-size: 12.5px; font-weight: 600; transition: var(--transition); white-space: nowrap; }
.countdown.normal { background: var(--primary-light); color: var(--primary-dark); }
.countdown.soon { background: var(--accent-light); color: var(--accent-dark); animation: breathe 2.4s infinite; }
.countdown.ended { background: var(--border-light); color: var(--text-secondary); }

/* 今天只做一件小事 */
.small-task {
  display: flex; align-items: center; gap: 16px;
  padding: 16px 20px; margin-bottom: 16px;
  background: linear-gradient(120deg, var(--accent-light), var(--card) 62%);
  border-color: var(--accent-light);
}
.small-task-emoji { font-size: 28px; flex-shrink: 0; }
.small-task-body { flex: 1; }
.small-task-label { font-size: 10.5px; letter-spacing: 1px; color: var(--accent-dark); font-weight: 600; }
.small-task-title { font-size: 14.5px; font-weight: 600; margin: 3px 0 2px; }
.small-task-text { font-size: 12px; color: var(--text-secondary); }

/* 统计卡 */
.stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 18px; }
.stat-card {
  background: var(--card-grad); background-color: var(--card);
  border-radius: var(--radius); padding: 18px 20px;
  box-shadow: var(--shadow); border: 1px solid var(--border-light);
  transition: var(--transition); cursor: pointer; position: relative; overflow: hidden;
}
.stat-card::after {
  content: ''; position: absolute; right: -22px; top: -22px;
  width: 76px; height: 76px; border-radius: 50%;
  background: var(--primary-light); opacity: 0.55; transition: var(--transition);
}
.stat-card.tone-amber::after { background: var(--accent-light); }
.stat-card:hover { box-shadow: var(--shadow-hover); transform: translateY(-2px); }
.stat-card:hover::after { transform: scale(1.25); }
.stat-icon { position: relative; font-size: 20px; margin-bottom: 10px; }
.stat-value { position: relative; font-size: 28px; font-weight: 700; line-height: 1; color: var(--text); }
.stat-label { position: relative; color: var(--text-secondary); font-size: 12px; margin-top: 4px; }
.stat-hint { position: relative; color: var(--text-light); font-size: 10.5px; margin-top: 6px; line-height: 1.5; }

.dashboard-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
.card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }

.followup-item { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--border-light); transition: var(--transition); }
.followup-item:last-child { border-bottom: none; }
.followup-info { flex: 1; min-width: 0; }
.followup-company { font-size: 13.5px; font-weight: 600; }
.followup-hint { font-size: 12px; color: var(--text-secondary); margin-top: 3px; transition: var(--transition); }
.followup-btn {
  width: 32px; height: 32px; border-radius: 50%;
  border: 2px solid var(--border); display: flex; align-items: center; justify-content: center;
  cursor: pointer; transition: var(--transition); background: transparent;
  color: var(--text-light); font-size: 14px; flex-shrink: 0;
}
.followup-btn:hover { border-color: var(--primary); color: var(--primary); transform: scale(1.08); }
.followup-btn.done { background: var(--primary-grad); border-color: transparent; color: #fff; animation: popIn 0.35s ease; }
.followup-item.followed .followup-hint { color: var(--text-light); }
.followup-item.followed .followup-company { color: var(--text-secondary); }

.mini-tl-item { display: flex; gap: 14px; padding: 11px 6px; align-items: center; border-radius: var(--radius-sm); cursor: pointer; transition: var(--transition); }
.mini-tl-item:hover { background: var(--bg); }
.mini-tl-item > div:nth-child(2) { flex: 1; }
.mini-tl-dot-col { display: flex; flex-direction: column; align-items: center; width: 12px; flex-shrink: 0; padding-top: 4px; align-self: stretch; }
.mini-tl-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--border); flex-shrink: 0; z-index: 1; }
.mini-tl-line { width: 2px; flex: 1; background: var(--border-light); margin-top: 4px; }
.mini-tl-item:last-child .mini-tl-line { display: none; }
.mini-tl-item.today .mini-tl-dot { background: var(--accent); box-shadow: 0 0 10px rgba(232,164,92,0.45); }
.mini-tl-item.upcoming .mini-tl-dot { background: var(--primary); }
.mini-tl-item.today .mini-tl-text { color: var(--accent-dark); font-weight: 600; }
.mini-tl-text { font-size: 13px; }
.mini-tl-time { font-size: 11px; color: var(--text-light); margin-top: 2px; }
.mini-tl-tag { font-size: 10.5px; color: var(--text-light); background: var(--border-light); padding: 2px 8px; border-radius: 20px; flex-shrink: 0; }
.mini-tl-item.today .mini-tl-tag { background: var(--accent-light); color: var(--accent-dark); font-weight: 600; }

@media (max-width: 768px) {
  .greeting-bar { flex-direction: column; align-items: flex-start; gap: 10px; }
  .companion-mobile {
    display: flex; flex-wrap: wrap; gap: 6px 14px;
    margin-bottom: 16px; padding: 10px 14px;
    background: var(--card); border: 1px solid var(--border-light);
    border-radius: var(--radius-sm); font-size: 11.5px; color: var(--text-secondary);
  }
  .companion-mobile strong { color: var(--primary-dark); }
  .next-step-body { flex-direction: column; gap: 16px; align-items: flex-start; }
  .next-step-right { flex-direction: row; width: 100%; justify-content: space-between; align-items: center; }
  .stats-row { grid-template-columns: repeat(2, 1fr); gap: 10px; }
  .dashboard-grid { grid-template-columns: 1fr; }
  .small-task { flex-wrap: wrap; }
  .small-task > .el-button { width: 100%; }
}
</style>
