# Server Toggle

**在线演示**: [https://server-toggle.vercel.app/](https://server-toggle.vercel.app/) （默认账号：`admin` / `admin`）

**Server Toggle** 是一个只做一件事的工具：**通过一个安全的 Webhook 或 Web UI 界面来启动或停止一台服务器**。

它不管理集群，不处理伸缩，不监控指标。它只做这一件事，并力求做到最好。项目提供了完整的 Web 用户界面，让你可以通过浏览器轻松控制服务器，同时也支持通过 Webhook API 进行自动化集成。

## ✨ 核心特性

*   **单一职责**：仅用于控制单台云服务器的电源状态（启动/停止）。
*   **Web UI 界面**：提供完整的 Web 用户界面，支持实时查看服务器状态、手动控制操作、查看操作日志等功能，无需命令行即可使用。
*   **Webhook API**：提供一个干净的 `POST` 接口，可轻松与 Prometheus Alertmanager、GitHub Actions 或其他任何能发送 HTTP 请求的系统集成。
*   **安全**：支持通过密钥令牌对 Webhook 请求进行身份验证，Web UI 可配置访问密码保护。
*   **轻量可移植**：基于 Next.js 构建，可轻松部署在任何能运行 Node.js 的环境，包括服务器、容器或 Serverless 平台。

## 🚀 快速开始

### 前提条件
- Node.js 18+ 运行环境
- 一台需要被控制的云服务器（目前支持阿里云 ECS）
- 该云服务器的 API 访问密钥（AccessKey）

**注意**：项目还提供了一个 `demo` 演示模式，无需真实的云服务器和 API 密钥即可体验功能。`demo` 不是实际的服务提供商，仅用于演示和测试目的。

### 1. 部署 Server Toggle
克隆仓库并安装依赖：
```bash
git clone https://github.com/your-username/server-toggle.git
cd server-toggle
pnpm install
```

### 2. 配置环境
复制环境变量示例文件并填写你的配置：
```bash
cp .env.example .env.local
```
编辑 `.env.local` 文件：

**使用真实云服务商（阿里云）**：
```env
# 云服务商配置
CLOUD_PROVIDER=aliyun
ALIYUN_REGION=cn-hangzhou
ALIYUN_ACCESS_KEY_ID=your_access_key_id
ALIYUN_ACCESS_KEY_SECRET=your_access_key_secret
ALIYUN_INSTANCE_ID=i-xxxxxxxxxxxxx

# Webhook 安全令牌
WEBHOOK_TOKEN=your_secure_token_here

# 登录认证配置
# 注意：如果未设置 ADMIN_PASSWORD，默认账号密码为 admin / admin
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your_password_here
```

**使用演示模式（无需真实云服务器）**：
```env
# 云服务商配置 - 演示模式
# 注意：demo 不是实际的服务提供商，仅用于演示和测试目的
CLOUD_PROVIDER=demo
DEMO_INSTANCE_ID=demo-instance-001

# Webhook 安全令牌
WEBHOOK_TOKEN=your_secure_token_here

# 登录认证配置
# 注意：如果未设置 ADMIN_PASSWORD，默认账号密码为 admin / admin
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your_password_here
```

### 3. 运行服务
开发模式：
```bash
pnpm dev
```
生产模式：
```bash
pnpm build
pnpm start
```
服务默认运行在 `http://localhost:3000`。

## 📡 API 使用

### Webhook 端点
`POST /api/webhook`

**请求头**：
```
Authorization: Bearer <your_webhook_token>
Content-Type: application/json
```

**请求体示例**：
```json
{
  "action": "start",
  "instanceId": "i-xxxxxxxxxxxxx"
}
```

**参数说明**：
- `action` (必需): 要执行的操作，支持 `start` (启动) 或 `stop` (停止)。
- `instanceId` (可选): 目标实例 ID。如果未提供，将使用环境变量中配置的默认实例（如 `ALIYUN_INSTANCE_ID` 或 `DEMO_INSTANCE_ID`）。

**成功响应** (`200 OK`)：
```json
{
  "success": true,
  "message": "Instance i-xxxxxxxxxxxxx is starting",
  "requestId": "abc-123-def-456"
}
```

**错误响应** (`4xx/5xx`)：
```json
{
  "success": false,
  "error": "Invalid action provided"
}
```

### 与 Prometheus Alertmanager 集成
在 Alertmanager 的配置中，添加一个 `webhook_config` 指向你的 Server Toggle：

```yaml
receivers:
  - name: 'server-toggle'
    webhook_configs:
      - url: 'https://your-server.com/api/webhook'
        bearer_token: 'your_secure_token_here'
        send_resolved: true  # 当告警恢复时，触发“停止”操作
```

你可以在 Webhook 服务的逻辑中，根据告警标签 (`alertname`) 来决定执行 `start` 还是 `stop` 操作。

## 🖥️ Web 用户界面

**在线体验**: 访问 [https://server-toggle.vercel.app/](https://server-toggle.vercel.app/) 体验完整功能（默认账号：`admin` / `admin`）

Server Toggle 提供了完整的 Web UI 界面，访问服务根路径 (如 `http://localhost:3000`) 即可使用。

### 主要功能

*   **实时状态显示**：自动轮询并实时显示服务器的当前运行状态（运行中/已停止/启动中/停止中）。
*   **一键控制**：通过直观的按钮界面，轻松执行启动或停止操作。
*   **操作日志**：查看所有操作的历史记录，包括操作时间、操作类型、执行结果等详细信息。
*   **Webhook 配置**：在界面中查看和配置 Webhook 相关信息，方便集成到其他系统。
*   **响应式设计**：支持桌面和移动设备访问，适配不同屏幕尺寸。
*   **暗色模式**：支持亮色/暗色主题切换，提供更好的使用体验。

所有操作都通过 Web UI 完成，无需使用命令行或 API 调用，简单易用。

## 📦 项目依赖说明

### 核心框架依赖

| 依赖包 | 版本 | 作用说明 |
|--------|------|----------|
| `next` | 16.0.8 | Next.js 框架，提供 SSR、路由、API 路由等功能 |
| `react` | 19.2.1 | React 核心库，用于构建用户界面 |
| `react-dom` | 19.2.1 | React DOM 渲染库，用于浏览器环境 |

### 云服务商 SDK

| 依赖包 | 版本 | 作用说明 |
|--------|------|----------|
| `@alicloud/ecs20140526` | 7.4.0 | 阿里云 ECS 服务 SDK，用于控制云服务器实例 |
| `@alicloud/openapi-core` | ^1.0.6 | 阿里云 OpenAPI 核心库，提供认证和请求封装 |

### UI 组件库

| 依赖包 | 版本 | 作用说明 |
|--------|------|----------|
| `@radix-ui/react-dialog` | ^1.1.15 | Radix UI 对话框组件，提供无障碍的弹框功能 |
| `@radix-ui/react-slot` | ^1.2.4 | Radix UI Slot 组件，用于组件组合和样式传递 |
| `lucide-react` | ^0.556.0 | 图标库，提供丰富的 SVG 图标组件 |
| `sonner` | ^2.0.7 | Toast 通知组件库，用于显示操作反馈和错误提示 |
| `next-themes` | ^0.4.6 | 主题切换库，支持暗色/亮色模式切换 |

### 样式和工具库

| 依赖包 | 版本 | 作用说明 |
|--------|------|----------|
| `tailwind-merge` | ^3.4.0 | Tailwind CSS 类名合并工具，解决样式冲突 |
| `clsx` | ^2.1.1 | 条件类名工具，用于动态组合 CSS 类名 |
| `class-variance-authority` | ^0.7.1 | 组件变体管理库，用于创建可配置的组件样式变体 |

### 数据获取和状态管理

| 依赖包 | 版本 | 作用说明 |
|--------|------|----------|
| `@tanstack/react-query` | ^5.90.12 | React Query 数据获取库，提供自动轮询、缓存、错误重试等功能 |

### 工具库

| 依赖包 | 版本 | 作用说明 |
|--------|------|----------|
| `date-fns` | ^4.1.0 | 日期格式化库，用于格式化日志时间和相对时间显示 |
| `zod` | ^4.1.13 | TypeScript 优先的 schema 验证库，用于 API 响应类型验证 |

### 开发依赖

| 依赖包 | 版本 | 作用说明 |
|--------|------|----------|
| `typescript` | ^5 | TypeScript 编译器，提供类型检查 |
| `tailwindcss` | ^4 | Tailwind CSS 框架，用于快速构建样式 |
| `@tailwindcss/postcss` | ^4 | Tailwind CSS PostCSS 插件 |
| `eslint` | ^9 | JavaScript/TypeScript 代码检查工具 |
| `eslint-config-next` | 16.0.8 | Next.js 官方 ESLint 配置 |
| `@types/node` | ^20 | Node.js 类型定义 |
| `@types/react` | ^19 | React 类型定义 |
| `@types/react-dom` | ^19 | React DOM 类型定义 |
| `tw-animate-css` | ^1.4.0 | Tailwind CSS 动画工具 |

### 依赖分类总结

- **核心框架**: Next.js + React 提供完整的全栈开发能力
- **云服务集成**: 阿里云 SDK 实现服务器控制功能
- **UI 组件**: shadcn/ui 生态（Radix UI + 工具库）提供高质量组件
- **数据管理**: React Query 处理服务器状态和自动轮询
- **开发工具**: TypeScript + ESLint + Tailwind CSS 提供开发体验

## 🔧 扩展其他云提供商

Server Toggle 设计为可扩展。若要添加对新云提供商的支持：

1. 在 `lib/cloud-providers/` 目录下创建一个新文件，例如 `tencentcloud.ts`。
2. 实现统一的 `CloudProvider` 接口。
3. 在 `lib/cloud-provider.ts` 的工厂函数中添加对新提供商的支持。

欢迎提交 Pull Request 来贡献新的云提供商支持！

## 📄 许可证

本项目采用 [MIT 许可证](LICENSE)。

## 🎨 图标来源

网站图标使用 [https://www.litesoft.cn/image/text-to-favicon](https://www.litesoft.cn/image/text-to-favicon) 制作。

## 🙏 贡献与支持

欢迎提交 Issue 和 Pull Request。如果你觉得这个工具对你有用，请给它一个 Star ⭐！