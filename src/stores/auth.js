import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '../supabase/client'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const session = ref(null)
  const isGuest = ref(false)
  const loading = ref(false)

  const isLoggedIn = computed(() => !!user.value || isGuest.value)
  const userId = computed(() => user.value?.id || 'guest')
  const guestNickname = ref(localStorage.getItem('guitu_nickname') || '')
  const nickname = computed(() => user.value?.user_metadata?.nickname || guestNickname.value || '朋友')

  function setGuestNickname(name) {
    guestNickname.value = (name || '').trim()
    if (guestNickname.value) localStorage.setItem('guitu_nickname', guestNickname.value)
    else localStorage.removeItem('guitu_nickname')
  }

  // 初始化：检查当前登录状态
  async function init() {
    if (!isSupabaseConfigured) {
      // Supabase 未配置，停留在登录页，用户手动选择访客模式
      return
    }

    const { data: { session: currentSession } } = await supabase.auth.getSession()
    session.value = currentSession
    user.value = currentSession?.user || null
  }

  // 注册
  async function signUp(email, password, nickname) {
    if (!isSupabaseConfigured) return { error: { message: 'Supabase 未配置' } }

    loading.value = true
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { nickname } }
    })
    loading.value = false

    if (!error && data.user) {
      user.value = data.user
      session.value = data.session
    }
    return { data, error }
  }

  // 登录
  async function signIn(email, password) {
    if (!isSupabaseConfigured) return { error: { message: 'Supabase 未配置' } }

    loading.value = true
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    loading.value = false

    if (!error && data.user) {
      user.value = data.user
      session.value = data.session
      isGuest.value = false
    }
    return { data, error }
  }

  // 退出登录
  async function signOut() {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut()
    }
    user.value = null
    session.value = null
    isGuest.value = false
  }

  // 访客模式
  function enterGuestMode() {
    isGuest.value = true
    user.value = null
  }

  return {
    user, session, isGuest, loading, guestNickname,
    isLoggedIn, userId, nickname,
    init, signUp, signIn, signOut, enterGuestMode, setGuestNickname
  }
})
