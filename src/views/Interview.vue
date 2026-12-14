<template>
  <div class="page-container" style="animation: fadeIn 0.25s ease">
    <div class="interview-toolbar">
      <p class="toolbar-line">
        {{ interviewStore.interviews.length
          ? `已经记录 ${interviewStore.interviews.length} 场面试。每一场都让你更会面试。`
          : '把面试记下来，就不用一直放在脑子里惦记着。' }}
      </p>
      <el-button type="primary" size="small" @click="openCreate">＋ 记一场面试</el-button>
    </div>

    <!-- 完全没有面试 -->
    <div v-if="interviewStore.interviews.length === 0" class="card empty-state">
      <div class="empty-illustration">🤝</div>
      <h3>还没有面试安排</h3>
      <p>
        这不是坏事，说明机会还在路上。<br>
        收到面试通知时记下来，归途会帮你倒计时、列准备清单。
      </p>
      <div class="empty-actions">
        <el-button type="primary" size="large" @click="openCreate">📅 记一场面试</el-button>
        <el-button size="large" @click="$router.push('/kanban')">看看投递进度 →</el-button>
      </div>
    </div>

    <div v-else class="interview-layout">
      <!-- Timeline -->
      <div class="card interview-timeline">
        <div class="timeline-header section-title">面试日程</div>
        <div
          v-for="interview in interviewStore.sortedInterviews"
          :key="interview.id"
          class="timeline-item"
          :class="{ active: selectedId === interview.id }"
          @click="selectInterview(interview)"
        >
          <div class="timeline-date">
            <div class="day">{{ dayjs(interview.interview_time).date() }}</div>
            <div class="month">{{ dayjs(interview.interview_time).month() + 1 }}月</div>
          </div>
          <div class="timeline-info">
            <h5>{{ getCompany(interview) }}</h5>
            <p>{{ dayjs(interview.interview_time).format('HH:mm') }} · {{ interview.location || '地点待确认' }}</p>
            <span class="timeline-status" :class="getStatusClass(interview)">
              {{ getStatusText(interview) }}
            </span>
          </div>
        </div>
      </div>

      <!-- Detail -->
      <div class="card interview-detail" v-if="selected">
        <div class="detail-header">
          <div>
            <div class="detail-company">{{ getCompany(selected) }}</div>
            <div class="detail-position">
              {{ dayjs(selected.interview_time).format('M月D日 HH:mm') }} · {{ shortDay(selected.interview_time) }}
            </div>
            <div class="detail-mood">{{ moodLine }}</div>
          </div>
          <el-button size="small" @click="openEdit(selected)">✏️ 改一下</el-button>
        </div>

        <!-- Info -->
        <div class="detail-section">
          <h5>基本信息</h5>
          <div class="detail-grid">
            <div class="detail-field">
              <label>📅 时间</label>
              <span>{{ dayjs(selected.interview_time).format('M月D日 HH:mm') }}</span>
            </div>
            <div class="detail-field">
              <label>📍 地点</label>
              <span>{{ selected.location || '还没写，之后可以补' }}</span>
            </div>
            <div class="detail-field">
              <label>👤 联系人</label>
              <span>{{ selected.contact_person || '还没写' }}</span>
              <button class="copy-btn" v-if="selected.contact_person" @click="copyText(selected.contact_person, $event)">📋 复制</button>
            </div>
            <div class="detail-field">
              <label>📞 电话</label>
              <span>{{ selected.contact_phone || '还没写' }}</span>
              <button class="copy-btn" v-if="selected.contact_phone" @click="copyText(selected.contact_phone, $event)">📋 复制</button>
            </div>
          </div>
          <p class="field-tip" v-if="isUpcoming(selected)">🚌 建议提前查一次路线，当天就不用边找路边紧张。</p>
        </div>

        <!-- Checklist -->
        <div class="detail-section">
          <h5>
            准备清单
            <span class="check-progress" v-if="checklist.length">
              {{ doneCount }}/{{ checklist.length }}
              <span class="check-bar"><span class="check-bar-fill" :style="{ width: checkPercent + '%' }"></span></span>
            </span>
          </h5>
          <p class="check-hint" v-if="checklist.length">{{ checkHint }}</p>
          <ul class="checklist">
            <li
              v-for="(item, idx) in checklist"
              :key="idx"
              class="checklist-item"
              :class="{ done: item.done }"
            >
              <div class="checklist-box" :class="{ checked: item.done }" @click="toggleCheck(idx)">
                {{ item.done ? '✓' : '' }}
              </div>
              <span class="checklist-text">{{ item.text }}</span>
              <button class="mini-del" @click="removeCheck(idx)" title="删掉这一项">✕</button>
            </li>
          </ul>
          <div class="checklist-actions">
            <el-input
              v-model="newCheckText"
              size="small"
              placeholder="还想准备点什么？写一句加进来"
              style="max-width: 260px"
              @keyup.enter="addCheck"
            />
            <el-button size="small" @click="addCheck">＋ 加一项</el-button>
            <el-button size="small" text @click="restoreDefaults">↺ 用默认清单</el-button>
          </div>
        </div>

        <!-- Review -->
        <div class="detail-section">
          <h5>面试之后，写两句给自己</h5>
          <div class="review-section">
            <div class="review-row">
              <span class="review-label">自我感觉</span>
              <div class="star-rating">
                <span
                  v-for="s in 5"
                  :key="s"
                  class="star"
                  :class="{ filled: s <= (selected.review_rating || 0) }"
                  @click="setRating(s)"
                >★</span>
              </div>
              <span class="rating-word" v-if="selected.review_rating">{{ ratingWord }}</span>
            </div>
            <div class="review-row column">
              <span class="review-label">他们问了什么、你答得怎样</span>
              <el-input
                v-model="reviewNotes"
                type="textarea"
                :rows="3"
                placeholder="不用写好，写下真实感受就行。写下来的经验才是你的。"
                @blur="saveReview"
              />
              <span class="save-hint">离开输入框就自动保存了 🌿</span>
            </div>
          </div>
        </div>

        <!-- Tips -->
        <div class="tips-card">
          <div class="tips-title">🫖 面试前的小提醒</div>
          <ul>
            <li>提前 10 分钟到，先深呼吸三次再进门。</li>
            <li>没听清的问题可以请对方再说一遍，这不扣分。</li>
            <li>面试是双向的，你也在看他们适不适合你。</li>
          </ul>
        </div>
      </div>

      <!-- Empty selection -->
      <div class="card interview-detail" v-else>
        <div class="empty-state">
          <div class="empty-illustration">🌿</div>
          <h3>从左边选一场面试</h3>
          <p>选中之后就能看到准备清单和复盘</p>
        </div>
      </div>
    </div>

    <!-- 新增/编辑面试 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '✏️ 改一下这场面试' : '📅 记一场面试'"
      width="420px"
      align-center
    >
      <el-form :model="form" label-position="top">
        <el-form-item label="🏢 是哪家公司">
          <el-select v-model="form.applicationId" placeholder="从投递记录里选（可不选）" clearable style="width: 100%">
            <el-option
              v-for="app in appStore.applications"
              :key="app.id"
              :label="`${app.company_name} · ${app.position}`"
              :value="app.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="⏰ 面试时间">
          <el-date-picker
            v-model="form.interviewTime"
            type="datetime"
            placeholder="选个时间"
            style="width: 100%"
            value-format="YYYY-MM-DDTHH:mm:ss"
          />
        </el-form-item>
        <el-form-item label="📍 地点 / 线上链接">
          <el-input v-model="form.location" placeholder="如：山河大厦 12F，或腾讯会议" />
        </el-form-item>
        <el-form-item label="👤 联系人">
          <el-input v-model="form.contactPerson" placeholder="如：张经理" />
        </el-form-item>
        <el-form-item label="📞 联系电话">
          <el-input v-model="form.contactPhone" placeholder="选填" />
        </el-form-item>
      </el-form>
      <div class="dialog-hint">存下来之后会自动带上 5 项准备清单，你可以随时增删。</div>
      <template #footer>
        <el-button text @click="dialogVisible = false">先不记</el-button>
        <el-button type="primary" @click="submitInterview">{{ editingId ? '保存修改' : '存下来 💚' }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useApplicationStore } from '../stores/applications'
import { useInterviewStore } from '../stores/interviews'
import { useMotivationStore } from '../stores/motivation'
import { defaultChecklist } from '../constants/tags'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'

const appStore = useApplicationStore()
const interviewStore = useInterviewStore()
const motivation = useMotivationStore()

const selectedId = ref(null)
const reviewNotes = ref('')
const newCheckText = ref('')
const dialogVisible = ref(false)
const editingId = ref(null)

const form = reactive({
  applicationId: '',
  interviewTime: '',
  location: '',
  contactPerson: '',
  contactPhone: ''
})

const RATING_WORDS = {
  1: '有点难。但记下来，它就变成了经验',
  2: '不太顺，写两句原因，下次绕开它',
  3: '中规中矩，稳稳的一场',
  4: '聊得不错，你的准备起作用了',
  5: '很棒！把这种感觉记住'
}

onMounted(async () => {
  await Promise.all([appStore.fetchAll(), interviewStore.fetchAll()])
  const next = interviewStore.nextInterview || interviewStore.sortedInterviews[0]
  if (next) selectInterview(next)
})

const selected = computed(() =>
  interviewStore.interviews.find(i => i.id === selectedId.value) || null
)
const checklist = computed(() => selected.value?.prep_checklist || [])
const doneCount = computed(() => checklist.value.filter(i => i.done).length)
const checkPercent = computed(() => (checklist.value.length ? Math.round((doneCount.value / checklist.value.length) * 100) : 0))
const checkHint = computed(() => {
  if (!checklist.value.length) return '清单空着也没关系，想准备什么自己加'
  if (doneCount.value === checklist.value.length) return '全部打勾了，你已经准备得很充分 💪'
  if (doneCount.value === 0) return '挑最简单的一项先勾掉，就会顺起来'
  return `还剩 ${checklist.value.length - doneCount.value} 项，一项一项来`
})
const ratingWord = computed(() => RATING_WORDS[selected.value?.review_rating] || '')

const moodLine = computed(() => {
  const iv = selected.value
  if (!iv) return ''
  if (dayjs(iv.interview_time).isBefore(dayjs())) {
    return iv.review_notes || iv.review_rating
      ? '🌾 这一场已经复盘过了，经验收好了。'
      : '🌾 结束了。趁还记得，写两句给自己吧。'
  }
  if (dayjs(iv.interview_time).isSame(dayjs(), 'day')) return '🌤️ 就是今天。你准备得比自己以为的更好。'
  return '🌱 还有时间，不用急，先把清单勾几项。'
})

function selectInterview(interview) {
  selectedId.value = interview.id
  reviewNotes.value = interview.review_notes || ''
}

function getCompany(interview) {
  const app = appStore.applications.find(a => a.id === interview.application_id)
  return app ? `${app.company_name} · ${app.position}` : '面试'
}

function isUpcoming(interview) {
  return dayjs(interview.interview_time).isAfter(dayjs())
}

function getStatusClass(interview) {
  if (dayjs(interview.interview_time).isBefore(dayjs())) return 'status-done'
  if (dayjs(interview.interview_time).isSame(dayjs(), 'day')) return 'status-preparing'
  return 'status-upcoming'
}
function getStatusText(interview) {
  if (dayjs(interview.interview_time).isBefore(dayjs())) {
    return interview.review_notes || interview.review_rating ? '已复盘 ✓' : '已结束'
  }
  return shortDay(interview.interview_time)
}
function shortDay(time) {
  const diff = dayjs(time).startOf('day').diff(dayjs().startOf('day'), 'day')
  if (diff === 0) return '今天'
  if (diff === 1) return '明天'
  if (diff === 2) return '后天'
  if (diff < 0) return `${-diff} 天前`
  return `${diff} 天后`
}
function relativeDay(time) {
  const diff = dayjs(time).startOf('day').diff(dayjs().startOf('day'), 'day')
  if (diff === 0) return '就是今天，你可以的'
  if (diff === 1) return '明天，睡一觉就到了'
  if (diff === 2) return '后天'
  if (diff < 0) return `${-diff} 天前`
  return `还有 ${diff} 天`
}

function openCreate() {
  editingId.value = null
  form.applicationId = ''
  form.interviewTime = ''
  form.location = ''
  form.contactPerson = ''
  form.contactPhone = ''
  dialogVisible.value = true
}
function openEdit(interview) {
  editingId.value = interview.id
  form.applicationId = interview.application_id || ''
  form.interviewTime = interview.interview_time || ''
  form.location = interview.location || ''
  form.contactPerson = interview.contact_person || ''
  form.contactPhone = interview.contact_phone || ''
  dialogVisible.value = true
}

async function submitInterview() {
  if (!form.interviewTime) {
    ElMessage.warning('选一个面试时间就可以存了')
    return
  }
  const payload = {
    applicationId: form.applicationId || null,
    interviewTime: form.interviewTime,
    location: form.location,
    contactPerson: form.contactPerson,
    contactPhone: form.contactPhone
  }

  if (editingId.value) {
    const { error } = await interviewStore.update(editingId.value, {
      application_id: payload.applicationId,
      interview_time: payload.interviewTime,
      location: payload.location || null,
      contact_person: payload.contactPerson || null,
      contact_phone: payload.contactPhone || null
    })
    if (error) return ElMessage.error('没存上：' + error.message)
    dialogVisible.value = false
    motivation.celebrate({ emoji: '🌿', text: '改好了，时间地点都记住了' })
    return
  }

  const { data, error } = await interviewStore.create({
    ...payload,
    prepChecklist: defaultChecklist()
  })
  if (error) return ElMessage.error('没存上：' + error.message)

  // 关联的投递自动推进到"面试中"
  if (payload.applicationId) {
    await appStore.update(payload.applicationId, { status: 'interviewing' })
  }
  dialogVisible.value = false
  const created = data || interviewStore.interviews.find(i => i.interview_time === payload.interviewTime)
  if (created) selectInterview(created)
  motivation.celebrate({
    tone: 'full',
    emoji: '🤝',
    title: '面试记下来了',
    text: '接下来归途会帮你倒计时、陪你把准备清单一项项勾掉。不用一个人扛着记。',
    cta: '好，去看看清单'
  })
}

async function toggleCheck(idx) {
  const list = [...checklist.value]
  list[idx] = { ...list[idx], done: !list[idx].done }
  const wasComplete = checklist.value.every(i => i.done)
  await interviewStore.update(selectedId.value, { prep_checklist: list })
  const nowComplete = list.every(i => i.done)
  if (nowComplete && !wasComplete && list.length) {
    motivation.celebrate({
      tone: 'full',
      emoji: '💪',
      title: '清单全部打勾',
      text: motivation.pick([
        '该准备的都准备了。剩下的，交给现场那个放松的你。',
        '你已经比大多数人准备得更充分了，去吧。'
      ]),
      cta: '谢谢，我去了'
    })
  } else if (nowComplete) {
    motivation.logActivity()
  }
}

async function addCheck() {
  const text = newCheckText.value.trim()
  if (!text) return
  const list = [...checklist.value, { text, done: false }]
  await interviewStore.update(selectedId.value, { prep_checklist: list })
  newCheckText.value = ''
}

async function removeCheck(idx) {
  const list = checklist.value.filter((_, i) => i !== idx)
  await interviewStore.update(selectedId.value, { prep_checklist: list })
}

async function restoreDefaults() {
  const list = [...checklist.value]
  defaultChecklist().forEach(item => {
    if (!list.some(i => i.text === item.text)) list.push(item)
  })
  await interviewStore.update(selectedId.value, { prep_checklist: list })
  motivation.celebrate({ emoji: '↺', text: '默认清单补回来了，挑简单的先勾' })
}

async function setRating(rating) {
  await interviewStore.update(selectedId.value, { review_rating: rating })
  motivation.celebrate({ emoji: '⭐️', text: RATING_WORDS[rating] })
}

async function saveReview() {
  const before = selected.value?.review_notes || ''
  if (before === reviewNotes.value) return
  await interviewStore.update(selectedId.value, { review_notes: reviewNotes.value })
  motivation.celebrateKind('review')
}

async function copyText(text, event) {
  try {
    await navigator.clipboard?.writeText(text)
  } catch (e) {
    // 剪贴板不可用时静默失败，不打断用户
  }
  const btn = event?.target
  if (!btn) return
  const original = btn.textContent
  btn.textContent = '✅ 已复制'
  setTimeout(() => { btn.textContent = original }, 1400)
}
</script>

<style scoped>
.interview-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.toolbar-line { font-size: 12.5px; color: var(--text-secondary); }

.interview-layout { display: grid; grid-template-columns: 330px 1fr; gap: 18px; align-items: start; }
.interview-timeline { max-height: calc(100vh - 180px); overflow-y: auto; }
.timeline-header { font-size: 14px; margin-bottom: 14px; }
.timeline-item { display: flex; gap: 14px; padding: 12px 8px; border-radius: var(--radius-sm); cursor: pointer; transition: var(--transition); border-bottom: 1px solid var(--border-light); }
.timeline-item:hover { background: var(--bg); transform: translateX(2px); }
.timeline-item:last-child { border-bottom: none; }
.timeline-item.active { background: var(--primary-light); box-shadow: inset 3px 0 0 var(--primary); }
.timeline-date { width: 48px; text-align: center; flex-shrink: 0; }
.timeline-date .day { font-size: 22px; font-weight: 700; color: var(--primary-dark); line-height: 1; }
.timeline-date .month { font-size: 11px; color: var(--text-secondary); }
.timeline-info h5 { font-size: 13.5px; font-weight: 600; margin-bottom: 3px; }
.timeline-info p { font-size: 11.5px; color: var(--text-secondary); }
.timeline-status { display: inline-block; padding: 2px 9px; border-radius: 20px; font-size: 10.5px; font-weight: 500; margin-top: 6px; }
.status-upcoming { background: var(--primary-light); color: var(--primary-dark); }
.status-done { background: var(--border-light); color: var(--text-light); }
.status-preparing { background: var(--accent-light); color: var(--accent-dark); }

.interview-detail { min-height: 420px; }
.detail-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid var(--border-light); }
.detail-company { font-size: 18px; font-weight: 700; }
.detail-position { font-size: 13px; color: var(--text-secondary); margin-top: 4px; }
.detail-mood { font-size: 12.5px; color: var(--primary-dark); margin-top: 10px; line-height: 1.7; }
.detail-section { margin-bottom: 22px; }
.detail-section h5 {
  display: flex; align-items: center; gap: 10px;
  font-size: 12px; font-weight: 600; color: var(--text-secondary);
  letter-spacing: 0.5px; margin-bottom: 10px;
}
.detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.detail-field { background: var(--bg); border-radius: var(--radius-sm); padding: 12px 14px; border: 1px solid var(--border-light); position: relative; }
.detail-field label { font-size: 10.5px; color: var(--text-light); display: block; margin-bottom: 4px; }
.detail-field span { font-size: 13px; font-weight: 500; }
.copy-btn { position: absolute; top: 9px; right: 9px; background: none; border: none; cursor: pointer; color: var(--primary); font-size: 11px; padding: 2px 6px; border-radius: 4px; font-family: inherit; transition: var(--transition); }
.copy-btn:hover { background: var(--primary-light); }
.field-tip { font-size: 11.5px; color: var(--text-light); margin-top: 9px; line-height: 1.7; }

.check-progress { display: inline-flex; align-items: center; gap: 7px; margin-left: auto; font-size: 11px; color: var(--text-light); font-weight: 500; }
.check-bar { width: 70px; height: 5px; background: var(--border-light); border-radius: 5px; overflow: hidden; }
.check-bar-fill { display: block; height: 100%; background: var(--primary-grad); border-radius: 5px; transition: width 0.45s ease; }
.check-hint { font-size: 11.5px; color: var(--text-secondary); margin: -4px 0 8px; }
.checklist { list-style: none; }
.checklist-item { display: flex; align-items: center; gap: 10px; padding: 9px 6px; font-size: 13px; border-radius: var(--radius-sm); transition: var(--transition); }
.checklist-item:hover { background: var(--bg); }
.checklist-box { width: 19px; height: 19px; border-radius: 6px; border: 2px solid var(--border); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: var(--transition); flex-shrink: 0; font-size: 11px; color: transparent; }
.checklist-box:hover { border-color: var(--primary); }
.checklist-box.checked { background: var(--primary-grad); border-color: transparent; color: #fff; animation: popIn 0.3s ease; }
.checklist-text { flex: 1; }
.checklist-item.done .checklist-text { text-decoration: line-through; color: var(--text-light); }
.mini-del { border: none; background: none; color: var(--text-light); cursor: pointer; font-size: 11px; opacity: 0; transition: var(--transition); font-family: inherit; }
.checklist-item:hover .mini-del { opacity: 1; }
.mini-del:hover { color: var(--danger); }
.checklist-actions { display: flex; align-items: center; gap: 8px; margin-top: 12px; flex-wrap: wrap; }

.review-section { background: var(--bg); border-radius: var(--radius-sm); padding: 14px 16px; border: 1px solid var(--border-light); }
.review-row { display: flex; align-items: center; gap: 12px; padding: 9px 0; border-bottom: 1px solid var(--border-light); font-size: 13px; flex-wrap: wrap; }
.review-row.column { flex-direction: column; align-items: stretch; gap: 8px; }
.review-row:last-child { border-bottom: none; }
.review-label { color: var(--text-secondary); width: 80px; flex-shrink: 0; font-size: 12px; }
.review-row.column .review-label { width: auto; }
.star-rating { display: flex; gap: 3px; }
.star { color: var(--border); font-size: 20px; cursor: pointer; transition: var(--transition); }
.star:hover { transform: scale(1.18); }
.star.filled { color: var(--accent); }
.rating-word { font-size: 12px; color: var(--accent-dark); }
.save-hint { font-size: 10.5px; color: var(--text-light); }

.tips-card { background: var(--accent-light); border: 1px solid rgba(232,164,92,0.28); border-radius: var(--radius-sm); padding: 14px 16px; }
.tips-title { font-size: 12.5px; font-weight: 600; color: var(--accent-dark); margin-bottom: 8px; }
.tips-card ul { list-style: none; }
.tips-card li { font-size: 12px; color: var(--text-secondary); line-height: 1.9; padding-left: 14px; position: relative; }
.tips-card li::before { content: '·'; position: absolute; left: 4px; color: var(--accent); font-weight: 700; }

.empty-actions { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
.dialog-hint { font-size: 11.5px; color: var(--text-light); line-height: 1.7; }

@media (max-width: 768px) {
  .interview-layout { grid-template-columns: 1fr; }
  .interview-timeline { max-height: none; }
  .detail-grid { grid-template-columns: 1fr; }
}
</style>
