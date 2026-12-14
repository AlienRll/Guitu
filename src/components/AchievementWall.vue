<template>
  <div class="wall" :class="{ compact }">
    <div class="wall-header">
      <div class="section-title">🎖️ 成长足迹</div>
      <div class="wall-count">已点亮 {{ motivation.badgeCount }} / {{ motivation.badges.length }}</div>
    </div>

    <div class="streak-row">
      <div class="streak-chip">
        <span class="streak-emoji">🔥</span>
        <div class="streak-text">
          <strong>{{ motivation.streak }}</strong> 天连续记录
          <em>{{ streakHint }}</em>
        </div>
      </div>
      <div class="streak-chip">
        <span class="streak-emoji">🏡</span>
        <div class="streak-text">
          归途已陪你 <strong>{{ motivation.daysTogether }}</strong> 天
          <em>共 {{ motivation.totalRecordDays }} 天有记录</em>
        </div>
      </div>
    </div>

    <div class="badge-grid">
      <div
        v-for="badge in motivation.badges"
        :key="badge.id"
        class="badge-cell"
        :class="{ locked: !badge.unlockedAt }"
        :title="badge.unlockedAt ? `${badge.name} · ${badge.unlockedAt} 点亮` : `${badge.name} · ${badge.desc}`"
      >
        <div class="badge-emoji">{{ badge.unlockedAt ? badge.emoji : '🔒' }}</div>
        <div class="badge-name">{{ badge.name }}</div>
        <div class="badge-desc">{{ badge.unlockedAt ? badge.hint : badge.desc }}</div>
      </div>
    </div>

    <p class="wall-footer">
      徽章只来自你真实的记录，不催促、不比较，只是替你记住走过的路。
    </p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useMotivationStore } from '../stores/motivation'

defineProps({ compact: { type: Boolean, default: false } })

const motivation = useMotivationStore()

const streakHint = computed(() => {
  if (motivation.recordedToday) return '今天已经记录过啦'
  if (motivation.streak > 0) return '今天随手记一条就接上了'
  return '从今天的第一条记录开始'
})
</script>

<style scoped>
.wall-header { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 14px; }
.wall-count { font-size: 12px; color: var(--text-light); }

.streak-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 16px; }
.streak-chip {
  display: flex; align-items: center; gap: 10px;
  padding: 12px 14px;
  background: linear-gradient(135deg, var(--primary-light), var(--accent-light));
  border: 1px solid var(--border-light);
  border-radius: var(--radius-sm);
}
.streak-emoji { font-size: 20px; }
.streak-text { font-size: 12.5px; color: var(--text-secondary); line-height: 1.5; }
.streak-text strong { font-size: 16px; color: var(--primary-dark); font-weight: 700; margin-right: 2px; }
.streak-text em { display: block; font-style: normal; font-size: 11px; color: var(--text-light); }

.badge-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; }
.badge-cell {
  padding: 12px 6px;
  text-align: center;
  background: var(--card);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-sm);
  transition: var(--transition);
}
.badge-cell:not(.locked):hover { transform: translateY(-2px); box-shadow: var(--shadow-hover); border-color: var(--primary-muted); }
.badge-emoji { font-size: 24px; line-height: 1.2; }
.badge-name { font-size: 11.5px; font-weight: 600; margin-top: 4px; color: var(--text); }
.badge-desc { font-size: 10px; color: var(--text-light); margin-top: 2px; line-height: 1.5; }
.badge-cell.locked { background: var(--border-light); opacity: 0.72; }
.badge-cell.locked .badge-name { color: var(--text-light); font-weight: 500; }

.wall-footer { margin-top: 14px; font-size: 11px; color: var(--text-light); line-height: 1.7; }

.compact .badge-grid { grid-template-columns: repeat(5, 1fr); }

@media (max-width: 768px) {
  .badge-grid { grid-template-columns: repeat(3, 1fr); }
  .streak-row { grid-template-columns: 1fr; }
}
</style>
