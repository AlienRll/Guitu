<template>
  <div v-if="item" class="celebrate-layer" :class="'tone-' + item.tone">
    <!-- 全屏庆祝：飘落的小叶子 + 一张温柔的卡片 -->
    <template v-if="item.tone === 'full'">
      <div class="petals" aria-hidden="true">
        <span
          v-for="p in petals"
          :key="p.key"
          class="petal"
          :style="p.style"
        >{{ p.char }}</span>
      </div>
      <div class="celebrate-card" role="status" @click="close">
        <div class="celebrate-halo"></div>
        <div class="celebrate-emoji">{{ item.emoji }}</div>
        <div v-if="item.title" class="celebrate-title">{{ item.title }}</div>
        <div class="celebrate-text">{{ item.text }}</div>
        <button class="celebrate-btn" @click.stop="close">{{ item.cta }}</button>
        <div class="celebrate-skip">点任意位置关闭</div>
      </div>
    </template>

    <!-- 轻提示：高频操作用，不打断、不遮挡 -->
    <div v-else class="soft-toast" role="status" @click="close">
      <span class="soft-emoji">{{ item.emoji }}</span>
      <span class="soft-text">{{ item.text }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch, onUnmounted } from 'vue'
import { useMotivationStore } from '../stores/motivation'

const motivation = useMotivationStore()
const item = computed(() => motivation.current)

const LEAF_CHARS = ['🌿', '🍃', '✨', '💚', '🌱', '⭐️', '🌸']
const petals = ref([])
let timer = null

function makePetals() {
  petals.value = Array.from({ length: 18 }, (_, i) => ({
    key: i,
    char: LEAF_CHARS[i % LEAF_CHARS.length],
    style: {
      left: `${Math.random() * 100}%`,
      fontSize: `${14 + Math.random() * 16}px`,
      animationDuration: `${2.6 + Math.random() * 2.2}s`,
      animationDelay: `${Math.random() * 1.1}s`,
      opacity: 0.55 + Math.random() * 0.45
    }
  }))
}

function close() {
  motivation.closeCurrent()
}

watch(
  () => item.value?.id,
  (id) => {
    clearTimeout(timer)
    if (!id) return
    if (item.value.tone === 'full') {
      makePetals()
      timer = setTimeout(close, 7000)
    } else {
      timer = setTimeout(close, 2800)
    }
  },
  { immediate: true }
)

onUnmounted(() => clearTimeout(timer))
</script>

<style scoped>
.celebrate-layer {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: layerIn 0.25s ease;
}
@keyframes layerIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* ===== 全屏庆祝 ===== */
.tone-full {
  background: rgba(58, 55, 48, 0.32);
  backdrop-filter: blur(3px);
  cursor: pointer;
}
.celebrate-card {
  position: relative;
  width: min(360px, calc(100vw - 48px));
  padding: 40px 28px 26px;
  text-align: center;
  background: var(--card-grad);
  background-color: var(--card);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  box-shadow: 0 18px 60px rgba(58, 55, 48, 0.28);
  animation: popIn 0.42s cubic-bezier(0.34, 1.56, 0.64, 1);
  overflow: hidden;
}
.celebrate-halo {
  position: absolute;
  top: -70px; left: 50%;
  transform: translateX(-50%);
  width: 220px; height: 220px;
  background: radial-gradient(circle, var(--primary-light) 0%, rgba(255, 244, 231, 0) 68%);
  pointer-events: none;
}
.celebrate-emoji {
  position: relative;
  font-size: 58px;
  line-height: 1;
  margin-bottom: 16px;
  animation: floaty 3.2s ease-in-out infinite;
}
.celebrate-title {
  position: relative;
  font-size: 17px;
  font-weight: 700;
  color: var(--primary-dark);
  margin-bottom: 8px;
  letter-spacing: 0.3px;
}
.celebrate-text {
  position: relative;
  font-size: 13.5px;
  color: var(--text-secondary);
  line-height: 1.85;
  margin-bottom: 22px;
}
.celebrate-btn {
  position: relative;
  width: 100%;
  padding: 11px;
  border: none;
  border-radius: var(--radius-sm);
  background: var(--primary-grad);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(61, 156, 129, 0.28);
  transition: var(--transition);
}
.celebrate-btn:hover { transform: translateY(-1px); box-shadow: var(--shadow-glow); }
.celebrate-skip {
  position: relative;
  margin-top: 12px;
  font-size: 11px;
  color: var(--text-light);
}

/* 飘落的叶子 */
.petals { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.petal {
  position: absolute;
  top: -8%;
  animation-name: petalFall;
  animation-timing-function: linear;
  animation-fill-mode: both;
}
@keyframes petalFall {
  0% { transform: translateY(-10vh) rotate(0deg); opacity: 0; }
  12% { opacity: 1; }
  100% { transform: translateY(110vh) rotate(320deg); opacity: 0; }
}

/* ===== 轻提示 ===== */
.tone-soft {
  pointer-events: none;
  align-items: flex-end;
  padding-bottom: 96px;
  background: none;
}
.soft-toast {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: min(420px, calc(100vw - 32px));
  padding: 12px 18px;
  background: var(--card);
  border: 1px solid var(--primary-muted);
  border-left: 3px solid var(--primary);
  border-radius: var(--radius);
  box-shadow: var(--shadow-hover);
  cursor: pointer;
  animation: toastUp 0.32s cubic-bezier(0.34, 1.4, 0.64, 1);
}
.soft-emoji { font-size: 18px; flex-shrink: 0; }
.soft-text { font-size: 13px; color: var(--text); line-height: 1.6; }
@keyframes toastUp {
  from { opacity: 0; transform: translateY(16px) scale(0.96); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@media (max-width: 768px) {
  .tone-soft { padding-bottom: 88px; }
}
</style>
