# Claudio

> 个人音乐电台 Agent — 根据偏好、天气、日程和心情，自动推荐并播放音乐。

一个复古终端风格的智能音乐助手。它通过 AI Agent 理解你的自然语言指令，结合天气、时间、偏好和情绪，为你挑选最合适的音乐。

![Claudio UI](界面设计.png)

## 功能

- **AI 对话** — 用自然语言控制播放："放点适合下雨天的歌"、"我不喜欢这首歌"
- **智能推荐** — 结合天气、时段、偏好和情绪自动推荐音乐
- **每日计划** — 生成一天的音乐播放计划（早/学习/午休/放松/睡眠）
- **偏好学习** — 喜欢/不喜欢按钮，Agent 会记住你的口味
- **歌词 & 相似推荐** — 查看歌词、发现相似歌曲
- **语音合成** — Agent 回复可以语音朗读（需 Fish Audio API）
- **语音输入** — 麦克风按钮，说话代替打字
- **PWA 支持** — 手机浏览器安装为独立 App
- **桌面快捷方式** — 双击一键启动 Chrome 独立窗口

## 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/YOUR_USERNAME/claudio.git
cd claudio
```

### 2. 配置环境变量

```bash
cp .env.example .env
```

然后编辑 `.env`，填入你的 API Key（见下方「环境变量说明」）。

### 3. 安装依赖

```bash
npm install
```

### 4. 启动开发服务器

```bash
npm run dev
```

启动后：
- 前端：http://localhost:5173（开发模式，热更新）
- 后端：http://localhost:3000（API + 静态文件服务）
- 健康检查：http://localhost:3000/api/health

### 5. 桌面启动（一键打开）

双击 `launch-claudio.bat`，自动启动 server + 打开 Chrome 独立窗口。

也可以在桌面创建快捷方式指向 `launch-claudio.bat`。

## 环境变量说明

| 变量 | 必需 | 说明 |
|------|------|------|
| `PORT` | 是 | 后端端口，默认 3000 |
| `CLAUDE_API_KEY` | 是 | AI API Key（Anthropic / DashScope / 其他兼容服务） |
| `CLAUDE_BASE_URL` | 否 | API 代理地址（使用 DashScope 等代理时需要） |
| `CLAUDE_MODEL` | 否 | 模型名称，默认 `claude-sonnet-4-20250514` |
| `QQ_MUSIC_COOKIE` | 推荐 | QQ 音乐 VIP Cookie（非 VIP 也可用，但部分歌曲无法播放） |
| `MUSIC_API_SOURCE` | 否 | 音乐源，默认 `qq` |
| `OPENWEATHER_API_KEY` | 否 | OpenWeatherMap API Key（免费，用于天气感知推荐） |
| `WEATHER_CITY` | 否 | 天气查询城市，默认 `Shanghai` |
| `FISH_AUDIO_API_KEY` | 否 | Fish Audio API Key（用于语音合成，不配置则无语音功能） |
| `DATABASE_URL` | 否 | 数据库路径，默认 `./data/state.db` |

### 获取 API Key

**AI Agent（必需）**
- Anthropic 官方：https://console.anthropic.com/
- 阿里云 DashScope（支持 GLM 等模型）：https://dashscope.aliyuncs.com/
- 设置 `CLAUDE_BASE_URL=https://dashscope.aliyuncs.com/apps/anthropic` + `CLAUDE_MODEL=glm-5.1`

**QQ 音乐 Cookie（推荐）**
1. 打开 https://y.qq.com 并登录
2. 打开浏览器开发者工具（F12）→ Application → Cookies
3. 复制所有 cookie 字符串到 `QQ_MUSIC_COOKIE`

**OpenWeather（可选）**
1. 注册 https://openweathermap.org/ （免费）
2. 获取 API Key → 填入 `OPENWEATHER_API_KEY`
3. 新 Key 需要 ~2 小时激活

**Fish Audio（可选）**
1. 注册 https://fish.audio/
2. 获取 API Key → 填入 `FISH_AUDIO_API_KEY`

> 没有配置 AI API Key 时，Agent 会使用 Mock 模式（关键词匹配），基本功能仍可用。

## 项目结构

```
claudio/
├── frontend/          # React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/  # UI 组件（PlayerCard, AgentChat, WeatherCard 等）
│   │   ├── api/         # 后端 API 客户端
│   │   ├── store/       # Zustand 状态管理
│   │   └── index.css    # 复古终端风格样式
│   └── public/          # PWA manifest, service worker, 图标
├── server/             # Node.js + Express + TypeScript
│   └── src/
│       ├── routes/      # API 路由（player, chat, weather, plan 等）
│       ├── services/    # AI Agent, 音乐搜索, 天气, TTS
│       └── store/       # 播放状态, 用户偏好, 每日计划
├── shared/             # 前后端共享类型定义
├── electron/           # Electron 桌面应用（开发中）
├── .env.example        # 环境变量模板
├── PRD.md              # 产品需求文档
├── Project.md          # 开发进度记录
└── Framework.md        # 架构文档
```

## 单独运行

```bash
# 只跑后端
npm run dev -w server

# 只跑前端
npm run dev -w frontend

# 构建生产版本
npm run build -w frontend
```

## 技术栈

- **前端**：React 19 · Vite · Tailwind CSS · Zustand
- **后端**：Express · TypeScript · tsx
- **AI**：Anthropic SDK（兼容 DashScope/GLM 等）
- **音乐**：QQ 音乐 API（qq-music-api）
- **天气**：OpenWeatherMap API
- **语音**：Fish Audio TTS
- **实时**：WebSocket + node-cron
- **存储**：JSON 文件持久化

## License

MIT