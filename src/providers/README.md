# 云厂商提供者架构说明

## 架构设计

本项目采用**接口 + 实现类 + 工厂模式**的设计，支持多云厂商扩展。

### 核心设计原则：职责分离

**每个 provider 负责读取自己的配置**，实现真正的职责分离：
- 工厂函数只负责根据 `CLOUD_PROVIDER` 环境变量选择对应的 provider
- 每个 provider 类通过静态方法 `createFromEnv()` 读取自己的环境变量配置
- 这样每个 provider 完全独立，互不干扰，易于维护和扩展

### 目录结构

```
src/providers/
├── types.ts                    # 接口和类型定义
├── index.ts                    # 工厂函数和导出
├── aliyun/
│   └── index.ts                # 阿里云实现
└── tencentcloud/
    └── index.ts                # 腾讯云实现
```

每个厂商拥有自己的目录，所有相关代码都在该目录下，实现更好的模块化和隔离。

### 核心组件

1. **接口定义** (`types.ts`)
   - `ICloudProvider`: 定义所有云厂商必须实现的基础方法
   - `InstanceStatus`: 统一的实例状态枚举
   - 各厂商配置类型定义

2. **实现类** (`aliyun/`, `tencentcloud/`)
   - 每个厂商拥有独立的目录
   - 每个目录下的 `index.ts` 包含该厂商的实现类和 `createFromEnv()` 静态方法
   - 未来可添加 `aws/`、`azure/` 等目录

3. **工厂函数** (`index.ts`)
   - `createCloudProvider()`: 根据配置对象创建对应的提供者实例（用于测试等场景）
   - `getCloudProvider()`: 从环境变量获取单例提供者实例（调用各 provider 的 `createFromEnv()`）

## 使用方法

### 1. 配置环境变量

根据你使用的云厂商，设置相应的环境变量：

**阿里云配置：**
```env
CLOUD_PROVIDER=aliyun
ALIYUN_REGION=cn-hangzhou
ALIYUN_ACCESS_KEY_ID=your_access_key_id
ALIYUN_ACCESS_KEY_SECRET=your_access_key_secret
ALIYUN_INSTANCE_ID=i-xxxxxxxxxxxxx
```

**腾讯云配置：**
```env
CLOUD_PROVIDER=tencentcloud
TENCENTCLOUD_REGION=ap-beijing
TENCENTCLOUD_SECRET_ID=your_secret_id
TENCENTCLOUD_SECRET_KEY=your_secret_key
TENCENTCLOUD_INSTANCE_ID=ins-xxxxxxxxxxxxx
```

### 2. 在代码中使用

```typescript
import { getCloudProvider } from '@/providers';

// 获取云厂商提供者实例
const provider = getCloudProvider();

// 启动实例
const requestId = await provider.startInstance();

// 停止实例
const requestId = await provider.stopInstance();

// 获取实例状态
const status = await provider.getInstanceStatus();
```

## 扩展新云厂商

### 步骤 1: 定义配置类型

在 `types.ts` 中添加新厂商的配置类型：

```typescript
export interface NewCloudConfig extends CloudProviderConfig {
  provider: 'newcloud';
  region: string;
  apiKey: string;
  apiSecret: string;
}
```

并将新类型添加到 `SupportedCloudConfig` 联合类型中。

### 步骤 2: 创建厂商目录和实现类

创建新目录 `newcloud/`，并在其中创建 `index.ts`：

```typescript
import type { ICloudProvider, InstanceStatus, NewCloudConfig } from '../types';
import { InstanceStatus } from '../types';

export class NewCloudProvider implements ICloudProvider {
  private config: NewCloudConfig;

  constructor(config: NewCloudConfig) {
    this.config = config;
  }

  /**
   * 从环境变量加载配置并创建实例
   * 每个 provider 负责读取自己的配置，实现职责分离
   */
  static createFromEnv(): NewCloudProvider {
    const region = process.env.NEWCLOUD_REGION;
    const apiKey = process.env.NEWCLOUD_API_KEY;
    const apiSecret = process.env.NEWCLOUD_API_SECRET;
    const instanceId = process.env.NEWCLOUD_INSTANCE_ID;

    if (!region || !apiKey || !apiSecret || !instanceId) {
      throw new Error(
        'Missing required NewCloud configuration: NEWCLOUD_REGION, NEWCLOUD_API_KEY, NEWCLOUD_API_SECRET, NEWCLOUD_INSTANCE_ID'
      );
    }

    const config: NewCloudConfig = {
      provider: 'newcloud',
      region,
      apiKey,
      apiSecret,
      instanceId,
    };

    return new NewCloudProvider(config);
  }

  getProviderName(): string {
    return 'newcloud';
  }

  async startInstance(instanceId?: string): Promise<string> {
    // 实现启动逻辑
  }

  async stopInstance(instanceId?: string): Promise<string> {
    // 实现停止逻辑
  }

  async getInstanceStatus(instanceId?: string): Promise<InstanceStatus> {
    // 实现状态查询逻辑
  }
}
```

### 步骤 3: 更新工厂函数

在 `index.ts` 的 `getCloudProvider()` 和 `createCloudProvider()` 函数中添加新厂商的支持：

```typescript
// 导入新 provider
import { NewCloudProvider } from './newcloud';

// 在 getCloudProvider() 中添加
case 'newcloud':
  cloudProviderInstance = NewCloudProvider.createFromEnv();
  break;

// 在 createCloudProvider() 中添加
case 'newcloud':
  return new NewCloudProvider(config as NewCloudConfig);
```

### 步骤 4: 更新环境变量示例

在 `env.example.txt` 中添加新厂商的配置示例。

## 设计优势

1. **职责分离**: 每个 provider 负责读取自己的配置，工厂函数只负责选择，互不干扰
2. **单一职责**: 每个提供者类只负责一个云厂商的实现和配置读取
3. **模块化**: 每个厂商拥有独立目录，代码组织更清晰
4. **易于扩展**: 添加新厂商只需创建新目录和实现接口，无需修改其他 provider 的代码
5. **类型安全**: 使用 TypeScript 类型系统确保配置正确
6. **统一接口**: 所有厂商使用相同的接口，调用方式一致
7. **配置灵活**: 通过环境变量动态选择云厂商，每个厂商的配置完全独立
8. **低耦合**: 各 provider 之间完全解耦，修改一个 provider 不会影响其他 provider

