"use client"

import { ConfigSheet } from "@/components/config-sheet"
import { LogsSheet } from "@/components/logs-sheet"
import { StatusSheet } from "@/components/status-sheet"
import { ThemeToggle } from "@/components/theme-toggle"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { WebhookSheet } from "@/components/webhook-sheet"
import { apiRequest } from "@/lib/api-client"
import { InstanceDetails } from "@/providers/types"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Activity,
  FileText,
  Loader2,
  LogOut,
  Power,
  PowerOff,
  RefreshCw,
  Settings,
  Webhook,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { RecentTrendChart } from "@/components/recent-trend-chart"

interface StatusResponse extends InstanceDetails {
  provider: string
  lastUpdated: string
}

export function MainContent() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [openSheet, setOpenSheet] = useState<
    "status" | "logs" | "config" | "webhook" | null
  >(null)

  // 获取服务器状态（自动轮询）
  const {
    data: statusData,
    isLoading: statusLoading,
    isFetching: statusFetching,
    refetch: refetchStatus,
  } = useQuery<StatusResponse>({
    queryKey: ["status"],
    queryFn: async () => {
      const result = await apiRequest<StatusResponse>("/api/status")
      if (!result.success) {
        throw new Error(result.error || "获取状态失败")
      }
      return result.data!
    },
    refetchInterval: (query) => {
      const status = query.state.data?.status
      // 如果状态是 Starting 或 Stopping，每 2 秒轮询
      // 如果状态是 Running 或 Stopped，每 5 秒轮询
      if (status === "Starting" || status === "Stopping") {
        return 2000
      }
      return 5000
    },
  })

  // 启动服务器
  const startMutation = useMutation({
    mutationFn: async () => {
      const result = await apiRequest("/api/start", { method: "POST" })
      if (!result.success) {
        throw new Error(result.error || "启动失败")
      }
      return result
    },
    onSuccess: () => {
      toast.success("服务器启动请求已发送")
      // 使状态查询缓存失效，自动重新获取
      queryClient.invalidateQueries({ queryKey: ["status"] })
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  // 停止服务器
  const stopMutation = useMutation({
    mutationFn: async () => {
      const result = await apiRequest("/api/stop", { method: "POST" })
      if (!result.success) {
        throw new Error(result.error || "停止失败")
      }
      return result
    },
    onSuccess: () => {
      toast.success("服务器停止请求已发送")
      // 使状态查询缓存失效，自动重新获取
      queryClient.invalidateQueries({ queryKey: ["status"] })
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  // 登出
  const handleLogout = async () => {
    await apiRequest("/api/auth/logout", { method: "POST" })
    router.push("/login")
    router.refresh()
  }

  const status = statusData?.status || "Unknown"
  const isLoading = statusLoading || startMutation.isPending || stopMutation.isPending

  // 根据状态决定按钮样式和操作
  const getButtonConfig = () => {
    switch (status) {
      case "Running":
        return {
          label: "停止",
          icon: PowerOff,
          variant: "destructive" as const,
          onClick: () => stopMutation.mutate(),
          disabled: isLoading,
        }
      case "Stopped":
        return {
          label: "启动",
          icon: Power,
          variant: "default" as const,
          onClick: () => startMutation.mutate(),
          disabled: isLoading,
        }
      case "Starting":
        return {
          label: "启动中...",
          icon: Loader2,
          variant: "secondary" as const,
          onClick: () => {},
          disabled: true,
        }
      case "Stopping":
        return {
          label: "停止中...",
          icon: Loader2,
          variant: "secondary" as const,
          onClick: () => {},
          disabled: true,
        }
      default:
        return {
          label: "检查状态",
          icon: RefreshCw,
          variant: "outline" as const,
          onClick: () => refetchStatus(),
          disabled: isLoading,
        }
    }
  }

  const buttonConfig = getButtonConfig()
  const ButtonIcon = buttonConfig.icon

  return (
    <div className="flex min-h-screen flex-col">
      {/* 顶部栏 */}
      <header className="flex items-center justify-between border-b p-4">
        <h1 className="text-lg font-semibold">Server Toggle</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            title="登出"
          >
            <LogOut className="h-4 w-4" />
          </Button>
          <ThemeToggle />
        </div>
      </header>

      {/* 主内容区 */}
      <main className="flex flex-1 items-center justify-center p-4">
        <div className="flex flex-col items-center gap-8">
          {/* 状态显示 */}
          {statusData && (
            <Badge
              variant={
                status === "Running"
                  ? "default"
                  : status === "Stopped"
                    ? "secondary"
                    : "outline"
              }
              className="text-sm"
            >
              {status === "Running" && "运行中"}
              {status === "Stopped" && "已停止"}
              {status === "Starting" && "启动中"}
              {status === "Stopping" && "停止中"}
              {status === "Unknown" && "未知状态"}
            </Badge>
          )}

          {/* 中央按钮 */}
          <Button
            size="lg"
            variant={buttonConfig.variant}
            onClick={buttonConfig.onClick}
            disabled={buttonConfig.disabled}
            className="h-32 w-32 rounded-full text-lg cursor-pointer"
          >
            <ButtonIcon
              className={`h-8 w-8 ${buttonConfig.icon === Loader2 ? "animate-spin" : ""}`}
            />
            <span className="ml-2">{buttonConfig.label}</span>
          </Button>

          {/* 功能按钮组 */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOpenSheet("status")}
            >
              <Activity className="mr-2 h-4 w-4" />
              运行状态
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOpenSheet("logs")}
            >
              <FileText className="mr-2 h-4 w-4" />
              日志
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOpenSheet("webhook")}
            >
              <Webhook className="mr-2 h-4 w-4" />
              Webhook
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOpenSheet("config")}
            >
              <Settings className="mr-2 h-4 w-4" />
              配置
            </Button>
          </div>
        </div>
      </main>

      {/* 右下角近期调用趋势小图 */}
      <RecentTrendChart />

      {/* 功能弹框 */}
      <StatusSheet
        open={openSheet === "status"}
        onOpenChange={(open) => setOpenSheet(open ? "status" : null)}
        statusData={statusData}
        isRefreshing={statusFetching}
        onRefresh={refetchStatus}
      />
      <LogsSheet
        open={openSheet === "logs"}
        onOpenChange={(open) => setOpenSheet(open ? "logs" : null)}
      />
      <WebhookSheet
        open={openSheet === "webhook"}
        onOpenChange={(open) => setOpenSheet(open ? "webhook" : null)}
      />
      <ConfigSheet
        open={openSheet === "config"}
        onOpenChange={(open) => setOpenSheet(open ? "config" : null)}
      />
    </div>
  )
}

