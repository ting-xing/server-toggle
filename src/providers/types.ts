/**
 * 云服务器实例状态
 */
export enum InstanceStatus {
  Pending = 'Pending',
  Starting = 'Starting',
  Running = 'Running',
  Stopping = 'Stopping',
  Stopped = 'Stopped',
  Unknown = 'Unknown',
}

/**
 * 统一的实例详细信息接口
 * 所有云厂商必须返回此格式，确保前端统一处理
 */
export interface InstanceDetails {
  // ========== 必需字段（所有提供商必须返回）==========
  /** 实例 ID */
  instanceId: string;
  /** 实例状态 */
  status: InstanceStatus;
  
  // ========== 标准可选字段（推荐返回，但不强制）==========
  /** 实例名称 */
  instanceName?: string;
  /** 实例规格 */
  instanceType?: string;
  /** CPU 核数 */
  cpu?: number;
  /** 内存大小（GB） */
  memory?: number;
  /** 公网 IP 地址列表 */
  publicIpAddress?: string[];
  /** 内网 IP 地址列表 */
  privateIpAddress?: string[];
  /** 可用区 */
  zoneId?: string;
  /** 操作系统名称 */
  osName?: string;
  /** 镜像 ID */
  imageId?: string;
  /** 创建时间（ISO 8601 格式） */
  creationTime?: string;
  /** 过期时间（ISO 8601 格式） */
  expiredTime?: string;
  /** 描述 */
  description?: string;
  
  // ========== 额外信息（厂商自定义）==========
  /**
   * 额外信息字段
   * 键值对形式，厂商可以添加任何自定义信息
   * 前端可以灵活渲染这些信息
   * 
   * 类型限制：string | number | string[] | boolean | null
   * 避免复杂嵌套对象，保持简单
   * 
   * 示例：
   * {
   *   "网络类型": "VPC",
   *   "带宽": "100Mbps",
   *   "磁盘类型": "SSD",
   *   "标签": ["生产环境", "Web服务"]
   * }
   */
  extra?: Record<string, string | number | string[] | boolean | null>;
}

/**
 * 云厂商提供者接口
 * 所有云厂商实现类必须实现此接口
 */
export interface ICloudProvider {
  /**
   * 启动云服务器实例
   * @param instanceId 实例ID，如果未提供则使用配置中的默认实例ID
   * @returns Promise<string> 返回请求ID或操作标识
   */
  startInstance(instanceId?: string): Promise<string>;

  /**
   * 停止云服务器实例
   * @param instanceId 实例ID，如果未提供则使用配置中的默认实例ID
   * @returns Promise<string> 返回请求ID或操作标识
   */
  stopInstance(instanceId?: string): Promise<string>;

  /**
   * 获取云服务器实例的当前状态
   * @param instanceId 实例ID，如果未提供则使用配置中的默认实例ID
   * @returns Promise<InstanceStatus> 返回实例状态
   */
  getInstanceStatus(instanceId?: string): Promise<InstanceStatus>;

  /**
   * 获取实例详细信息
   * 返回统一的、与提供商无关的格式
   * 所有提供商必须实现此方法，至少返回必需字段（instanceId 和 status）
   * 
   * @param instanceId 实例ID，如果未提供则使用配置中的默认实例ID
   * @returns Promise<InstanceDetails> 返回实例详细信息
   */
  getInstanceDetails(instanceId?: string): Promise<InstanceDetails>;

  /**
   * 获取提供者名称
   * @returns string 云厂商名称，如 'aliyun', 'tencentcloud' 等
   */
  getProviderName(): string;
}

/**
 * 云厂商配置基类
 */
export interface CloudProviderConfig {
  provider: string;
  instanceId: string;
}

/**
 * 阿里云配置
 */
export interface AliyunConfig extends CloudProviderConfig {
  provider: 'aliyun';
  region: string;
  accessKeyId: string;
  accessKeySecret: string;
}

/**
 * 腾讯云配置
 */
export interface TencentCloudConfig extends CloudProviderConfig {
  provider: 'tencentcloud';
  region: string;
  secretId: string;
  secretKey: string;
}

/**
 * 演示提供者配置
 * 注意：这不是一个实际的服务提供商，仅用于演示和测试目的
 */
export interface DemoConfig extends CloudProviderConfig {
  provider: 'demo';
}

/**
 * 所有支持的云厂商配置类型
 */
export type SupportedCloudConfig = AliyunConfig | TencentCloudConfig | DemoConfig;

