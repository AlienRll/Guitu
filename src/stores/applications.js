import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import dayjs from 'dayjs'
import { supabase, isSupabaseConfigured } from '../supabase/client'
import { useAuthStore } from './auth'

/* 值得轻轻问一句的：手动标记过，或投出满 3 天还没有进入下一阶段 */
export function needsAttention(app) {
  if (app.status === 'closed') return false
  if (app.needs_followup) return true
  return dayjs().diff(dayjs(app.apply_date), 'day') >= 3
}

export const useApplicationStore = defineStore('applications', () => {
  const applications = ref([])
  const loading = ref(false)

  // 按状态分组（看板用）
  const groupedByStatus = computed(() => ({
    applied: applications.value.filter(a => a.status === 'applied'),
    viewed: applications.value.filter(a => a.status === 'viewed'),
    interviewing: applications.value.filter(a => a.status === 'interviewing'),
    closed: applications.value.filter(a => a.status === 'closed')
  }))

  // 统计数据
  const stats = computed(() => ({
    total: applications.value.length,
    applied: applications.value.filter(a => a.status === 'applied').length,
    viewed: applications.value.filter(a => a.status === 'viewed').length,
    interviewing: applications.value.filter(a => a.status === 'interviewing').length,
    closed: applications.value.filter(a => a.status === 'closed').length,
    offerCount: applications.value.filter(a => a.has_offer).length,
    followUpCount: applications.value.filter(needsAttention).length
  }))

  // 加载所有投递记录
  async function fetchAll() {
    const authStore = useAuthStore()

    if (!isSupabaseConfigured || authStore.isGuest) {
      // 访客模式：从 localStorage 恢复数据
      const saved = localStorage.getItem('guitu_applications')
      applications.value = saved ? JSON.parse(saved) : []
      return
    }

    loading.value = true
    const { data, error } = await supabase
      .from('job_applications')
      .select('*')
      .eq('user_id', authStore.userId)
      .order('created_at', { ascending: false })

    if (!error) {
      applications.value = data || []
    }
    loading.value = false
  }

  // 访客模式数据持久化
  function saveLocal() {
    localStorage.setItem('guitu_applications', JSON.stringify(applications.value))
  }

  // 新增投递
  async function create(form) {
    const authStore = useAuthStore()
    const record = {
      user_id: authStore.userId,
      company_name: form.companyName,
      position: form.position,
      channel: form.channel,
      status: form.status || 'applied',
      salary: form.salary || null,
      commute_time: form.commuteTime || null,
      tags: form.tags || [],
      apply_date: form.applyDate || new Date().toISOString().split('T')[0],
      notes: form.notes || null,
      has_offer: !!form.hasOffer,
      needs_followup: !!form.needsFollowup
    }

    if (!isSupabaseConfigured || authStore.isGuest) {
      record.id = crypto.randomUUID()
      record.created_at = new Date().toISOString()
      applications.value.unshift(record)
      saveLocal()
      return { data: record, error: null }
    }

    const { data, error } = await supabase
      .from('job_applications')
      .insert(record)
      .select()
      .single()

    if (!error) {
      applications.value.unshift(data)
    }
    return { data, error }
  }

  // 更新投递（含状态变更/拖拽）
  async function update(id, changes) {
    const authStore = useAuthStore()

    if (!isSupabaseConfigured || authStore.isGuest) {
      const idx = applications.value.findIndex(a => a.id === id)
      if (idx !== -1) {
        applications.value[idx] = { ...applications.value[idx], ...changes }
        saveLocal()
      }
      return { data: null, error: null }
    }

    const { data, error } = await supabase
      .from('job_applications')
      .update(changes)
      .eq('id', id)
      .select()
      .single()

    if (!error) {
      const idx = applications.value.findIndex(a => a.id === id)
      if (idx !== -1) {
        applications.value[idx] = data
      }
    }
    return { data, error }
  }

  // 删除
  async function remove(id) {
    const authStore = useAuthStore()

    if (!isSupabaseConfigured || authStore.isGuest) {
      applications.value = applications.value.filter(a => a.id !== id)
      saveLocal()
      return { error: null }
    }

    const { error } = await supabase
      .from('job_applications')
      .delete()
      .eq('id', id)

    if (!error) {
      applications.value = applications.value.filter(a => a.id !== id)
    }
    return { error }
  }

  // 导出为 CSV 表格
  function exportData() {
    const statusMap = { applied: '已投递', viewed: '有回应', interviewing: '面试中', closed: '已结束' }
    const headers = ['公司', '岗位', '渠道', '状态', '薪资', '通勤时间', '福利标签', '投递日期', '备注', '有Offer', '需跟进']
    const rows = applications.value.map(a => [
      a.company_name || '',
      a.position || '',
      a.channel || '',
      statusMap[a.status] || a.status || '',
      a.salary || '',
      a.commute_time || '',
      (a.tags || []).join('、'),
      a.apply_date || '',
      a.notes || '',
      a.has_offer ? '是' : '',
      a.needs_followup ? '是' : ''
    ])
    const csv = '\uFEFF' + [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `归途-投递记录-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return {
    applications, loading, groupedByStatus, stats,
    fetchAll, create, update, remove, exportData
  }
})

