# Claudio 项目进度

对照 PRD.md 记录已实现与待实现功能。每次完成新功能后更新此文件。

---

## 已实现

### Step 1 — 项目结构
- frontend / server monorepo（npm workspaces）
- `.env` + `.env.example`
- Vite + Express + TypeScript + Tailwind CSS

### Step 2 — 后端基础服务
- Express server（`server/src/index.ts`）
- `GET /api/health` — 健康检查
- `GET /api/now` — 当前播放状态
- `POST /api/play` — 播放
- `POST /api/pause` — 暂停
- `POST /api/next` — 下一首
- `POST /api/chat` — Agent 对话

### Step 3 — 前端播放器
- React 播放器页面（PlayerCard + AgentChat）
- 聊天输入框
- 当前歌曲信息（名称、歌手、封面、进度）
- 播放 / 暂停 / 下一首按钮
- Zustand 状态管理

### Step 4 — Agent 智能决策
- Claude 模块（`server/src/services/claude.ts`）
- 结构化 JSON 输出（intent, scene, mood, music_query, actions, reply, reason）
- Agent System Prompt
- 支持自定义 API base URL（阿里云 DashScope / 智谱 GLM-5.1）
- 处理 thinking block（GLM-5.1 返回格式兼容）
- Mock agent fallback（关键词匹配，无 API key 时使用）

### Step 5 — QQ 音乐 API 接入
- `server/src/services/music.ts` — QQ Music API
- 搜索歌曲（`searchSongs`）
- 获取播放链接（`getSongUrl`）
- 获取歌曲详情（`getSongDetail`）
- 批量查找可播放歌曲（`findPlayableSongs`）
- VIP Cookie 配置（`.env` QQ_MUSIC_COOKIE）
- 精确搜索优化：歌手+歌名时按相关性排序，模糊搜索时随机翻页+打乱

### Step 6 — 用户偏好系统
- `server/src/store/preferences.ts` — 偏好持久化
- `server/src/routes/feedback.ts` — POST /api/feedback + GET /api/preferences
- like / dislike 持久化（`server/data/preferences.json`）
- 播放历史记录（`server/data/history.json`，最近 200 条）
- favoriteArtists / dislikedArtists 自动更新
- Agent buildContext 包含偏好摘要（喜欢的歌手、最近喜欢/不喜欢）
- 前端 like/dislike 按钮调用后端 API
- Agent 处理 save_preference / remove_preference actions

### Step 7 — 天气感知与每日计划
- `server/src/services/weather.ts` — OpenWeather API 集成（带 10 分钟缓存）
- `server/src/routes/weather.ts` — GET /api/weather
- `server/src/store/plan.ts` — 每日音乐计划持久化（today-plan.json）
- `server/src/routes/plan.ts` — GET /api/plan/today + POST /api/plan/generate
- 天气→情绪映射（mapWeatherToMood）
- buildContext 包含真实天气数据 + 天气情绪倾向 + 今日计划摘要
- 前端 WeatherCard 组件（显示天气 + 温度 + 描述 + 图标）
- 前端 PlanTimeline 组件（5 个时段 + 当前时段高亮 + 播放按钮 + 重新生成）
- App.tsx 集成 WeatherCard + PlanTimeline

### Step 8 — UI 优化与 PWA ✅ 已完成
- 复古终端电台控制台风格重设计
- 虚线边框卡片（dashed-card / dashed-card-sm / dashed-card-active）
- 手绘圆角边框（hand-drawn / hand-drawn-sm）
- CRT 扫描线 + 暗角效果（scanlines + crt-vignette）
- 霓虹发光效果（glow-orange / glow-green / glow-yellow）
- 按钮脉冲动画（btn-pulse）
- label-tag 组件样式（黄色小标签）
- 渐变进度条（orange → yellow → green）
- 移动端安全区域适配（safe-bottom + 100dvh）
- 动态场景栏（根据时间自动判断场景）
- PWA manifest.json（standalone 模式）
- Service Worker（静态资源缓存优先，API 网络优先 + 缓存降级）
- Apple mobile web app 支持
- SVG 图标（terminal style C logo）

---

## 待实现

### Step 7 — 天气感知与每日计划 ✅ 已完成
- OpenWeather API 接入（`server/src/services/weather.ts`）
- `GET /api/weather` — 天气数据
- buildContext 包含真实天气数据 + 天气情绪倾向 + 今日计划摘要
- `GET /api/plan/today` — 今日音乐计划
- `POST /api/plan/generate` — 生成今日计划
- 前端 WeatherCard + PlanTimeline 组件

### Step 8 — UI 优化与 PWA ✅ 已完成
- 复古终端电台风格 + 虚线边框 + CRT 效果 + PWA 支持

### 第二阶段功能 ✅ 已完成
- WebSocket 实时状态同步（`server/src/ws.ts` + 前端 playerStore）
- node-cron 定时调度（`server/src/services/scheduler.ts`）
  - 每天 07:00 自动生成今日音乐计划
  - 5 个时段自动触发播放建议（07:30/09:00/12:00/18:00/22:30）
  - 通过 WebSocket 推送调度通知
- Fish Audio TTS 语音合成（`server/src/services/tts.ts` + `server/src/routes/tts.ts`）
  - POST /api/tts — 文字转语音
  - GET /api/tts/file/:filename — 获取语音文件
  - 前端播放语音按钮 + 浏览器 speechSynthesis 降级
- 语音输入（浏览器 Web Speech API / SpeechRecognition）
  - MIC 按钮实现：点击开始/停止录音
  - 语音识别自动发送消息
  - 录音状态指示（红色脉冲动画）
  - 兼容性检测（不支持时禁用按钮）
- 偏好设置页（`frontend/src/components/SettingsPanel.tsx`）
  - 喜欢的歌手/风格（可添加/删除）
  - 语言偏好（中文/英文/日文/韩文开关）
  - BPM 偏好（早晨/学习/夜晚）
  - 场景关键词设置
  - 喜欢/不喜欢统计
  - 后端 PUT /api/preferences — 更新偏好
- 移动端适配完善
  - 底部导航栏（RADIO / AGENT / PREFS 三标签切换）
  - 触摸友好按钮尺寸（min 44px）
  - 输入框防缩放（font-size: 16px）
  - 横屏模式优化（禁用 CRT 效果）
  - 安全区域适配完善

### 第三阶段功能
- 飞书日程接入
- UPnP / DLNA 播放
- 情绪识别
- 长期音乐画像
- 每周音乐报告
- 智能歌单创建
- 多场景模式
- 本地向量数据库记忆

---

## 部分/未完成 → ✅ 全部已完成

### 播放器功能（对照 PRD 6.1）
- [x] 显示歌曲名称、歌手、封面
- [x] 播放 / 暂停 / 下一首 / 上一首
- [x] 播放队列
- [x] 收藏（like）+ 不喜欢（dislike）
- [x] 推荐理由
- [x] 音量调节（slider + 同步 audio volume）
- [x] 播放进度拖动（点击进度条 seek）

### 音乐搜索（对照 PRD 6.2）
- [x] 关键词搜索
- [x] 歌手搜索
- [x] 获取播放链接
- [x] 获取封面
- [x] 推荐队列（5首）
- [x] 歌单搜索（generate_playlist action，生成 10 首歌队列）
- [x] 歌词获取（GET /api/lyrics，LRC 格式解析为纯文本）
- [x] 相似歌曲推荐（GET /api/similar，基于歌手+风格搜索）

### Agent 意图理解（对照 PRD 6.3）
- [x] 播放音乐
- [x] 暂停音乐
- [x] 切歌
- [x] 保存偏好
- [x] 删除偏好
- [x] 情绪推荐
- [x] 时间段推荐
- [x] 精确搜索（歌手+歌名）
- [x] 根据天气推荐
- [x] 根据日程推荐（schedule_recommend intent）
- [x] 生成歌单（generate_playlist action + mock 关键词匹配）
- [x] 生成每日计划

### 用户偏好（对照 PRD 6.4）
- [x] favoriteArtists
- [x] dislikedArtists
- [x] liked songs 列表
- [x] disliked songs 列表
- [x] 场景标记
- [x] 时间戳
- [x] favoriteGenres
- [x] preferredBPM（按场景：morning / study / night）
- [x] scenePreferences（study / sleep / exercise / commute / relax）
- [x] languagePreference（chinese / english / japanese / korean）

---

## 环境变量配置

| 变量 | 状态 | 说明 |
|------|------|------|
| PORT | ✅ | 3000 |
| CLAUDE_API_KEY | ✅ | 阿里云 DashScope |
| CLAUDE_BASE_URL | ✅ | https://dashscope.aliyuncs.com/apps/anthropic |
| CLAUDE_MODEL | ✅ | glm-5.1 |
| QQ_MUSIC_COOKIE | ✅ | VIP 账号 |
| OPENWEATHER_API_KEY | ✅ | 已配置（key 激活中，约需 2 小时） |
| FISH_AUDIO_API_KEY | ❌ | 未配置（TTS 使用浏览器 speechSynthesis 降级） |