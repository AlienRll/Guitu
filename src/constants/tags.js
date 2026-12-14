/* 标签与渠道的视觉语言：用一点图形让记录看起来更温和、更像手账 */

export const AVAILABLE_TAGS = ['双休', '五险一金', '年终奖', '包住', '餐补', '离家近']

export const TAG_EMOJI = {
  '双休': '🌤️',
  '五险一金': '🛡️',
  '年终奖': '🧧',
  '包住': '🏠',
  '餐补': '🍚',
  '离家近': '🚶',
  '单休': '🌙'
}

export const TAG_CLASS = {
  '双休': 'tag-green',
  '五险一金': 'tag-blue',
  '年终奖': 'tag-amber',
  '包住': 'tag-blue',
  '餐补': 'tag-green',
  '离家近': 'tag-green',
  '单休': 'tag-amber'
}

export const CHANNELS = ['Boss直聘', '智联', '拉勾', '内推', '微信群', '其他']

export const CHANNEL_EMOJI = {
  'Boss直聘': '🅱️',
  '智联': '📋',
  '拉勾': '🪜',
  '内推': '🤲',
  '微信群': '💬',
  '其他': '📌'
}

export function tagEmoji(tag) {
  return TAG_EMOJI[tag] || '🏷️'
}

export function tagClass(tag) {
  return TAG_CLASS[tag] || 'tag-gray'
}

export function channelEmoji(channel) {
  return CHANNEL_EMOJI[channel] || '📌'
}

/* 面试准备清单默认项：新建面试时自动带上，用户不用从零想 */
export const DEFAULT_PREP_CHECKLIST = [
  { text: '打印一份纸质简历', done: false },
  { text: '了解公司主营业务', done: false },
  { text: '准备 1 分钟自我介绍', done: false },
  { text: '确认着装与路线', done: false },
  { text: '想好要反问的 2 个问题', done: false }
]

export function defaultChecklist() {
  return DEFAULT_PREP_CHECKLIST.map(item => ({ ...item }))
}
