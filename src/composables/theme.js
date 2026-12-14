import { ref } from 'vue'

/* 主题状态放在模块级，侧边栏和"我的"页面切换时才能保持同步 */
export const isDark = ref(localStorage.getItem('guitu_theme') === 'dark')

function apply() {
  document.body.setAttribute('data-theme', isDark.value ? 'dark' : '')
  // Element Plus 的暗色依赖 html.dark，两者一起切，组件才不会白一块
  document.documentElement.classList.toggle('dark', isDark.value)
  localStorage.setItem('guitu_theme', isDark.value ? 'dark' : 'light')
}

export function setTheme(dark) {
  isDark.value = !!dark
  apply()
}

export function toggleTheme() {
  setTheme(!isDark.value)
}

apply()
