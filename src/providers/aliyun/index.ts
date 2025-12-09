import type { ICloudProvider, AliyunConfig, InstanceDetails } from '../types';
import { InstanceStatus } from '../types';
import Ecs20140526, { StartInstanceRequest, StopInstanceRequest, DescribeInstanceAttributeRequest } from '@alicloud/ecs20140526';
import { $OpenApiUtil } from '@alicloud/openapi-core';

/**
 * 阿里云 ECS 提供者实现
 */
export class AliyunProvider implements ICloudProvider {
  private config: AliyunConfig;
  private client: Ecs20140526 | null = null;

  constructor(config: AliyunConfig) {
    this.config = config;
  }

  /**
   * 从环境变量加载阿里云配置并创建实例
   * 每个 provider 负责读取自己的配置，实现职责分离
   */
  static createFromEnv(): AliyunProvider {
    const region = process.env.ALIYUN_REGION;
    const accessKeyId = process.env.ALIYUN_ACCESS_KEY_ID;
    const accessKeySecret = process.env.ALIYUN_ACCESS_KEY_SECRET;
    const instanceId = process.env.ALIYUN_INSTANCE_ID;

    if (!region || !accessKeyId || !accessKeySecret || !instanceId) {
      throw new Error(
        'Missing required Aliyun configuration: ALIYUN_REGION, ALIYUN_ACCESS_KEY_ID, ALIYUN_ACCESS_KEY_SECRET, ALIYUN_INSTANCE_ID'
      );
    }

    const config: AliyunConfig = {
      provider: 'aliyun',
      region,
      accessKeyId,
      accessKeySecret,
      instanceId,
    };

    return new AliyunProvider(config);
  }

  getProviderName(): string {
    return 'aliyun';
  }

  async startInstance(instanceId?: string): Promise<string> {
    const targetInstanceId = instanceId || this.config.instanceId;
    
    try {
      const client = this.getClient();
      const request = new StartInstanceRequest({
        regionId: this.config.region,
        instanceId: targetInstanceId,
      });
      
      const response = await client.startInstance(request);
      return response.body?.requestId || `request-${Date.now()}`;
    } catch (error) {
      throw new Error(`Failed to start Aliyun instance ${targetInstanceId}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async stopInstance(instanceId?: string): Promise<string> {
    const targetInstanceId = instanceId || this.config.instanceId;
    
    try {
      const client = this.getClient();
      const request = new StopInstanceRequest({
        regionId: this.config.region,
        instanceId: targetInstanceId,
        forceStop: false, // 非强制停止，允许实例正常关闭
      });
      
      const response = await client.stopInstance(request);
      return response.body?.requestId || `request-${Date.now()}`;
    } catch (error) {
      throw new Error(`Failed to stop Aliyun instance ${targetInstanceId}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async getInstanceStatus(instanceId?: string): Promise<InstanceStatus> {
    const details = await this.getInstanceDetails(instanceId);
    return details.status;
  }

  /**
   * 获取实例详细信息
   * 返回统一的 InstanceDetails 格式
   */
  async getInstanceDetails(instanceId?: string): Promise<InstanceDetails> {
    const targetInstanceId = instanceId || this.config.instanceId;
    
    try {
      const client = this.getClient();
      const request = new DescribeInstanceAttributeRequest({
        regionId: this.config.region,
        instanceId: targetInstanceId,
      });
      
      const response = await client.describeInstanceAttribute(request);
      const instance = response.body;
      
      if (!instance) {
        throw new Error('Instance not found');
      }
      
      // 映射状态
      const status = this.mapAliyunStatusToInstanceStatus(instance.status || '');
      
      // 构建额外信息
      const extra: Record<string, string | number | string[] | boolean | null> = {};
      
      // 网络相关
      if (instance.instanceNetworkType) {
        extra['网络类型'] = instance.instanceNetworkType;
      }
      if (instance.instanceChargeType) {
        extra['计费方式'] = instance.instanceChargeType;
      }
      if (instance.securityGroupIds?.securityGroupId) {
        const sgIds = instance.securityGroupIds.securityGroupId;
        if (sgIds && sgIds.length > 0) {
          extra['安全组ID'] = sgIds.length === 1 ? sgIds[0] : sgIds;
        }
      }
      if (instance.vpcAttributes?.vpcId) {
        extra['VPC ID'] = instance.vpcAttributes.vpcId;
      }
      if (instance.vpcAttributes?.vSwitchId) {
        extra['交换机ID'] = instance.vpcAttributes.vSwitchId;
      }
      if (instance.privateIpAddress?.ipAddress) {
        const privateIps = instance.privateIpAddress.ipAddress;
        if (privateIps && privateIps.length > 0) {
          extra['内网IP'] = privateIps.length === 1 ? privateIps[0] : privateIps;
        }
      }
      
      // 磁盘相关
      if (instance.deviceAvailable) {
        extra['是否可挂载数据盘'] = instance.deviceAvailable;
      }
      
      // 标签
      if (instance.tags?.tag && instance.tags.tag.length > 0) {
        const tagValues = instance.tags.tag.map((t: { tagKey?: string; tagValue?: string }) => `${t.tagKey || ''}:${t.tagValue || ''}`);
        extra['标签'] = tagValues;
      }
      
      return {
        // 必需字段
        instanceId: targetInstanceId,
        status,
        
        // 标准可选字段
        instanceName: instance.instanceName,
        instanceType: instance.instanceType,
        cpu: instance.cpu,
        memory: instance.memory ? instance.memory / 1024 : undefined, // 转换为 GB
        creationTime: instance.creationTime,
        expiredTime: instance.expiredTime,
        publicIpAddress: instance.publicIpAddress?.ipAddress,
        privateIpAddress: instance.privateIpAddress?.ipAddress,
        osName: instance.osName,
        zoneId: instance.zoneId,
        imageId: instance.imageId,
        description: instance.description,
        
        // 额外信息
        extra: Object.keys(extra).length > 0 ? extra : undefined,
      };
    } catch (error) {
      throw new Error(`Failed to get Aliyun instance details ${targetInstanceId}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * 将阿里云状态映射到统一的状态枚举
   * 阿里云实例状态参考：https://help.aliyun.com/document_detail/25687.html
   * 可能值：Pending（创建中）、Running（运行中）、Starting（启动中）、Stopping（停止中）、Stopped（已停止）
   */
  private mapAliyunStatusToInstanceStatus(aliyunStatus: string): InstanceStatus {
    const statusMap: Record<string, InstanceStatus> = {
      'Pending': InstanceStatus.Pending,
      'Starting': InstanceStatus.Starting,
      'Running': InstanceStatus.Running,
      'Stopping': InstanceStatus.Stopping,
      'Stopped': InstanceStatus.Stopped,
      // 其他可能的状态映射
      'Creating': InstanceStatus.Pending,
      'Rebooting': InstanceStatus.Starting,
    };
    return statusMap[aliyunStatus] || InstanceStatus.Unknown;
  }

  /**
   * 获取或创建阿里云 ECS 客户端（懒加载，单例模式）
   */
  private getClient(): Ecs20140526 {
    if (!this.client) {
      const config = new $OpenApiUtil.Config({
        accessKeyId: this.config.accessKeyId,
        accessKeySecret: this.config.accessKeySecret,
        regionId: this.config.region,
        endpoint: `ecs.${this.config.region}.aliyuncs.com`,
      });
      this.client = new Ecs20140526(config);
    }
    return this.client;
  }
}

