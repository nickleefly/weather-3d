# 城市天气探索 🌡️

使用 Three.js 构建的交互式 3D 气候对比可视化工具。

![Weather 3D](https://img.shields.io/badge/Three.js-000000?style=flat&logo=three.js&logoColor=white)
![Open-Meteo](https://img.shields.io/badge/Open--Meteo-API-blue)

## ✨ 功能特性

- 🌍 **多城市对比** - 同时对比最多 3 个城市的气候数据
- 📊 **3D 可视化** - 使用 Three.js 渲染的交互式雷达图
- 🌡️ **多种数据类型** - 支持气温、降雨量、日照时长
- 📅 **历史数据** - 查看从 1940 年代至今的气候变化
- 🌓 **深色模式** - 支持明暗主题切换
- 🔗 **分享链接** - 一键复制当前状态的分享链接
- 📱 **响应式设计** - 适配桌面和移动设备

## 🚀 快速开始

### 本地运行

```bash
# 克隆仓库
git clone https://github.com/your-username/weather-3d.git
cd weather-3d

# 使用本地 API 密钥运行（推荐）
npm run dev

# 或使用免费公共接口运行
npm start
```

访问 http://localhost:3000 查看应用。

### 本地开发配置

1. 创建 `js/config.local.js` 文件（已被 gitignore）：

```javascript
export const API_KEY = '你的API密钥';
```

2. 运行 `npm run dev`，脚本会自动注入 API 密钥。

## 📦 部署到 GitHub Pages

### 1. 添加 GitHub Secret

1. 进入仓库 **Settings** → **Secrets and variables** → **Actions**
2. 点击 **New repository secret**
3. **Name:** `OPEN_METEO_API_KEY`
4. **Value:** 你的 Open-Meteo API 密钥

### 2. 启用 GitHub Pages

1. 进入 **Settings** → **Pages**
2. **Source** 选择 **GitHub Actions**

### 3. 推送代码

```bash
git push origin main
```

GitHub Actions 会自动构建并部署到 GitHub Pages。

## 📁 项目结构

```
weather-3d/
├── index.html              # 主 HTML 文件
├── package.json            # 项目配置
├── styles/
│   └── main.css            # 样式文件
├── js/
│   ├── config.js           # 配置和常量
│   ├── config.local.js     # 本地 API 密钥（gitignored）
│   ├── state.js            # 应用状态管理
│   ├── utils.js            # 工具函数
│   ├── api.js              # API 请求和缓存
│   ├── three-scene.js      # Three.js 场景设置
│   ├── visualization.js    # 3D 数据可视化
│   ├── ui.js               # UI 事件处理
│   └── main.js             # 应用入口
├── scripts/
│   └── dev.js              # 开发脚本
└── .github/
    └── workflows/
        └── deploy.yml      # GitHub Actions 部署
```

## 🔑 API 密钥

本项目使用 [Open-Meteo API](https://open-meteo.com/)。

- **免费使用**：无需 API 密钥，使用公共接口（有请求限制）
- **商业使用**：需要 [订阅](https://open-meteo.com/en/pricing) 获取 API 密钥

## 🛠️ 技术栈

- [Three.js](https://threejs.org/) - 3D 渲染
- [Open-Meteo API](https://open-meteo.com/) - 天气数据
- Vanilla JavaScript (ES6 Modules)
- CSS3 (CSS Variables, Flexbox)

## 📄 许可证

MIT License
