<template>
  <el-drawer
    :model-value="modelValue"
    @update:model-value="$emit('update:modelValue', $event)"
    :title="isEdit ? '✏️ 补充这条记录' : '🌱 记录一个新机会'"
    :size="isMobile ? '100%' : '400px'"
    direction="rtl"
  >
    <div class="drawer-hint">
      {{ isEdit ? '改一点点也是进步，随时可以补。' : '只要公司名和岗位名就能存下来，其它随时可以补。' }}
      <span class="drawer-hint-time">大约 30 秒</span>
    </div>

    <el-form :model="form" :rules="rules" ref="formRef" label-position="top">
      <el-form-item label="🏢 公司名称" prop="companyName">
        <el-input v-model="form.companyName" placeholder="如：山河集团" />
      </el-form-item>
      <el-form-item label="💼 岗位名称" prop="position">
        <el-input v-model="form.position" placeholder="如：IT 运维" />
      </el-form-item>
      <el-form-item label="📮 从哪儿投的" prop="channel">
        <el-select v-model="form.channel" placeholder="选一个就好" style="width: 100%">
          <el-option
            v-for="ch in CHANNELS"
            :key="ch"
            :label="`${channelEmoji(ch)} ${ch}`"
            :value="ch"
          />
        </el-select>
      </el-form-item>

      <el-divider />

      <div class="optional-toggle" @click="showOptional = !showOptional">
        <span class="arrow" :class="{ open: showOptional }">▶</span>
        <span>想多写一点（全部选填）</span>
      </div>

      <div v-show="showOptional" class="optional-fields">
        <el-form-item label="💰 薪资范围">
          <el-input v-model="form.salary" placeholder="如：6-8K，不确定就空着" />
        </el-form-item>
        <el-form-item label="🚗 通勤时间">
          <el-input v-model="form.commuteTime" placeholder="如：骑车 15 分钟" />
        </el-form-item>
        <el-form-item label="🏷️ 福利标签">
          <div class="form-tags">
            <el-check-tag
              v-for="tag in AVAILABLE_TAGS"
              :key="tag"
              :checked="form.tags.includes(tag)"
              @change="toggleTag(tag)"
            >{{ tagEmoji(tag) }} {{ tag }}</el-check-tag>
          </div>
        </el-form-item>
        <el-form-item label="🚦 现在到哪一步了">
          <el-select v-model="form.status" style="width: 100%">
            <el-option label="📮 刚投出去" value="applied" />
            <el-option label="💬 有回应了" value="viewed" />
            <el-option label="🤝 面试中" value="interviewing" />
            <el-option label="🌾 有结果了" value="closed" />
          </el-select>
        </el-form-item>
        <div class="switch-row">
          <div class="switch-text">
            <div>🎉 已经拿到 Offer 了</div>
            <em>打开后会进入 Offer 对比</em>
          </div>
          <el-switch v-model="form.hasOffer" />
        </div>
        <div class="switch-row">
          <div class="switch-text">
            <div>📌 我想主动跟进这条</div>
            <em>会在首页提醒你轻轻问一句</em>
          </div>
          <el-switch v-model="form.needsFollowup" />
        </div>
        <el-form-item label="📝 备注">
          <el-input
            v-model="form.notes"
            type="textarea"
            :rows="3"
            placeholder="HR 说了什么、你的顾虑、想问的问题…随手记"
          />
        </el-form-item>
      </div>
    </el-form>

    <template #footer>
      <div class="drawer-footer">
        <el-button text @click="$emit('update:modelValue', false)">先不记了</el-button>
        <el-button v-if="!isEdit" @click="saveAndContinue">再记一条</el-button>
        <el-button type="primary" @click="saveAndClose">{{ isEdit ? '保存修改' : '存下来 💚' }}</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useApplicationStore } from '../stores/applications'
import { useMotivationStore } from '../stores/motivation'
import { AVAILABLE_TAGS, CHANNELS, tagEmoji, channelEmoji } from '../constants/tags'
import { ElMessage } from 'element-plus'

const props = defineProps({
  modelValue: Boolean,
  editing: { type: Object, default: null },
  initialStatus: { type: String, default: 'applied' }
})
const emit = defineEmits(['update:modelValue'])

const appStore = useApplicationStore()
const motivation = useMotivationStore()
const formRef = ref(null)
const showOptional = ref(false)
const isMobile = ref(window.innerWidth <= 768)

window.addEventListener('resize', () => {
  isMobile.value = window.innerWidth <= 768
})

const isEdit = computed(() => !!props.editing?.id)

const form = reactive({
  companyName: '',
  position: '',
  channel: '',
  salary: '',
  commuteTime: '',
  tags: [],
  notes: '',
  status: 'applied',
  hasOffer: false,
  needsFollowup: false
})

const rules = {
  companyName: [{ required: true, message: '公司名总要写一个的', trigger: 'blur' }],
  position: [{ required: true, message: '岗位名也写一下吧', trigger: 'blur' }],
  channel: [{ required: true, message: '选一个渠道就好', trigger: 'change' }]
}

function toggleTag(tag) {
  const idx = form.tags.indexOf(tag)
  if (idx >= 0) form.tags.splice(idx, 1)
  else form.tags.push(tag)
}

function fillFrom(app) {
  form.companyName = app.company_name || ''
  form.position = app.position || ''
  form.channel = app.channel || ''
  form.salary = app.salary || ''
  form.commuteTime = app.commute_time || ''
  form.tags = [...(app.tags || [])]
  form.notes = app.notes || ''
  form.status = app.status || 'applied'
  form.hasOffer = !!app.has_offer
  form.needsFollowup = !!app.needs_followup
  showOptional.value = !!(app.salary || app.commute_time || (app.tags || []).length || app.notes || app.has_offer)
}

function resetForm() {
  form.companyName = ''
  form.position = ''
  form.channel = ''
  form.salary = ''
  form.commuteTime = ''
  form.tags = []
  form.notes = ''
  form.status = props.initialStatus || 'applied'
  form.hasOffer = false
  form.needsFollowup = false
  showOptional.value = form.status !== 'applied'
  formRef.value?.clearValidate()
}

async function save() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return false

  const payload = {
    companyName: form.companyName,
    position: form.position,
    channel: form.channel,
    salary: form.salary,
    commuteTime: form.commuteTime,
    tags: [...form.tags],
    notes: form.notes,
    status: form.status,
    hasOffer: form.hasOffer,
    needsFollowup: form.needsFollowup
  }

  if (isEdit.value) {
    const changes = {
      company_name: payload.companyName,
      position: payload.position,
      channel: payload.channel,
      salary: payload.salary || null,
      commute_time: payload.commuteTime || null,
      tags: payload.tags,
      notes: payload.notes || null,
      status: payload.status,
      has_offer: payload.hasOffer,
      needs_followup: payload.needsFollowup
    }
    const { error } = await appStore.update(props.editing.id, changes)
    if (error) {
      ElMessage.error('没存上：' + error.message)
      return false
    }
    motivation.celebrate({ emoji: '🌿', text: '补充好了，这条记录更完整了一点' })
    return true
  }

  const { error } = await appStore.create(payload)
  if (error) {
    ElMessage.error('没存上：' + error.message)
    return false
  }
  if (payload.hasOffer) {
    motivation.celebrate({
      tone: 'full',
      emoji: '🎉',
      title: '你拿到 Offer 了',
      text: '这一路投出去的每一条，都算数了。先去对比页看看它合不合你的心意。',
      cta: '好，我去看看'
    })
  } else {
    motivation.celebrateKind('record')
  }
  return true
}

async function saveAndClose() {
  const ok = await save()
  if (ok) {
    resetForm()
    emit('update:modelValue', false)
  }
}

async function saveAndContinue() {
  const ok = await save()
  if (ok) resetForm()
}

watch(() => props.modelValue, (open) => {
  if (!open) return
  if (props.editing) fillFrom(props.editing)
  else resetForm()
})
</script>

<style scoped>
.drawer-hint {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 10px 13px; margin-bottom: 18px;
  background: var(--primary-light);
  border: 1px solid var(--primary-muted);
  border-radius: var(--radius-sm);
  font-size: 12px; color: var(--primary-dark); line-height: 1.6;
}
.drawer-hint-time {
  flex-shrink: 0; font-size: 10.5px; color: var(--text-light);
  background: var(--card); padding: 2px 8px; border-radius: 20px;
  border: 1px solid var(--border-light);
}
.optional-toggle {
  display: flex; align-items: center; gap: 8px;
  font-size: 12.5px; color: var(--text-secondary); cursor: pointer;
  margin-bottom: 16px; font-weight: 500;
}
.optional-toggle:hover { color: var(--primary-dark); }
.arrow { transition: var(--transition); display: inline-block; font-size: 10px; }
.arrow.open { transform: rotate(90deg); }
.form-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.switch-row {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 11px 13px; margin-bottom: 10px;
  background: var(--bg); border: 1px solid var(--border-light);
  border-radius: var(--radius-sm);
}
.switch-text { font-size: 13px; }
.switch-text em { display: block; font-style: normal; font-size: 11px; color: var(--text-light); margin-top: 2px; }
.drawer-footer { display: flex; gap: 8px; justify-content: flex-end; align-items: center; }
.drawer-footer .el-button--primary { margin-left: auto; }
</style>
