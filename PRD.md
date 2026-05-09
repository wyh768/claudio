# PRD.md

# Claudio：个人音乐 Agent 产品需求文档

## 1. 项目名称

Claudio

一个运行在本地服务器上的个人音乐 Agent，能够根据用户的音乐偏好、时间、天气、日程、心情与上下文，自动规划、推荐、播放和切换音乐。

---

## 2. 项目目标

本项目的目标是构建一个专属于个人使用的音乐智能体系统。

系统由四部分组成：

1. 前端播放器界面
2. 本地 Node.js 服务
3. 多个外部 API
4. Claude Code / Claude API 作为智能决策大脑

用户可以通过 Web App / PWA 访问播放器，也可以通过语音输入、文字输入或自动调度触发音乐播放。

系统需要做到：

- 能播放网易云音乐中的歌曲
- 能理解用户的音乐口味
- 能根据天气、时间、日程、场景推荐歌曲
- 能通过语音和用户交互
- 能保存用户的偏好和播放历史
- 能自动生成“今日音乐计划”
- 能支持本地运行，优先保证隐私和可控性

---

## 3. 使用场景

### 3.1 早晨起床

用户早上 7 点起床，系统自动根据天气、日程和用户偏好播放适合早晨的音乐。

例如：

- 晴天：轻快、明亮、节奏适中
- 阴雨天：温柔、舒缓、低刺激
- 有早课或会议：播放提神但不吵的音乐
- 周末：播放放松、慵懒的歌单

### 3.2 学习或工作

用户说：

> 我要开始学习了，放点适合专注的音乐。

系统需要理解当前意图，推荐并播放适合学习的纯音乐、Lo-fi、轻电子、钢琴或白噪声类音乐。

### 3.3 情绪陪伴

用户说：

> 我今天有点累，放点安静的歌。

系统需要识别用户情绪，推荐安静、舒缓、低 BPM、低人声干扰的音乐。

### 3.4 回家自动播放

如果本地网络中检测到家庭音响或 UPnP 设备，系统可以将音乐推送到家庭音响播放。

### 3.5 每日音乐计划

每天早晨系统自动生成一份音乐计划，例如：

- 07:30 起床音乐
- 09:00 学习专注音乐
- 12:00 午休轻音乐
- 18:00 晚饭轻松歌单
- 22:30 睡前音乐

---

## 4. 用户画像

本项目主要面向个人用户，也就是我自己。

用户特点：

- 希望拥有一个专属音乐助理
- 喜欢自动化、个性化、智能推荐
- 希望系统能理解自己的音乐口味
- 希望系统可以长期记住自己的偏好
- 希望主要在本地运行，而不是完全依赖云端
- 希望界面简洁、好看，有个人电台的感觉

---

## 5. 产品形态

### 5.1 前端

前端是一个 PWA / Web App，可以运行在：

- 浏览器
- 手机浏览器
- 桌面浏览器
- localhost 本地页面

页面包括：

- 播放器页面
- 当前歌曲信息
- 播放 / 暂停 / 下一首
- 今日推荐
- 今日播放计划
- 用户偏好设置
- 语音输入按钮
- Agent 对话区域

### 5.2 后端

后端使用 Node.js 实现，负责：

- 接收前端请求
- 管理音乐播放状态
- 调用网易云音乐 API
- 调用 Claude API / Claude Code 生成决策
- 调用天气 API
- 调用 TTS / 语音合成 API
- 读取日程
- 管理用户偏好和播放历史
- 提供 WebSocket 实时同步播放状态

### 5.3 智能体

Claude 作为智能大脑，负责：

- 理解用户意图
- 分析当前场景
- 决定播放什么音乐
- 解释推荐原因
- 生成每日音乐计划
- 根据用户反馈调整偏好
- 在多个 API 之间协调任务

---

## 6. 核心功能

## 6.1 播放器功能

### 功能描述

用户可以在前端页面控制音乐播放。

### 需求

- 显示当前歌曲名称
- 显示歌手
- 显示专辑封面
- 显示播放进度
- 支持播放 / 暂停
- 支持上一首 / 下一首
- 支持音量调节
- 支持播放队列
- 支持收藏当前歌曲
- 支持标记“不喜欢”
- 支持查看推荐原因

### 接口示例

```http
GET /api/now
POST /api/play
POST /api/pause
POST /api/next
POST /api/like
POST /api/dislike
```

---

## 6.2 音乐搜索与播放

### 功能描述

系统通过网易云音乐 API 搜索和获取音乐资源。

### 需求

- 根据关键词搜索歌曲
- 根据歌手搜索歌曲
- 根据歌单搜索歌曲
- 根据风格搜索歌曲
- 获取歌曲播放链接
- 获取歌词
- 获取歌曲封面
- 获取相似歌曲
- 生成推荐队列

### 示例

用户输入：

> 放周杰伦的歌。

系统应当：

1. 理解歌手是周杰伦
2. 调用网易云音乐 API 搜索歌曲
3. 根据用户历史偏好选择合适歌曲
4. 开始播放
5. 返回推荐原因

---

## 6.3 Agent 对话功能

### 功能描述

用户可以像和私人音乐助理聊天一样控制音乐。

### 示例指令

```text
放点适合学习的音乐
我今天有点烦，放点安静的歌
不要太吵
换一首
这首不错，以后多放这种
我不喜欢这种风格
帮我生成今天的播放计划
晚上睡前提醒我听轻音乐
```

### Agent 需要理解的意图

- 播放音乐
- 暂停音乐
- 切歌
- 查询当前播放
- 推荐音乐
- 生成歌单
- 保存偏好
- 删除偏好
- 根据天气推荐
- 根据日程推荐
- 根据情绪推荐
- 根据时间段推荐

---

## 6.4 用户偏好系统

### 功能描述

系统需要长期记录用户的音乐偏好。

### 需要记录的信息

```json
{
  "favorite_artists": [],
  "favorite_genres": [],
  "favorite_songs": [],
  "disliked_artists": [],
  "disliked_genres": [],
  "disliked_songs": [],
  "preferred_bpm": {
    "morning": "",
    "study": "",
    "night": ""
  },
  "scene_preferences": {
    "study": [],
    "sleep": [],
    "exercise": [],
    "commute": [],
    "relax": []
  },
  "language_preference": {
    "chinese": true,
    "english": true,
    "japanese": false,
    "korean": false
  }
}
```

### 用户反馈示例

用户说：

> 这首不错，以后多放这种。

系统需要记录：

- 当前歌曲
- 歌手
- 风格
- 节奏
- 场景
- 用户反馈时间

用户说：

> 不喜欢这种太吵的。

系统需要记录：

- 当前歌曲
- 负反馈原因
- 场景
- 后续减少类似推荐

---

## 6.5 天气感知推荐

### 功能描述

系统调用 OpenWeather API 获取当前天气，并用于音乐推荐。

### 天气因素

- 晴天
- 阴天
- 雨天
- 雪天
- 温度
- 湿度
- 风速
- 时间

### 推荐逻辑示例

```text
晴天早晨：轻快、明亮、节奏适中
雨天晚上：安静、温柔、慢节奏
炎热下午：清爽、轻电子、City Pop
寒冷夜晚：温暖、低音、人声柔和
```

---

## 6.6 日程感知推荐

### 功能描述

系统可以读取用户日程，并根据当天安排生成音乐计划。

### 示例

如果今天上午有考试或会议：

- 早晨播放提神音乐
- 考前播放稳定情绪的音乐
- 考后播放放松音乐

如果今天没有安排：

- 播放更自由、轻松的歌单

### 计划示例

```json
{
  "date": "2026-04-30",
  "plan": [
    {
      "time": "07:30",
      "scene": "morning",
      "music_mood": "bright and gentle",
      "reason": "早晨需要逐渐唤醒，但不宜过于吵闹"
    },
    {
      "time": "09:00",
      "scene": "study",
      "music_mood": "focus",
      "reason": "上午适合进入专注状态"
    },
    {
      "time": "22:30",
      "scene": "sleep",
      "music_mood": "calm",
      "reason": "睡前降低刺激，帮助放松"
    }
  ]
}
```

---

## 6.7 语音交互

### 功能描述

用户可以通过语音控制 Agent。

### 组成

- 语音识别：Fish Audio / Feishu / 浏览器语音识别
- 语音合成：Fish Audio
- Agent 回复：Claude
- 前端播放语音回复

### 示例流程

1. 用户点击麦克风按钮
2. 用户说：“放点适合写作业的音乐”
3. 系统转文字
4. Claude 分析意图
5. 后端调用音乐 API
6. 播放音乐
7. TTS 回复：“好的，我给你放一些适合专注学习的音乐。”

---

## 6.8 自动调度

### 功能描述

系统可以在特定时间自动触发音乐推荐。

### 默认调度

```text
07:30 早晨唤醒音乐
09:00 学习 / 工作音乐
12:30 午休音乐
18:00 晚饭音乐
22:30 睡前音乐
```

### 技术要求

使用 `node-cron` 或类似调度库实现。

---

## 6.9 状态与记忆

### 功能描述

系统需要保存当前播放状态和长期记忆。

### 状态包括

```json
{
  "current_song": "",
  "current_artist": "",
  "current_playlist": "",
  "is_playing": false,
  "queue": [],
  "last_user_intent": "",
  "last_recommend_reason": "",
  "today_plan": [],
  "user_preferences": {},
  "history": []
}
```

### 存储方案

MVP 阶段使用本地 JSON 文件或 SQLite。

推荐目录：

```text
/data/state.db
/data/preferences.json
/data/history.json
/data/today-plan.json
```

---

## 7. 页面设计需求

## 7.1 视觉风格

参考图片中的风格：

- 黑色背景
- 手绘感线条
- 高对比白色文字
- 橙色、绿色、黄色作为强调色
- 卡片式布局
- 像个人电台控制台
- 带一点复古终端感
- 字体可以使用无衬线字体 + 像素风字体组合

---

## 7.2 页面结构

### 首页播放器

包含：

- 当前播放歌曲
- 专辑封面
- 播放控制
- 推荐理由
- Agent 状态
- 天气信息
- 当前场景
- 今日音乐计划入口

### 对话页

包含：

- 用户输入框
- 语音输入按钮
- Agent 回复
- 推荐歌曲卡片
- 操作按钮

### 偏好设置页

包含：

- 喜欢的歌手
- 喜欢的风格
- 不喜欢的风格
- 不喜欢的歌手
- 学习音乐偏好
- 睡前音乐偏好
- 语言偏好
- 自动播放设置

### 今日计划页

包含：

- 时间轴
- 每个时间段的推荐风格
- 播放按钮
- 修改按钮
- 重新生成按钮

---

## 8. 技术架构

## 8.1 前端

推荐技术：

- React
- Vite
- TypeScript
- Tailwind CSS
- PWA
- Web Audio API
- WebSocket

目录结构：

```text
/frontend
  /src
    /pages
      PlayerPage.tsx
      ChatPage.tsx
      SettingsPage.tsx
      TodayPlanPage.tsx
    /components
      PlayerCard.tsx
      MusicQueue.tsx
      AgentChat.tsx
      WeatherCard.tsx
      PlanTimeline.tsx
    /api
      client.ts
    /store
      playerStore.ts
    App.tsx
    main.tsx
```

---

## 8.2 后端

推荐技术：

- Node.js
- Express
- TypeScript
- WebSocket
- SQLite
- node-cron

目录结构：

```text
/server
  /src
    index.ts
    router.ts
    context.ts
    claude.ts
    scheduler.ts
    tts.ts
    weather.ts
    music.ts
    state.ts
    db.ts
  /data
    state.db
    preferences.json
```

---

## 8.3 API 模块

### 音乐 API

模块名：

```text
music.ts
```

职责：

- 搜索歌曲
- 获取播放链接
- 获取歌词
- 获取歌单
- 获取推荐歌曲

### Claude 模块

模块名：

```text
claude.ts
```

职责：

- 接收上下文
- 生成播放决策
- 返回结构化 JSON
- 解释推荐原因

Claude 输出格式：

```json
{
  "intent": "play_music",
  "scene": "study",
  "mood": "calm_focus",
  "query": "适合学习的轻音乐",
  "actions": [
    {
      "type": "search_music",
      "payload": {
        "keyword": "lofi study music"
      }
    },
    {
      "type": "play"
    }
  ],
  "reply": "好的，我给你放一些适合专注学习的音乐。",
  "reason": "你当前的意图是学习，所以我选择了节奏稳定、干扰较少的音乐。"
}
```

### 天气模块

模块名：

```text
weather.ts
```

职责：

- 获取当前天气
- 转换成 Agent 可理解的上下文

### 调度模块

模块名：

```text
scheduler.ts
```

职责：

- 定时生成今日计划
- 定时触发播放建议
- 调用 Agent 生成推荐

### TTS 模块

模块名：

```text
tts.ts
```

职责：

- 把 Agent 回复转换成语音
- 返回音频文件地址

### 状态模块

模块名：

```text
state.ts
```

职责：

- 读取当前状态
- 更新播放状态
- 保存历史记录
- 保存用户偏好

---

## 9. HTTP API 设计

### 9.1 Agent 对话

```http
POST /api/chat
```

请求：

```json
{
  "message": "放点适合学习的音乐"
}
```

响应：

```json
{
  "reply": "好的，我给你放一些适合学习的音乐。",
  "action": "play",
  "song": {
    "name": "",
    "artist": "",
    "url": "",
    "cover": ""
  },
  "reason": ""
}
```

---

### 9.2 当前播放

```http
GET /api/now
```

响应：

```json
{
  "isPlaying": true,
  "song": {
    "name": "",
    "artist": "",
    "album": "",
    "cover": "",
    "duration": 0
  },
  "progress": 0,
  "reason": ""
}
```

---

### 9.3 播放歌曲

```http
POST /api/play
```

请求：

```json
{
  "songId": ""
}
```

---

### 9.4 下一首

```http
POST /api/next
```

---

### 9.5 用户反馈

```http
POST /api/feedback
```

请求：

```json
{
  "songId": "",
  "feedback": "like",
  "comment": "以后多放这种"
}
```

---

### 9.6 今日计划

```http
GET /api/plan/today
POST /api/plan/generate
```

---

### 9.7 天气

```http
GET /api/weather
```

---

### 9.8 语音合成

```http
POST /api/tts
```

请求：

```json
{
  "text": "好的，我给你放一些适合学习的音乐。"
}
```

---

## 10. WebSocket 设计

路径：

```text
/ws
```

用于实时推送：

- 当前播放状态
- 播放进度
- Agent 正在思考
- Agent 回复
- 队列变化
- 今日计划变化

消息示例：

```json
{
  "type": "now_playing",
  "payload": {
    "song": {
      "name": "",
      "artist": ""
    },
    "isPlaying": true
  }
}
```

---

## 11. Agent Prompt 设计

系统需要给 Claude 一个稳定的系统提示词。

```text
你是 Claudio，一个私人音乐 Agent。

你的任务是根据用户的输入、音乐偏好、当前时间、天气、日程、播放历史和当前状态，决定接下来应该播放什么音乐。

你不能只聊天，必须尽可能返回结构化行动建议。

你需要遵守以下原则：

1. 优先考虑用户明确表达的需求。
2. 如果用户没有明确指定歌曲，则根据场景推荐。
3. 如果用户说喜欢当前歌曲，要更新偏好。
4. 如果用户说不喜欢当前歌曲，要减少类似推荐。
5. 如果当前场景是学习，避免推荐过于吵闹或歌词干扰强的歌曲。
6. 如果当前场景是睡前，优先推荐低 BPM、柔和、安静的音乐。
7. 输出必须是 JSON，不要输出多余解释。

输出格式：

{
  "intent": "",
  "scene": "",
  "mood": "",
  "music_query": "",
  "actions": [],
  "reply": "",
  "reason": "",
  "memory_update": {}
}
```

---

## 12. MVP 范围

第一阶段只实现核心可用版本。

### 必须实现

- 本地 Node.js 服务
- React 播放器页面
- `/api/chat`
- `/api/now`
- `/api/play`
- `/api/next`
- 网易云音乐搜索与播放
- Claude 结构化决策
- 用户偏好 JSON 存储
- 播放历史记录
- 基础推荐理由
- PWA 支持

### 暂不实现

- 完整语音识别
- 完整日程读取
- UPnP 家庭音响推送
- 多设备同步
- 复杂推荐算法
- 多用户系统

---

## 13. 第二阶段功能

- Fish Audio 语音合成
- 语音输入
- OpenWeather 天气推荐
- 自动生成每日计划
- node-cron 定时调度
- WebSocket 实时状态
- 更完整的偏好学习
- 移动端适配
- 家庭音响投放

---

## 14. 第三阶段功能

- 接入飞书日程
- UPnP / DLNA 播放
- 情绪识别
- 长期音乐画像
- 自动生成每周音乐报告
- 智能歌单创建
- 多场景模式
- 本地向量数据库记忆

---

## 15. 数据库设计

MVP 可以先用 JSON 文件，后续迁移到 SQLite。

### songs_history

```sql
CREATE TABLE songs_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  song_id TEXT,
  song_name TEXT,
  artist TEXT,
  album TEXT,
  scene TEXT,
  mood TEXT,
  feedback TEXT,
  played_at TEXT
);
```

### preferences

```sql
CREATE TABLE preferences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT,
  value TEXT,
  updated_at TEXT
);
```

### plans

```sql
CREATE TABLE plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT,
  plan_json TEXT,
  created_at TEXT
);
```

---

## 16. 环境变量

项目需要 `.env` 文件。

```env
PORT=3000

CLAUDE_API_KEY=
OPENWEATHER_API_KEY=
FISH_AUDIO_API_KEY=

NETEASE_API_BASE=http://localhost:4000
DATABASE_URL=./data/state.db
```

---

## 17. 验收标准

### 播放器

- 用户打开页面后可以看到播放器
- 可以播放、暂停、切歌
- 可以看到当前歌曲信息

### Agent

- 用户输入“放点适合学习的音乐”，系统能推荐并播放音乐
- 用户输入“换一首”，系统能切换下一首
- 用户输入“这首不错”，系统能记录偏好
- 用户输入“我不喜欢这种”，系统能记录负反馈

### 推荐

- 推荐结果需要给出原因
- 推荐结果需要受到用户偏好影响
- 不同场景下推荐结果应不同

### 状态

- 刷新页面后，当前播放状态不应完全丢失
- 播放历史应保存到本地

### 可运行性

项目可以通过以下命令启动：

```bash
npm install
npm run dev
```

---

## 18. Claude Code 开发要求

Claude Code 在实现时需要遵守：

1. 先阅读 `PRD.md`
2. 先生成项目结构
3. 先实现 MVP，不要一开始做所有高级功能
4. 每完成一个模块，需要说明改了哪些文件
5. 所有 API 返回统一 JSON 格式
6. 后端错误需要有清晰提示
7. 前端需要有基础美观样式
8. 不要把 API Key 写死在代码里
9. 所有密钥都放在 `.env`
10. 每一步实现后都要保证项目可以运行

---

## 19. 推荐开发顺序

### Step 1

搭建项目结构：

- frontend
- server
- shared types
- env example
- README

### Step 2

实现后端基础服务：

- Express
- `/api/health`
- `/api/now`
- `/api/chat`

### Step 3

实现前端播放器：

- 播放器页面
- 聊天输入框
- 当前歌曲卡片

### Step 4

接入 Claude：

- Claude 模块
- 结构化 JSON 输出
- Agent Prompt

### Step 5

接入音乐 API：

- 搜索歌曲
- 播放歌曲
- 下一首

### Step 6

实现用户偏好：

- like
- dislike
- history
- preferences

### Step 7

实现天气和计划：

- OpenWeather
- 今日音乐计划

### Step 8

优化 UI 和 PWA：

- 移动端布局
- PWA manifest
- service worker
- 离线缓存

---

## 20. 项目最终愿景

Claudio 不只是一个播放器，而是一个真正理解我的个人音乐助理。

它应该像一个私人 DJ，知道我什么时候需要专注，什么时候需要放松，什么时候需要被鼓励，什么时候需要安静。

它应该能随着我使用时间增加，越来越懂我的音乐口味。