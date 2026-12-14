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

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()

  if (to.meta.requiresAuth && !authStore.isLoggedIn) {
    // 未登录，跳转到登录页（或访客模式直接进入）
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
