import type { ICloudProvider, SupportedCloudConfig, AliyunConfig, TencentCloudConfig, DemoConfig } from './types';
import { AliyunProvider } from './aliyun';
import { TencentCloudProvider } from './tencentcloud';
import { DemoProvider } from './demo';

/**
 * 云厂商提供者工厂函数
 * 根据配置创建对应的云厂商提供者实例
 * 用于直接传入配置创建实例（如测试场景）
 */
export function createCloudProvider(config: SupportedCloudConfig): ICloudProvider {
  switch (config.provider) {
    case 'aliyun':
      return new AliyunProvider(config as AliyunConfig);
    
    case 'tencentcloud':
      return new TencentCloudProvider(config as TencentCloudConfig);
    
    case 'demo':
      return new DemoProvider(config as DemoConfig);
    
    default:
      throw new Error(`Unsupported cloud provider: ${(config as SupportedCloudConfig).provider}`);
  }
}

/**
 * 获取云厂商提供者实例（单例模式）
 * 每个 provider 负责读取自己的配置，实现职责分离
 */
let cloudProviderInstance: ICloudProvider | null = null;

export function getCloudProvider(): ICloudProvider {
  if (!cloudProviderInstance) {
    const provider = process.env.CLOUD_PROVIDER?.toLowerCase() || 'demo';

    if (!provider) {
      throw new Error('CLOUD_PROVIDER environment variable is required');
    }

    // 根据 CLOUD_PROVIDER 环境变量，调用对应 provider 的静态方法创建实例
    // 每个 provider 负责读取自己的配置，实现职责分离
    switch (provider) {
      case 'aliyun':
        cloudProviderInstance = AliyunProvider.createFromEnv();
        break;
      
      case 'tencentcloud':
        cloudProviderInstance = TencentCloudProvider.createFromEnv();
        break;
      
      case 'demo':
        cloudProviderInstance = DemoProvider.createFromEnv();
        break;
      
      default:
        throw new Error(`Unsupported cloud provider: ${provider}. Supported providers: aliyun, tencentcloud, demo`);
    }
  }
  return cloudProviderInstance;
}

// 导出类型和接口，方便外部使用
export type { ICloudProvider, SupportedCloudConfig, AliyunConfig, TencentCloudConfig, DemoConfig, InstanceDetails } from './types';
export { InstanceStatus } from './types';

