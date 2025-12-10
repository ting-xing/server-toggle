"use client"

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { StickyFooter } from "@/components/ui/sticky-footer"
import { RefreshCw, Loader2 } from "lucide-react"
import { format } from "date-fns"
import { zhCN } from "date-fns/locale"
import { CopyableText } from "@/components/ui/copyable-text"
import { useIsMobile } from "@/lib/use-is-mobile"
import { cn } from "@/lib/utils"
import type { InstanceStatus, InstanceDetails } from "@/providers/types"

interface StatusSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  statusData?: InstanceDetails & {
    provider: string
    lastUpdated: string
  }
  isRefreshing?: boolean
  onRefresh: () => void
}

export function StatusSheet({
  open,
  onOpenChange,
  statusData,
  isRefreshing = false,
  onRefresh,
}: StatusSheetProps) {
  const isMobile = useIsMobile()

  const getStatusLabel = (status: InstanceStatus) => {
    switch (status) {
      case "Running":
        return "运行中"
      case "Stopped":
        return "已停止"
      case "Starting":
        return "启动中"
      case "Stopping":
        return "停止中"
      default:
        return "未知"
    }
  }

  const getStatusColor = (status: InstanceStatus) => {
    switch (status) {
      case "Running":
        return "default"
      case "Stopped":
        return "secondary"
      case "Starting":
      case "Stopping":
        return "outline"
      default:
        return "outline"
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent 
        side={isMobile ? "bottom" : "right"}
        className={cn(
          "flex flex-col overflow-hidden p-0",
          isMobile && "h-[90dvh]"
        )}
      >
        <SheetHeader className="shrink-0 px-4 pt-4 pb-2 border-b">
          <SheetTitle>运行状态</SheetTitle>
          <SheetDescription>查看服务器当前状态信息</SheetDescription>
        </SheetHeader>

        <div className="flex-1 min-h-0 flex flex-col">
          <ScrollArea className="flex-1 min-h-0">
            <div className="p-4 space-y-4 relative">
              {isRefreshing && statusData && (
                <div className="absolute inset-0 bg-background/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>刷新中...</span>
                  </div>
                </div>
              )}
              {statusData ? (
                <>
                  {/* 基本状态信息 */}
                  <div className="space-y-4 rounded-lg border p-4">
                <h3 className="text-sm font-semibold">基本状态</h3>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">
                      当前状态
                    </label>
                    <div>
                      <Badge variant={getStatusColor(statusData.status)}>
                        {getStatusLabel(statusData.status)}
                      </Badge>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">
                      云服务商
                    </label>
                    <p className="text-sm">{statusData.provider}</p>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">
                      实例 ID
                    </label>
                    <CopyableText text={statusData.instanceId} label="实例 ID" />
                  </div>

                  {statusData.instanceName && (
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">
                        实例名称
                      </label>
                      <p className="text-sm">{statusData.instanceName}</p>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">
                      最后更新时间
                    </label>
                    <p className="text-sm">
                      {format(new Date(statusData.lastUpdated), "yyyy-MM-dd HH:mm:ss", {
                        locale: zhCN,
                      })}
                    </p>
                  </div>
                </div>
              </div>

              {/* 实例配置信息 */}
              {(statusData.instanceType || statusData.cpu || statusData.memory) && (
                <div className="space-y-4 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">实例配置</h3>
                  <div className="space-y-3">
                    {statusData.instanceType && (
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">
                          实例规格
                        </label>
                        <CopyableText text={statusData.instanceType} label="实例规格" />
                      </div>
                    )}

                    {statusData.cpu && (
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">
                          CPU 核数
                        </label>
                        <p className="text-sm">{statusData.cpu} 核</p>
                      </div>
                    )}

                    {statusData.memory && (
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">
                          内存大小
                        </label>
                        <p className="text-sm">{statusData.memory} GB</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 网络和系统信息 */}
              {(statusData.publicIpAddress?.length || statusData.osName || statusData.zoneId) && (
                <div className="space-y-4 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">网络与系统</h3>
                  <div className="space-y-3">
                    {statusData.publicIpAddress && statusData.publicIpAddress.length > 0 && (
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">
                          公网 IP
                        </label>
                        <div className="space-y-1">
                          {statusData.publicIpAddress.map((ip, index) => (
                            <CopyableText key={index} text={ip} label="公网 IP" />
                          ))}
                        </div>
                      </div>
                    )}

                    {statusData.osName && (
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">
                          操作系统
                        </label>
                        <p className="text-sm">{statusData.osName}</p>
                      </div>
                    )}

                    {statusData.zoneId && (
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">
                          可用区
                        </label>
                        <CopyableText text={statusData.zoneId} label="可用区" />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 时间信息 */}
              {(statusData.creationTime || statusData.expiredTime) && (
                <div className="space-y-4 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">时间信息</h3>
                  <div className="space-y-3">
                    {statusData.creationTime && (
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">
                          创建时间
                        </label>
                        <p className="text-sm">
                          {format(new Date(statusData.creationTime), "yyyy-MM-dd HH:mm:ss", {
                            locale: zhCN,
                          })}
                        </p>
                      </div>
                    )}

                    {statusData.expiredTime && (
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">
                          过期时间
                        </label>
                        <p className="text-sm">
                          {format(new Date(statusData.expiredTime), "yyyy-MM-dd HH:mm:ss", {
                            locale: zhCN,
                          })}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 额外信息 */}
              {statusData.extra && Object.keys(statusData.extra).length > 0 && (
                <div className="space-y-4 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">额外信息</h3>
                  <div className="space-y-3">
                    {Object.entries(statusData.extra).map(([key, value]) => (
                      <div key={key} className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">
                          {key}
                        </label>
                        <p className="text-sm">
                          {Array.isArray(value)
                            ? value.join(", ")
                            : value === null || value === undefined
                              ? "-"
                              : String(value)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
                </>
              ) : (
                <p className="text-sm text-muted-foreground">加载中...</p>
              )}
            </div>
          </ScrollArea>
          
          {/* 固定在底部的刷新按钮 */}
          <StickyFooter>
            <Button 
              onClick={() => onRefresh()} 
              variant="outline" 
              className="w-full"
              disabled={isRefreshing}
            >
              {isRefreshing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="mr-2 h-4 w-4" />
              )}
              刷新状态
            </Button>
          </StickyFooter>
        </div>
      </SheetContent>
    </Sheet>
  )
}

