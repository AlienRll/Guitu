# 归途 JobTracker

返乡求职者的个人求职工作台。把已经找到的机会管起来，把下一步讲清楚。

## 技术栈

- **前端**：Vue 3 (Composition API) + Vite
- **路由**：Vue Router 4
- **状态管理**：Pinia
- **UI 框架**：Element Plus
- **后端**：Supabase (PostgreSQL + Auth + RLS)
- **部署**：Vercel / Netlify

## 快速开始

### 1. 安装依赖

```bash
cd guitu-app
npm install
```

### 2. 配置 Supabase

1. 前往 [supabase.com](https://supabase.com) 注册并创建免费项目
2. 在 Supabase 后台 SQL Editor 中执行 `supabase-schema.sql` 建表
3. 复制项目 URL 和 Anon Key：

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入你的 Supabase 配置：

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

> 不配置 Supabase 也能运行，会自动进入**访客模式**（使用本地 mock 数据）。

### 3. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:5173

### 4. 部署上线

推送到 GitHub 后，在 [Vercel](https://vercel.com) 导入仓库即可一键部署。

## 项目结构

```
src/
├── main.js              # 入口
├── App.vue              # 根组件
├── supabase/
│   └── client.js        # Supabase 客户端
├── router/
│   └── index.js         # 路由配置
├── stores/
│   ├── auth.js          # 认证状态
│   ├── applications.js  # 投递记录
│   └── interviews.js    # 面试记录
├── views/
│   ├── Layout.vue       # 主布局（侧边栏 + 内容区）
│   ├── Login.vue        # 登录
│   ├── Register.vue     # 注册
│   ├── Dashboard.vue    # 求职总览
│   ├── Kanban.vue       # 投递看板
│   ├── Interview.vue    # 面试中心
│   ├── Offer.vue        # Offer 对比
│   └── Settings.vue     # 设置/数据导出
├── components/
│   └── ApplicationDrawer.vue  # 新增投递抽屉
└── styles/
    └── global.css       # 设计系统 CSS 变量
```

## 核心功能

- 📊 **求职总览**：打开就知道下一场面试、待跟进事项
- 📋 **投递看板**：拖拽管理投递状态，本地视角标签
- 🎯 **面试中心**：准备清单、复盘打分
- ⚖️ **Offer 对比**：按权重个性化比较
- 📥 **数据导出**：JSON 格式备份，不怕数据丢失
- 🌙 **暗色模式**：深夜宁静主题
- 📱 **移动端适配**：底部 TabBar + 响应式布局
