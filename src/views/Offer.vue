<template>
  <div class="page-container" style="animation: fadeIn 0.25s ease">
    <!-- 空状态 -->
    <div v-if="offerApps.length === 0" class="card empty-state">
      <div class="empty-illustration">🧭</div>
      <h3>还没有 Offer，也没关系</h3>
      <p>
        好的东西常常来得晚一点。<br>
        等收到 Offer，在看板详情里点「🎉 收到 Offer 了」，它就会出现在这里帮你对比。
      </p>
      <div class="empty-actions">
        <el-button type="primary" size="large" @click="$router.push('/kanban')">去投递看板 →</el-button>
      </div>
    </div>

    <template v-else>
      <p class="offer-intro">
        {{ offerApps.length === 1
          ? '现在只有 1 个 Offer。先看看它合不合你的心意，不用急着答应。'
          : `手上有 ${offerApps.length} 个 Offer，这本身就说明你已经很可以了。慢慢比，不着急。` }}
      </p>

      <!-- Offer cards -->
      <div class="offer-compare" :class="{ single: offerApps.length === 1 }">
        <div
          v-for="app in scoredOffers"
          :key="app.id"
          class="offer-card"
          :class="{ winner: app.id === winnerId }"
        >
          <div class="offer-card-header">
            <div class="offer-company">🏢 {{ app.company_name }}</div>
            <span v-if="app.id === winnerId && scoredOffers.length > 1" class="offer-badge best">⭐ 更契合你现在的偏好</span>
            <span v-else-if="app.id === topSalaryId && scoredOffers.length > 1" class="offer-badge high">💰 给得更多</span>
          </div>
          <div class="offer-salary">{{ app.salary || '薪资待定' }}<span v-if="app.salary"> 元/月</span></div>
          <div class="offer-position">{{ app.position }}{{ app.tags?.length ? ' · ' + app.tags.join(' · ') : '' }}</div>

          <div class="total-score">
            <div class="total-score-num">{{ app.total }}</div>
            <div class="total-score-label">
              契合度得分
              <em>按你下面的权重算的</em>
            </div>
          </div>

          <div class="offer-dimensions">
            <div class="dimension" v-for="dim in app.dims" :key="dim.key">
              <div class="dimension-label">{{ dim.icon }} {{ dim.label }}</div>
              <div class="dimension-value">{{ dim.value }}</div>
              <div class="dimension-sub" :class="dim.tone">{{ dim.note }}</div>
              <div class="dimension-bar">
                <div
                  class="dimension-bar-fill"
                  :style="{ width: dim.score + '%', background: dim.score >= 70 ? 'var(--primary-grad)' : 'var(--accent-grad)' }"
                ></div>
              </div>
            </div>
          </div>

          <div class="offer-fill-hint" v-if="app.missing.length">
            🧩 还没填：{{ app.missing.join('、') }}。补上之后对比会更准。
            <el-button text size="small" type="primary" @click="goEdit(app)">去补一下 →</el-button>
          </div>
        </div>
      </div>

      <!-- Weight sliders -->
      <div class="card weight-section">
        <div class="weight-header">
          <span class="section-title">你现在最在乎什么</span>
          <span class="section-hint">拖动看看，结论会跟着变</span>
        </div>
        <div class="weight-grid">
          <div class="weight-item" v-for="w in weightList" :key="w.key">
            <div class="weight-label">
              <span>{{ w.icon }} {{ w.label }}</span>
              <span class="weight-value">{{ w.value }}%</span>
            </div>
            <el-slider v-model="weights[w.key]" :max="100" :show-tooltip="false" />
            <div class="weight-note">{{ w.note }}</div>
          </div>
        </div>
        <div class="weight-actions">
          <el-button text size="small" @click="resetWeights">↺ 恢复默认</el-button>
          <span class="weight-saved">你的权重会记在这台设备上</span>
        </div>
      </div>

      <!-- Verdict -->
      <div class="card verdict-card">
        <div class="section-title">🫖 归途的一句话</div>
        <div class="summary-verdict">
          <p>{{ verdictText }}</p>
        </div>
        <p class="verdict-foot">
          分数只是把你填的信息整理了一遍。真正的答案，是你想到哪家公司时更愿意早起。
        </p>
      </div>
    </template>
  </div>
</template>

<script setup>
import { reactive, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useApplicationStore } from '../stores/applications'

const router = useRouter()
const appStore = useApplicationStore()
onMounted(() => { appStore.fetchAll() })

const WEIGHT_KEY = 'guitu_offer_weights'
const DEFAULT_WEIGHTS = { income: 60, commute: 70, stability: 55, growth: 45 }

const weights = reactive({ ...DEFAULT_WEIGHTS, ...(JSON.parse(localStorage.getItem(WEIGHT_KEY) || '{}')) })
watch(weights, (val) => localStorage.setItem(WEIGHT_KEY, JSON.stringify(val)), { deep: true })

function resetWeights() {
  Object.assign(weights, DEFAULT_WEIGHTS)
}

const weightList = [
  { key: 'income', label: '收入', icon: '💰', note: '到手多少，最实在' },
  { key: 'commute', label: '通勤', icon: '🚗', note: '每天省下的是自己的时间' },
  { key: 'stability', label: '安稳', icon: '🛡️', note: '双休、五险这些确定性' },
  { key: 'growth', label: '成长', icon: '📈', note: '一两年后能带走什么' }
]

const offerApps = computed(() => appStore.applications.filter(a => a.has_offer))

/* 从文本里把数字捞出来：薪资可能是 "7K" / "6-8K" / "7000" */
function parseSalary(text) {
  if (!text) return null
  const nums = String(text).match(/\d+(\.\d+)?/g)
  if (!nums) return null
  const vals = nums.map(Number).filter(n => n > 0)
  if (!vals.length) return null
  let avg = vals.reduce((a, b) => a + b, 0) / vals.length
  if (avg < 200) avg *= 1000
  return Math.round(avg)
}

/* 通勤可能是 "骑车 15 分钟" / "公交 1 小时" */
function parseCommute(text) {
  if (!text) return null
  const s = String(text)
  const hour = s.match(/(\d+(?:\.\d+)?)\s*(小时|個小时|个小时|h)/)
  if (hour) return Math.round(parseFloat(hour[1]) * 60)
  const min = s.match(/(\d+(?:\.\d+)?)\s*(分钟|分|min)/)
  if (min) return Math.round(parseFloat(min[1]))
  const bare = s.match(/\d+/)
  return bare ? Number(bare[0]) : null
}

const salaryOf = computed(() => offerApps.value.map(a => parseSalary(a.salary)))
const minSalary = computed(() => {
  const vals = salaryOf.value.filter(v => v != null)
  return vals.length ? Math.min(...vals) : 0
})
const maxSalary = computed(() => {
  const vals = salaryOf.value.filter(v => v != null)
  return vals.length ? Math.max(...vals) : 0
})

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n))
}

const scoredOffers = computed(() => {
  const list = offerApps.value.map((app, idx) => {
    const salary = salaryOf.value[idx]
    const commute = parseCommute(app.commute_time)
    const tags = app.tags || []
    const hasRest = tags.includes('双休')
    const hasInsurance = tags.includes('五险一金')

    const incomeScore = salary == null
      ? 50
      : (maxSalary.value === minSalary.value ? 72 : clamp(40 + ((salary - minSalary.value) / (maxSalary.value - minSalary.value)) * 55, 40, 96))
    const commuteScore = commute == null ? 50 : clamp(96 - commute * 0.85, 25, 96)
    const stabilityScore = 45 + (hasRest ? 25 : 0) + (hasInsurance ? 18 : 0) + (app.status === 'closed' ? 4 : 0)
    const growthScore = 55

    const wSum = weights.income + weights.commute + weights.stability + weights.growth || 1
    const total = Math.round(
      (incomeScore * weights.income + commuteScore * weights.commute +
        stabilityScore * weights.stability + growthScore * weights.growth) / wSum
    )

    const missing = []
    if (!app.salary) missing.push('薪资')
    if (!app.commute_time) missing.push('通勤')
    if (!tags.length) missing.push('福利标签')

    return {
      ...app,
      total,
      missing,
      salaryNum: salary,
      commuteNum: commute,
      dims: [
        {
          key: 'income', icon: '💰', label: '收入', score: Math.round(incomeScore),
          value: salary ? `约 ${salary.toLocaleString()} 元/月` : '还没填',
          note: salary ? (salary === maxSalary.value && offerApps.value.length > 1 ? '这几个里给得最多的' : '按你填的薪资算') : '补上薪资才能算准',
          tone: salary && salary === maxSalary.value ? 'positive' : 'neutral'
        },
        {
          key: 'commute', icon: '🚗', label: '通勤', score: Math.round(commuteScore),
          value: app.commute_time || '还没填',
          note: commute == null
            ? '补上通勤时间，能算出每天多睡多久'
            : commute <= 20 ? '很近，每天能多睡一会儿 😊' : commute <= 40 ? '不算远，可以接受' : '有点远，一年下来是不少时间',
          tone: commute == null ? 'neutral' : commute <= 40 ? 'positive' : 'caution'
        },
        {
          key: 'stability', icon: '🛡️', label: '安稳', score: Math.round(stabilityScore),
          value: hasRest ? '双休' : (tags.includes('单休') ? '单休' : '待确认'),
          note: hasInsurance ? (hasRest ? '双休 + 五险一金，确定性够' : '有五险一金') : '福利标签还没打',
          tone: hasRest && hasInsurance ? 'positive' : 'neutral'
        },
        {
          key: 'growth', icon: '📈', label: '成长', score: growthScore,
          value: '待你自己评估',
          note: '这项归途算不出来，只有你知道能学到什么',
          tone: 'neutral'
        }
      ]
    }
  })
  return list
})

const winnerId = computed(() => {
  if (scoredOffers.value.length < 2) return scoredOffers.value[0]?.id || null
  return [...scoredOffers.value].sort((a, b) => b.total - a.total)[0].id
})
const topSalaryId = computed(() => {
  const withSalary = scoredOffers.value.filter(o => o.salaryNum)
  if (!withSalary.length) return null
  return [...withSalary].sort((a, b) => b.salaryNum - a.salaryNum)[0].id
})

const topWeightDim = computed(() => [...weightList].sort((a, b) => weights[b.key] - weights[a.key])[0])

const verdictText = computed(() => {
  const list = scoredOffers.value
  if (!list.length) return ''
  const dim = topWeightDim.value

  if (list.length === 1) {
    const o = list[0]
    const best = [...o.dims].sort((a, b) => b.score - a.score)[0]
    const missingText = o.missing.length ? `如果补上${o.missing.join('、')}，判断会更有底。` : ''
    return `现在只有「${o.company_name}」一个 Offer，契合度 ${o.total} 分，其中「${best.label}」最亮眼。${missingText}不用因为只有一个就急着答应，也不用因为只有一个就否定它——先想清楚它能不能满足你最在乎的「${dim.label}」。`
  }

  const sorted = [...list].sort((a, b) => b.total - a.total)
  const [win, second] = sorted
  const gap = win.total - second.total

  if (gap <= 3) {
    return `两个几乎打平（${win.total} 分 vs ${second.total} 分）。这说明它们都不差，光靠分数选不出来的时候，就问问自己：哪一个想到要去上班，你不会觉得累？`
  }

  let detail = ''
  if (dim.key === 'income' && win.salaryNum && second.salaryNum) {
    detail = `按月薪算，「${win.company_name}」大约多 ${Math.abs(win.salaryNum - second.salaryNum).toLocaleString()} 元。`
  } else if (dim.key === 'commute' && win.commuteNum != null && second.commuteNum != null) {
    const diffMin = Math.abs(second.commuteNum - win.commuteNum)
    detail = `「${win.company_name}」每天能少花约 ${diffMin} 分钟在路上，一个月就是 ${Math.round((diffMin * 22) / 60)} 小时。`
  } else if (dim.key === 'stability') {
    detail = `「${win.company_name}」在双休和保障上更让人安心。`
  } else {
    detail = `你最看重「${dim.label}」，这一项归途算不出来，得靠你自己的判断。`
  }

  return `按你现在的权重，「${win.company_name}」更契合一些（${win.total} 分 vs ${second.total} 分）。${detail}不过这只是把你填的信息整理了一遍，最后选哪个，还是要看你想要什么样的生活。`
})

function goEdit(app) {
  router.push('/kanban')
}
</script>

<style scoped>
.offer-intro { font-size: 13px; color: var(--text-secondary); margin-bottom: 18px; line-height: 1.8; }
.empty-actions { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }

.offer-compare { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-bottom: 18px; }
.offer-compare.single { grid-template-columns: minmax(0, 560px); }
.offer-card {
  position: relative;
  background: var(--card-grad); background-color: var(--card);
  border-radius: var(--radius); padding: 22px;
  box-shadow: var(--shadow); border: 1px solid var(--border-light);
  border-top: 4px solid var(--col-ended); transition: var(--transition);
}
.offer-card:hover { box-shadow: var(--shadow-hover); transform: translateY(-2px); }
.offer-card.winner { border-top-color: var(--primary); box-shadow: var(--shadow), 0 0 0 1px var(--primary-muted); }
.offer-card-header { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
.offer-company { font-size: 16px; font-weight: 700; }
.offer-badge { padding: 3px 11px; border-radius: 20px; font-size: 10.5px; font-weight: 600; }
.offer-badge.best { background: var(--primary-light); color: var(--primary-dark); }
.offer-badge.high { background: var(--accent-light); color: var(--accent-dark); }
.offer-salary { font-size: 25px; font-weight: 700; color: var(--primary-dark); margin-bottom: 4px; }
.offer-card:not(.winner) .offer-salary { color: var(--accent-dark); }
.offer-salary span { font-size: 12px; color: var(--text-secondary); font-weight: 400; }
.offer-position { font-size: 12.5px; color: var(--text-secondary); margin-bottom: 16px; }

.total-score {
  display: flex; align-items: center; gap: 12px;
  padding: 12px 14px; margin-bottom: 16px;
  background: linear-gradient(120deg, var(--primary-light), var(--accent-light));
  border-radius: var(--radius-sm);
}
.total-score-num { font-size: 30px; font-weight: 700; color: var(--primary-dark); line-height: 1; }
.total-score-label { font-size: 12px; color: var(--text-secondary); }
.total-score-label em { display: block; font-style: normal; font-size: 10.5px; color: var(--text-light); }

.offer-dimensions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.dimension { background: var(--bg); border-radius: var(--radius-sm); padding: 12px; border: 1px solid var(--border-light); }
.dimension-label { font-size: 11px; color: var(--text-light); margin-bottom: 5px; }
.dimension-value { font-size: 13.5px; font-weight: 600; margin-bottom: 3px; }
.dimension-sub { font-size: 11px; margin-bottom: 8px; line-height: 1.6; }
.dimension-sub.positive { color: var(--primary-dark); }
.dimension-sub.caution { color: var(--accent-dark); }
.dimension-sub.neutral { color: var(--text-light); }
.dimension-bar { height: 5px; background: var(--border); border-radius: 5px; overflow: hidden; }
.dimension-bar-fill { height: 100%; border-radius: 5px; transition: width 0.6s ease; }

.offer-fill-hint {
  margin-top: 14px; padding: 10px 12px;
  background: var(--accent-light); border-radius: var(--radius-sm);
  font-size: 11.5px; color: var(--accent-dark); line-height: 1.7;
  display: flex; align-items: center; flex-wrap: wrap; gap: 4px;
}

.weight-section { margin-bottom: 18px; }
.weight-header { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 16px; gap: 10px; flex-wrap: wrap; }
.weight-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; }
.weight-label { display: flex; align-items: baseline; justify-content: space-between; font-size: 12.5px; font-weight: 600; margin-bottom: 2px; }
.weight-value { color: var(--primary-dark); font-size: 12px; }
.weight-note { font-size: 10.5px; color: var(--text-light); line-height: 1.6; margin-top: 2px; }
.weight-actions { display: flex; align-items: center; justify-content: space-between; margin-top: 12px; }
.weight-saved { font-size: 10.5px; color: var(--text-light); }

.verdict-card { background: linear-gradient(135deg, var(--primary-light), var(--card) 55%); }
.summary-verdict { margin-top: 12px; padding: 15px 17px; background: var(--card); border-radius: var(--radius-sm); border-left: 3px solid var(--primary); }
.summary-verdict p { font-size: 13.5px; line-height: 1.95; color: var(--text); }
.verdict-foot { margin-top: 12px; font-size: 11.5px; color: var(--text-light); line-height: 1.8; }

@media (max-width: 768px) {
  .offer-compare { grid-template-columns: 1fr; }
  .weight-grid { grid-template-columns: 1fr 1fr; }
}
</style>
