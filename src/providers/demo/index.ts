import type { ICloudProvider, DemoConfig, InstanceDetails } from '../types';
import { InstanceStatus } from '../types';

// 使用模块级变量存储状态，确保在所有实例间共享
let currentStatus: InstanceStatus = InstanceStatus.Stopped;

/**
 * 演示提供者实现
 * 这是一个演示/样例提供者，不进行真实的 API 调用，仅返回模拟数据用于演示
 * 注意：这不是一个实际的服务提供商，仅用于演示和测试目的
 */
export class DemoProvider implements ICloudProvider {
  private config: DemoConfig;

  constructor(config: DemoConfig) {
    this.config = config;
  }

  /**
   * 从环境变量加载演示配置并创建实例
   * 每个 provider 负责读取自己的配置，实现职责分离
   */
  static createFromEnv(): DemoProvider {
    const instanceId = process.env.DEMO_INSTANCE_ID || 'demo-instance-001';

    const config: DemoConfig = {
      provider: 'demo',
      instanceId,
    };

    return new DemoProvider(config);
  }

  getProviderName(): string {
    return 'demo';
  }

  /**
   * 模拟启动实例
   * 状态变化：Stopped -> Starting -> Running
   */
  async startInstance(_instanceId?: string): Promise<string> {
    // 模拟异步操作延迟
    await new Promise(resolve => setTimeout(resolve, 500));
    
    if (currentStatus === InstanceStatus.Stopped) {
      currentStatus = InstanceStatus.Starting;
      
      // 模拟启动过程，1秒后变为运行中
      setTimeout(() => {
        if (currentStatus === InstanceStatus.Starting) {
          currentStatus = InstanceStatus.Running;
        }
      }, 1000);
    }
    
    return `demo-request-${Date.now()}`;
  }

  /**
   * 模拟停止实例
   * 状态变化：Running -> Stopping -> Stopped
   */
  async stopInstance(_instanceId?: string): Promise<string> {
    // 模拟异步操作延迟
    await new Promise(resolve => setTimeout(resolve, 500));
    
    if (currentStatus === InstanceStatus.Running) {
      currentStatus = InstanceStatus.Stopping;
      
      // 模拟停止过程，1秒后变为已停止
      setTimeout(() => {
        if (currentStatus === InstanceStatus.Stopping) {
          currentStatus = InstanceStatus.Stopped;
        }
      }, 1000);
    }
    
    return `demo-request-${Date.now()}`;
  }

  async getInstanceStatus(_instanceId?: string): Promise<InstanceStatus> {
    // 模拟网络延迟
    await new Promise(resolve => setTimeout(resolve, 100));
    
    return currentStatus;
  }

  /**
   * 获取实例详细信息
   * 返回模拟的实例信息
   */
  async getInstanceDetails(instanceId?: string): Promise<InstanceDetails> {
    const targetInstanceId = instanceId || this.config.instanceId;
    
    // 模拟网络延迟
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const status = currentStatus;
    
    // 根据状态返回不同的模拟数据
    const baseDetails: InstanceDetails = {
      instanceId: targetInstanceId,
      status,
      instanceName: '演示服务器实例',
      instanceType: 'ecs.c6.large',
      cpu: 2,
      memory: 4,
      publicIpAddress: ['47.96.123.45'],
      privateIpAddress: ['172.16.0.10'],
      zoneId: 'cn-hangzhou-h',
      osName: 'Ubuntu 22.04 LTS',
      imageId: 'ubuntu_22_04_x64_20G_alibase',
      creationTime: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), // 30天前
      expiredTime: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1年后
      description: '这是一个演示实例，用于展示 Server Toggle 的功能',
      extra: {
        '提供者类型': '演示模式',
        '网络类型': 'VPC',
        '计费方式': '按量付费',
        '标签': ['演示', '测试'],
        '注意': '这不是真实的云服务器实例',
      },
    };
    
    return baseDetails;
  }
}

