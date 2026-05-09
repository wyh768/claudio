# Claudio

个人音乐 Agent — 根据你的偏好、天气、日程和心情，自动推荐并播放音乐。

## 快速开始

```bash
# 1. 复制环境变量配置（填入你的 API Key）
cp .env.example .env

# 2. 安装依赖（frontend + server 一起安装）
npm install

# 3. 启动开发服务器（前后端同时运行）
npm run dev
```

启动后：
- 前端：http://localhost:5173
- 后端：http://localhost:3000
- 健康检查：http://localhost:3000/api/health

## 网易云音乐 API

Claudio 需要一个独立的网易云音乐 API 服务。请先部署 [NeteaseCloudMusicApi](https://github.com/Binaryify/NeteaseCloudMusicApi)，默认运行在 `localhost:4000`。

## 项目结构

```
claudio/
├── frontend/     # React + Vite + Tailwind CSS
├── server/       # Node.js + Express + TypeScript
├── shared/       # 前后端共享类型
├── .env.example  # 环境变量模板
└── PRD.md        # 产品需求文档
```

## 单独运行

```bash
# 只跑后端
npm run dev -w server

# 只跑前端
npm run dev -w frontend
```