# Claudio 架构文档

## 项目概览

Claudio 是一个本地运行的个人音乐 Agent 系统。用户通过文字对话控制音乐播放，AI 理解意图后调用 QQ Music API 搜索并播放歌曲，同时学习用户偏好以优化推荐。

## 技术栈

| 层 | 技术 | 说明 |
|---|------|------|
| 前端 | React 19 + Vite 6 + TypeScript | SPA，通过 proxy 调用后端 |
| 状态管理 | Zustand 5 | 单 store 管理播放器 + 对话 |
| 样式 | Tailwind CSS 4 | 自定义终端风格 |
| 后端 | Express + TypeScript (ESM) | tsx watch 开发，tsc 构建 |
| AI | @anthropic-ai/sdk + DashScope 代理 | GLM-5.1 通过 Anthropic 兼容接口 |
| 音乐 | qq-music-api | QQ 音乐搜索 + VIP 播放链接 |
| 持久化 | JSON 文件 | state.json / preferences.json / history.json |
| 开发 | npm workspaces + concurrently | `npm run dev` 同时启动前后端 |

## 目录结构

```
claudio/
├── package.json              # monorepo root (workspaces)
├── .env                      # 全局环境变量
├── PRD.md                    # 产品需求文档
├── Project.md                # 功能进度追踪
├── Framework.md              # 本文件
│
├── server/
│   ├── package.json          # ESM, tsx watch
│   ├── tsconfig.json
│   ├── src/
│   │   ├── index.ts          # Express 入口，注册路由 + dotenv
│   │   ├── routes/
│   │   │   ├── health.ts     # GET /api/health
│   │   │   ├── player.ts     # GET /api/now, POST /api/play/pause/next
│   │   │   ├── chat.ts       # POST /api/chat
│   │   │   └── feedback.ts   # POST /api/feedback, GET /api/preferences
│   │   ├── routes/
│   │   │   ├── health.ts     # GET /api/health
│   │   │   ├── player.ts     # GET /api/now, POST /api/play/pause/next
│   │   │   ├── chat.ts       # POST /api/chat
│   │   │   ├── feedback.ts   # POST /api/feedback, GET /api/preferences
│   │   │   ├── weather.ts    # GET /api/weather
│   │   │   └── plan.ts       # GET /api/plan/today, POST /api/plan/generate
│   │   ├── services/
│   │   │   ├── claude.ts     # AI Agent 核心（askClaude + executeActions）
│   │   │   ├── music.ts      # QQ Music API（search + url + detail）
│   │   │   └── weather.ts    # OpenWeather API（10 分钟缓存 + 情绪映射）
│   │   ├── store/
│   │   │   ├── state.ts      # 播放状态读写（state.json）
│   │   │   ├── preferences.ts # 偏好读写（preferences.json + history.json）
│   │   │   ├── plan.ts       # 每日音乐计划读写（today-plan.json）
│   │   │   └── qq-music-api.d.ts  # CJS 模块类型声明
│   │   └── types/
│   │       └── qq-music-api.d.ts
│   └── data/
│       ├── state.json        # 当前播放状态 + 队列
│       ├── preferences.json  # 用户偏好（liked/disliked/favoriteArtists）
│       ├── history.json      # 播放历史（最近 200 条）
│       └── today-plan.json   # 每日音乐计划
│
├── frontend/
│   ├── package.json
│   ├── vite.config.ts        # proxy /api → localhost:3000
│   ├── src/
│   │   ├── App.tsx           # 根组件（audio 元素 + layout）
│   │   ├── main.tsx          # React 入口
│   │   ├── api/
│   │   │   └── client.ts     # fetch API 调用封装
│   │   ├── store/
│   │   │   └── playerStore.ts # Zustand store（播放 + 对话 + 偏好）
│   │   ├── components/
│   │   │   ├── PlayerCard.tsx # 歌曲卡片 + 控制按钮
│   │   │   ├── AgentChat.tsx  # 对话界面
│   │   │   ├── WeatherCard.tsx # 天气信息卡片
│   │   │   ├── PlanTimeline.tsx # 今日音乐计划时间轴
│   │   ├── mock/
│   │   │   └── data.ts       # 后端离线时的 mock 数据
```

## 数据流

### 1. 用户对话 → 音乐播放

```
用户输入 "播放卢广仲的我爱你"
  │
  ├─ frontend AgentChat → sendMessage(msg)
  │   ├─ apiChat(msg) → POST /api/chat { message }
  │   │
  ├─ server chat.ts → askClaude(message)
  │   │
  │   ├─ 有 CLAUDE_API_KEY?
  │   │   ├─ Yes → Anthropic SDK → GLM-5.1 返回 JSON
  │   │   │   (处理 thinking block, 取 text block)
  │   │   ├─ No  → mockAskClaude(message) 关键词匹配
  │   │
  │   ├─ parseResponse(text) → { intent, music_query, actions, ... }
  │   │
  ├─ executeActions(result)
  │   ├─ action.type === "search_music"
  │   │   ├─ findPlayableSongs(keyword, 5)
  │   │   │   ├─ searchSongs(keyword) → QQ Music API
  │   │   │   ├─ getSongUrl(songmid) → 128kbps MP3 URL
  │   │   │   ├─ 精确搜索(含空格/的): 按相关性排序
  │   │   │   ├─ 模糊搜索: 随机翻页 + shuffle
  │   │   │   ├─ 返回 Song[] (最多5首)
  │   │   │
  │   │   ├─ setQueue(songs) → state.json
  │   │   ├─ addAndPlay(songs[0]) → state.json
  │   │
  │   ├─ action.type === "save_preference"
  │   │   ├─ addLike(song, scene) → preferences.json
  │   │   ├─ addHistory(song, scene, mood, 'like') → history.json
  │   │
  │   ├─ action.type === "remove_preference"
  │   │   ├─ addDislike(song, scene) → preferences.json
  │   │   ├─ addHistory(song, scene, mood, 'dislike') → history.json
  │   │
  │   ├─ action.type === "play" → play()
  │   ├─ action.type === "pause" → pause()
  │   ├─ action.type === "next" → next()
  │   │
  ├─ res.json(enriched) → { reply, song, isPlaying, reason, ... }
  │
  ├─ frontend playerStore → set({ currentSong, isPlaying, messages, ... })
  │   ├─ App.tsx audio.src = song.url → 实际播放
```

### 2. 用户点击 Like/Dislike

```
前端按钮 → playerStore.like() / dislike()
  │
  ├─ apiFeedback(songId, type) → POST /api/feedback
  │   ├─ addLike / addDislike → preferences.json
  │   ├─ addHistory → history.json
  │
  ├─ dislike 同时调用 next() 切歌
```

### 3. AI Agent 上下文构建

```
buildContext(message) 每次对话时构建:
  ├─ 当前时间 + 时段分析
  ├─ 当前播放歌曲 + 状态
  ├─ 推荐理由
  ├─ 天气（占位数据）
  ├─ 用户偏好摘要（favoriteArtists + 最近5条喜欢/不喜欢）
  │
  → 作为 user message 发送给 AI
```

## 核心模块说明

### server/src/services/claude.ts — Agent 核心

| 函数 | 职责 |
|------|------|
| `askClaude(message)` | 构建上下文 → 调用 AI → 解析 JSON 响应 |
| `executeActions(result)` | 执行 actions（search_music/play/pause/next/save_preference/remove_preference） |
| `buildContext(message)` | 组合时间/状态/偏好为上下文文本 |
| `parseResponse(text)` | 三层 JSON 解析：直接解析 → markdown code block → 正则提取 |
| `mockAskClaude(message)` | 关键词匹配 fallback |

AI 响应格式:
```json
{
  "intent": "play_music | pause | next | save_preference | remove_preference | ...",
  "scene": "morning | study | work | exercise | relax | sleep | ...",
  "mood": "calm_focus | bright_gentle | energetic | relaxing | ...",
  "music_query": "卢广仲 我爱你",
  "actions": [{ "type": "search_music", "payload": { "keyword": "..." } }],
  "reply": "好的，为您播放...",
  "reason": "用户明确指定了歌手和歌曲"
}
```

### server/src/services/music.ts — QQ Music API

| 函数 | 职责 |
|------|------|
| `searchSongs(keyword, pageNo)` | 搜索歌曲，返回 songmid/name/singer/albummid |
| `getSongUrl(songMid)` | 获取 128kbps MP3 播放链接 |
| `getSongDetail(songMid)` | 获取歌曲详情 |
| `findPlayableSongs(keyword, count)` | 搜索 + 逐首验证可播放性，返回 Song[] |

搜索策略:
- 精确搜索（关键词含空格或"的"）: pageNo=1, 按相关性排序
- 模糊搜索: 随机 pageNo(1-3), shuffle 结果

### server/src/store/state.ts — 播放状态

| 函数 | 职责 |
|------|------|
| `getState()` | 读取 state.json |
| `play(songId?)` | 播放指定歌曲或恢复播放 |
| `pause()` | 暂停 |
| `next()` | 切到队列下一首 |
| `addAndPlay(song)` | 加入队列并播放 |
| `setQueue(songs)` | 替换整个队列 |

### server/src/store/preferences.ts — 用户偏好

| 函数 | 职责 |
|------|------|
| `getPreferences()` | 读取 preferences.json |
| `addLike(song, scene)` | 添加喜欢，自动移出 disliked，记录 favoriteArtists |
| `addDislike(song, scene)` | 添加不喜欢，自动移出 liked，移除 favoriteArtists |
| `getHistory()` | 读取 history.json |
| `addHistory(song, scene, mood, feedback)` | 记录播放历史，保留最近 200 条 |

## HTTP API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/health` | 服务健康检查 |
| GET | `/api/now` | 当前播放状态 + 队列 |
| POST | `/api/play` | 播放（可选 songId） |
| POST | `/api/pause` | 暂停 |
| POST | `/api/next` | 下一首 |
| POST | `/api/chat` | Agent 对话 `{ message }` |
| POST | `/api/feedback` | 用户反馈 `{ songId, feedback, scene }` |
| GET | `/api/preferences` | 获取偏好数据 |
| GET | `/api/weather` | 天气数据（含 10 分钟缓存） |
| GET | `/api/plan/today` | 今日音乐计划 |
| POST | `/api/plan/generate` | AI 生成今日计划 |
| POST | `/api/tts` | 文字转语音 |
| GET | `/api/tts/file/:filename` | 获取语音文件 |
| PUT | `/api/preferences` | 更新用户偏好 |
| WebSocket | `/ws` | 实时状态推送 |

## 前端状态管理

单一 Zustand store (`playerStore.ts`) 管理:

| 字段 | 类型 | 说明 |
|------|------|------|
| `currentSong` | Song \| null | 当前播放歌曲 |
| `isPlaying` | boolean | 播放状态 |
| `queue` | Song[] | 播放队列 |
| `progress` | number | 播放进度（秒） |
| `reason` | string | 推荐理由 |
| `messages` | ChatMessage[] | 对话历史 |
| `isThinking` | boolean | AI 是否在思考 |

音频播放由 App.tsx 的 `<audio>` 元素处理，不通过 store。

## 环境变量

| 变量 | 必需 | 说明 |
|------|------|------|
| `PORT` | No | 服务端口，默认 3000 |
| `CLAUDE_API_KEY` | Yes | AI API key（当前为阿里云 DashScope） |
| `CLAUDE_BASE_URL` | Yes* | AI API 代理地址（自定义代理时需要） |
| `CLAUDE_MODEL` | No | AI 模型名，默认 claude-sonnet-4-20250514 |
| `QQ_MUSIC_COOKIE` | Yes | QQ 音乐 VIP Cookie（获取播放链接） |
| `OPENWEATHER_API_KEY` | No | 天气 API（未配置） |
| `FISH_AUDIO_API_KEY` | No | TTS API（未配置） |

*当使用 Anthropic 官方 API 时不需要 BASE_URL；使用代理服务时必须配置。

## 开发与运行

```bash
# 安装依赖
npm install

# 同时启动前后端开发服务器
npm run dev

# 仅启动后端
npm run dev -w server

# 仅启动前端
npm run dev -w frontend

# 构建
npm run build
```

前端开发服务器（Vite）通过 proxy 将 `/api` 请求转发到后端 `localhost:3000`，无需 CORS 配置。

## 待扩展模块

按 PRD 第三阶段规划，以下模块尚未实现:

| 模块 | 文件 | 职责 |
|------|------|------|
| 日程 | `server/src/services/calendar.ts` | 飞书日程 API → Agent 上下文 |
| UPnP | `server/src/services/upnp.ts` | DLNA/UPnP 家庭音响推送 |
| 情绪 | `server/src/services/emotion.ts` | 情绪识别与映射 |
| 向量 | `server/src/services/vector.ts` | 本地向量数据库记忆 |
| 周报 | `server/src/services/weekly.ts` | 每周音乐报告生成 |