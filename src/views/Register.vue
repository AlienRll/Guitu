<template>
  <div class="auth-page">
    <div class="auth-card">
      <div class="auth-brand">
        <div class="auth-logo">🌱</div>
        <h1>归途</h1>
        <p>把记录放到云上，换设备也不会丢</p>
      </div>

      <el-form :model="form" :rules="rules" ref="formRef" @submit.prevent="handleRegister">
        <el-form-item prop="nickname">
          <el-input v-model="form.nickname" placeholder="想被怎么称呼（会出现在每天的问候里）" size="large">
            <template #prefix><span class="input-emoji">🌿</span></template>
          </el-input>
        </el-form-item>
        <el-form-item prop="email">
          <el-input v-model="form.email" placeholder="邮箱地址" size="large">
            <template #prefix><span class="input-emoji">📮</span></template>
          </el-input>
        </el-form-item>
        <el-form-item prop="password">
          <el-input v-model="form.password" type="password" placeholder="设置密码（至少 6 位）" size="large" show-password>
            <template #prefix><span class="input-emoji">🔑</span></template>
          </el-input>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" size="large" :loading="authStore.loading" @click="handleRegister" style="width: 100%">
            开始使用 💚
          </el-button>
        </el-form-item>
      </el-form>

      <p class="register-note">
        只需要这三项。我们不发广告邮件，也不会把你的记录给别人看。
      </p>

      <div class="auth-footer">
        <router-link to="/login">已经有账号了？去登录</router-link>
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
  nickname: '',
  email: '',
  password: ''
})

const rules = {
  nickname: [{ required: true, message: '写个称呼吧，一个字也行', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式好像不太对', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请设置密码', trigger: 'blur' },
    { min: 6, message: '密码至少 6 位', trigger: 'blur' }
  ]
}

async function handleRegister() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  const { error } = await authStore.signUp(form.email, form.password, form.nickname)
  if (error) {
    ElMessage.error(error.message || '没注册上，再试一次')
  } else {
    motivation.load()
    motivation.celebrate({
      tone: 'full',
      emoji: '🌱',
      title: `欢迎你，${form.nickname}`,
      text: '从这里开始，每一条记录归途都会替你记着。慢慢来，好的机会值得等待。',
      cta: '好，开始记录'
    })
    router.push('/')
  }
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
.auth-brand { text-align: center; margin-bottom: 26px; }
.auth-logo { font-size: 34px; margin-bottom: 6px; animation: floaty 5s ease-in-out infinite; }
.auth-brand h1 { font-size: 23px; font-weight: 700; letter-spacing: 2px; }
.auth-brand p { color: var(--text-secondary); font-size: 12.5px; margin-top: 6px; }
.register-note { font-size: 11.5px; color: var(--text-light); line-height: 1.8; text-align: center; }
.auth-footer { text-align: center; margin-top: 16px; }
.auth-footer a { color: var(--primary-dark); text-decoration: none; font-size: 13px; }
.auth-footer a:hover { text-decoration: underline; }
.input-emoji { font-size: 18px; line-height: 1; }
</style>
