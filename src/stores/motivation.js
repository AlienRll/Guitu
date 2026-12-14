import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import dayjs from 'dayjs'
import { useApplicationStore } from './applications'
import { useInterviewStore } from './interviews'

const STORAGE_KEY = 'guitu_motivation'

/* 鼓励语库：不喊口号、不制造压力，只说"你已经在做了" */
export const ENCOURAGEMENTS = {
  record: [
    '又记下一条，你的机会清单在慢慢变长 🌱',
    '30 秒的记录，换一次不慌乱的面试',
    '你不是在等机会，你是在为自己开路',
    '写下来了，就不会忘了，也不会慌了',
    '每一条记录，都是你认真对待自己的证据'
  ],
  followup: [
    '已经跟进啦，剩下的交给时间 🍃',
    '你做了你能做的，这就够了',
    '轻轻问一句，机会常常就是这样来的'
  ],
  move: [
    '又往前走了一步 🚶',
    '进度更新了，这是看得见的成长',
    '状态变了，你也在往前'
  ],
  interview: [
    '记下来了，接下来只需要好好准备 🤝',
    '面试不是考试，是一次互相认识'
  ],
  checklist: [
    '全部准备好了，你比大多数人更有底 💪',
    '清单打完了，剩下的交给现场的你自己'
  ],
  review: [
    '写下来，这一场就没有白走',
    '复盘是最安静的成长'
  ],
  offer: [
    '恭喜！这是你应得的 🎉',
    '有人看见了你的价值，你也应该看见自己的'
  ],
  gentle: [
    '慢慢来，好的机会值得等待',
    '今天也辛苦了，喝口水再继续',
    '一步一步走，路会自己展开'
  ]
}

/* 成就徽章：条件全部来自用户真实记录，不给虚的 */
export const BADGES = [
  { id: 'first_record', emoji: '🌱', name: '第一步', desc: '记录下第 1 个机会', hint: '万事开头难，你已经开了', check: c => c.total >= 1 },
  { id: 'five_records', emoji: '📮', name: '稳步投递', desc: '累计记录 5 个机会', hint: '节奏比速度重要', check: c => c.total >= 5 },
  { id: 'twenty_records', emoji: '🏔️', name: '二十个机会', desc: '累计记录 20 个机会', hint: '你为自己铺了很长一条路', check: c => c.total >= 20 },
  { id: 'active_pace', emoji: '🏡', name: '归途在望', desc: '同时在投 8 个以上机会', hint: '手里有牌，心里不慌', check: c => c.active >= 8 },
  { id: 'first_interview', emoji: '🤝', name: '初次见面', desc: '记录第 1 场面试', hint: '有人想认识你了', check: c => c.interviews >= 1 },
  { id: 'first_review', emoji: '✍️', name: '复盘达人', desc: '完成 1 次面试复盘', hint: '写下来的经验才是你的', check: c => c.reviews >= 1 },
  { id: 'followup_three', emoji: '📌', name: '有始有终', desc: '完成 3 次跟进', hint: '主动的人运气不会太差', check: c => c.followups >= 3 },
  { id: 'first_offer', emoji: '🎉', name: '收获 Offer', desc: '拿到第 1 个 Offer', hint: '这一路没有白走', check: c => c.offers >= 1 },
  { id: 'streak_three', emoji: '🔥', name: '连续 3 天', desc: '连续 3 天有记录', hint: '习惯正在长成', check: c => c.streak >= 3 },
  { id: 'streak_seven', emoji: '🌟', name: '连续 7 天', desc: '连续 7 天有记录', hint: '一周的坚持，很了不起', check: c => c.streak >= 7 }
]

export const useMotivationStore = defineStore('motivation', () => {
  const activityDates = ref([])   // ['2026-12-11', ...] 有记录行为的日子
  const startedAt = ref(null)     // 第一次使用归途的日子
  const followups = ref(0)        // 累计完成跟进次数
  const unlocked = ref({})        // { badgeId: '2026-12-11' }
  const initialized = ref(false)  // 是否已经做过首次静默结算
  const queue = ref([])           // 待展示的庆祝

  const today = () => dayjs().format('YYYY-MM-DD')

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
      if (saved) {
        activityDates.value = saved.activityDates || []
        startedAt.value = saved.startedAt || null
        followups.value = saved.followups || 0
        unlocked.value = saved.unlocked || {}
        initialized.value = !!saved.initialized
      }
    } catch (e) {
      // 本地数据损坏时重新开始，不影响主功能
    }
  }

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      activityDates: activityDates.value,
      startedAt: startedAt.value,
      followups: followups.value,
      unlocked: unlocked.value,
      initialized: initialized.value
    }))
  }

  /* 连续记录天数：今天没记不算断，从昨天往回数（不给用户"断签焦虑"） */
  const streak = computed(() => {
    const set = new Set(activityDates.value)
    let cursor = dayjs()
    if (!set.has(cursor.format('YYYY-MM-DD'))) cursor = cursor.subtract(1, 'day')
    let count = 0
    while (set.has(cursor.format('YYYY-MM-DD'))) {
      count++
      cursor = cursor.subtract(1, 'day')
    }
    return count
  })

  const recordedToday = computed(() => new Set(activityDates.value).has(today()))
  const daysTogether = computed(() => (startedAt.value ? dayjs().diff(dayjs(startedAt.value), 'day') + 1 : 0))
  const totalRecordDays = computed(() => activityDates.value.length)
  const badgeCount = computed(() => Object.keys(unlocked.value).length)

  function logActivity() {
    if (!startedAt.value) startedAt.value = today()
    if (!new Set(activityDates.value).has(today())) {
      activityDates.value = [...activityDates.value, today()]
    }
    persist()
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)]
  }

  /* tone: 'soft' = 底部轻提示（高频操作），'full' = 全屏庆祝（里程碑/徽章） */
  function celebrate(item = {}) {
    logActivity()
    queue.value.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tone: 'soft',
      emoji: '💚',
      title: '',
      text: pick(ENCOURAGEMENTS.gentle),
      cta: '好，继续',
      ...item
    })
  }

  function celebrateKind(kind, extra = {}) {
    celebrate({ text: pick(ENCOURAGEMENTS[kind] || ENCOURAGEMENTS.gentle), ...extra })
  }

  function closeCurrent() {
    queue.value.shift()
  }

  const current = computed(() => queue.value[0] || null)

  function logFollowup() {
    followups.value += 1
    logActivity()
  }

  /* 汇总真实数据，作为徽章判定依据 */
  function buildContext() {
    const appStore = useApplicationStore()
    const interviewStore = useInterviewStore()
    return {
      total: appStore.applications.length,
      active: appStore.applications.filter(a => a.status !== 'closed').length,
      offers: appStore.applications.filter(a => a.has_offer).length,
      interviews: interviewStore.interviews.length,
      reviews: interviewStore.interviews.filter(i => i.review_notes || i.review_rating).length,
      followups: followups.value,
      streak: streak.value
    }
  }

  /* 结算徽章。silent=true 时只解锁不庆祝 */
  function syncBadges({ silent = false } = {}) {
    const ctx = buildContext()
    const newly = []
    for (const badge of BADGES) {
      if (!unlocked.value[badge.id] && badge.check(ctx)) {
        unlocked.value = { ...unlocked.value, [badge.id]: today() }
        newly.push(badge)
      }
    }

    const firstRun = !initialized.value
    if (firstRun) initialized.value = true
    if (newly.length || firstRun) persist()
    if (silent || !newly.length) return []

    // 第一次进来就发现一堆既有成就：合并成一句"欢迎回来"，不连着弹十几个窗
    if (firstRun && newly.length >= 3) {
      celebrate({
        tone: 'full',
        emoji: '🎖️',
        title: '欢迎回来',
        text: `翻看你已有的记录，一次性点亮了 ${newly.length} 枚徽章。原来你已经走了这么远。`,
        cta: '谢谢你，继续 💚'
      })
      return newly
    }

    newly.forEach((badge, i) => {
      setTimeout(() => {
        celebrate({
          tone: 'full',
          emoji: badge.emoji,
          title: `点亮徽章 · ${badge.name}`,
          text: `${badge.desc} —— ${badge.hint}`,
          cta: '收下这份肯定 💚'
        })
      }, i * 900)
    })
    return newly
  }

  const badges = computed(() =>
    BADGES.map(b => ({ ...b, unlockedAt: unlocked.value[b.id] || null }))
  )

  function reset() {
    activityDates.value = []
    startedAt.value = null
    followups.value = 0
    unlocked.value = {}
    initialized.value = false
    persist()
  }

  return {
    activityDates, startedAt, followups, unlocked, queue,
    streak, recordedToday, daysTogether, totalRecordDays, badgeCount, badges, current,
    load, logActivity, logFollowup, celebrate, celebrateKind, closeCurrent,
    syncBadges, buildContext, reset, pick
  }
})
