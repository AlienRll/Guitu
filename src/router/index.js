import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { guest: true }
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('../views/Register.vue'),
    meta: { guest: true }
  },
  {
    path: '/',
    component: () => import('../views/Layout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: () => import('../views/Dashboard.vue')
      },
      {
        path: 'kanban',
        name: 'Kanban',
        component: () => import('../views/Kanban.vue')
      },
      {
        path: 'interview',
        name: 'Interview',
        component: () => import('../views/Interview.vue')
      },
      {
        path: 'offer',
        name: 'Offer',
        component: () => import('../views/Offer.vue')
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('../views/Settings.vue')
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

let authInitialized = false

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()

  // 首次进入时等待 auth 初始化完成，避免 session 还没恢复就被跳转到登录页
  if (!authInitialized) {
    await authStore.init()
    authInitialized = true
  }

  if (to.meta.requiresAuth && !authStore.isLoggedIn) {
    if (authStore.isGuest) {
      next()
    } else {
      next({ name: 'Login' })
    }
  } else if (to.meta.guest && authStore.isLoggedIn && !authStore.isGuest) {
    next({ name: 'Dashboard' })
  } else {
    next()
  }
})

export default router
