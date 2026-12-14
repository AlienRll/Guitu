import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '../supabase/client'
import { useAuthStore } from './auth'
import dayjs from 'dayjs'

export const useInterviewStore = defineStore('interviews', () => {
  const interviews = ref([])
  const loading = ref(false)

  // 按时间排序
  const sortedInterviews = computed(() => {
    return [...interviews.value].sort((a, b) =>
      dayjs(a.interview_time).valueOf() - dayjs(b.interview_time).valueOf()
    )
  })

  // 未来面试（按时间正序）
  const upcomingInterviews = computed(() => {
    return sortedInterviews.value.filter(i => dayjs(i.interview_time).isAfter(dayjs()))
  })

  // 最近一场面试（倒计时用）
  const nextInterview = computed(() => {
    return upcomingInterviews.value[0] || null
  })

  // 近 7 天面试
  const weekInterviews = computed(() => {
    const now = dayjs()
    return sortedInterviews.value.filter(i => {
      const d = dayjs(i.interview_time)
      return d.isAfter(now.subtract(3, 'day')) && d.isBefore(now.add(7, 'day'))
    })
  })

  // 访客模式数据持久化
  function saveLocal() {
    localStorage.setItem('guitu_interviews', JSON.stringify(interviews.value))
  }

  // 加载
  async function fetchAll() {
    const authStore = useAuthStore()

    if (!isSupabaseConfigured || authStore.isGuest) {
      const saved = localStorage.getItem('guitu_interviews')
      interviews.value = saved ? JSON.parse(saved) : []
      return
    }

    loading.value = true
    const { data, error } = await supabase
      .from('interviews')
      .select('*')
      .eq('user_id', authStore.userId)
      .order('interview_time', { ascending: true })

    if (!error) {
      interviews.value = data || []
    }
    loading.value = false
  }

  // 新增
  async function create(form) {
    const authStore = useAuthStore()
    const record = {
      user_id: authStore.userId,
      application_id: form.applicationId || null,
      interview_time: form.interviewTime,
      location: form.location || null,
      contact_person: form.contactPerson || null,
      contact_phone: form.contactPhone || null,
      prep_checklist: form.prepChecklist || [],
      review_rating: null,
      review_notes: null
    }

    if (!isSupabaseConfigured || authStore.isGuest) {
      record.id = crypto.randomUUID()
      interviews.value.push(record)
      saveLocal()
      return { data: record, error: null }
    }

    const { data, error } = await supabase
      .from('interviews')
      .insert(record)
      .select()
      .single()

    if (!error) {
      interviews.value.push(data)
    }
    return { data, error }
  }

  // 更新（含复盘）
  async function update(id, changes) {
    const authStore = useAuthStore()

    if (!isSupabaseConfigured || authStore.isGuest) {
      const idx = interviews.value.findIndex(i => i.id === id)
      if (idx !== -1) {
        interviews.value[idx] = { ...interviews.value[idx], ...changes }
        saveLocal()
      }
      return { data: null, error: null }
    }

    const { data, error } = await supabase
      .from('interviews')
      .update(changes)
      .eq('id', id)
      .select()
      .single()

    if (!error) {
      const idx = interviews.value.findIndex(i => i.id === id)
      if (idx !== -1) {
        interviews.value[idx] = data
      }
    }
    return { data, error }
  }

  return {
    interviews, loading, sortedInterviews,
    upcomingInterviews, nextInterview, weekInterviews,
    fetchAll, create, update
  }
})

