<template>
  <div class="auth-page">
    <div class="auth-card">
      <div class="auth-brand">
        <div class="auth-logo">🏠</div>
        <h1>归途</h1>
        <p>回家找工作这件事，不用一个人扛着记</p>
      </div>

      <ul class="auth-points">
        <li><span>📮</span> 记下每一个投出去的机会</li>
        <li><span>🤝</span> 陪你把每场面试准备好</li>
        <li><span>🧭</span> 有 Offer 时帮你算清楚再决定</li>
      </ul>

      <el-form :model="form" :rules="rules" ref="formRef" @submit.prevent="handleLogin">
        <el-form-item prop="email">
          <el-input v-model="form.email" placeholder="邮箱地址" size="large">
            <template #prefix><span class="input-emoji">📮</span></template>
          </el-input>
        </el-form-item>
        <el-form-item prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="密码"
            size="large"
            show-password
          >
            <template #prefix><span class="input-emoji">🔑</span></template>
          </el-input>
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            size="large"
            :loading="authStore.loading"
            @click="handleLogin"
            style="width: 100%"
          >
            回到我的工作台
          </el-button>
        </el-form-item>
      </el-form>

      <div class="auth-footer">
        <router-link to="/register">还没有账号？注册一下</router-link>
        <el-divider>或者</el-divider>
        <el-button plain size="large" @click="enterGuest" style="width: 100%">
          👀 先随便看看（访客模式）
        </el-button>
        <p class="guest-hint">
          不注册也能完整使用，记录存在这台设备的浏览器里，刷新不会丢。<br>
          等你觉得顺手了，再注册同步到云端也不迟。
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useMotivationStore } from '../stores/motivation'
import { ElMessage } from 'element-plus'

const router = useRouter()
const authStore = useAuthStore()
const motivation = useMotivationStore()
const formRef = ref(null)

const form = reactive({
  email: '',
  password: ''
})

const rules = {
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式好像不太对', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少 6 位', trigger: 'blur' }
  ]
}

async function handleLogin() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  const { error } = await authStore.signIn(form.email, form.password)
  if (error) {
    ElMessage.error(error.message || '没登录上，再试一次')
  } else {
    ElMessage.success('欢迎回来，慢慢来就好')
    router.push('/')
  }
}

function enterGuest() {
  authStore.enterGuestMode()
  motivation.load()
  motivation.logActivity()
  router.push('/')
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-grad);
  padding: 20px;
}
.auth-card {
  background: var(--card-grad);
  background-color: var(--card);
  border-radius: var(--radius-lg);
  padding: 36px 34px;
  width: 100%;
  max-width: 420px;
  box-shadow: var(--shadow-hover);
  border: 1px solid var(--border-light);
  animation: fadeIn 0.4s ease;
}
.auth-brand { text-align: center; margin-bottom: 22px; }
.auth-logo { font-size: 34px; margin-bottom: 6px; animation: floaty 5s ease-in-out infinite; }
.auth-brand h1 { font-size: 23px; font-weight: 700; color: var(--text); letter-spacing: 2px; }
.auth-brand p { color: var(--text-secondary); font-size: 12.5px; margin-top: 6px; }

.auth-points { list-style: none; margin: 0 0 22px; padding: 14px 16px; background: var(--primary-light); border-radius: var(--radius-sm); }
.auth-points li { font-size: 12.5px; color: var(--primary-dark); line-height: 2; display: flex; align-items: center; gap: 8px; }

.auth-footer { text-align: center; margin-top: 14px; }
.auth-footer a { color: var(--primary-dark); text-decoration: none; font-size: 13px; }
.auth-footer a:hover { text-decoration: underline; }
.guest-hint { color: var(--text-light); font-size: 11.5px; margin-top: 12px; line-height: 1.85; }
:deep(.el-divider__text) { color: var(--text-light); font-size: 11.5px; }
.input-emoji { font-size: 18px; line-height: 1; }
</style>
