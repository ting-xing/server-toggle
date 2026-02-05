"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useState, useMemo } from "react"
import { ECharts } from "@/components/ui/echarts"
import type { EChartsOption } from "echarts"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { useIsMobile } from "@/lib/use-is-mobile"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { StickyFooter } from "@/components/ui/sticky-footer"
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyMedia } from "@/components/ui/empty"
import { FileText, AlertTriangle, Webhook, RefreshCw, Loader2, Search, Filter, Clock } from "lucide-react"
import { apiRequest } from "@/lib/api-client"
import { format } from "date-fns"
import { zhCN } from "date-fns/locale"

interface LogEntry {
  id: string
  timestamp: string
  action: "start" | "stop"
  status: "success" | "error"
  source?: "webhook" | "panel" // 操作来源
  requestId?: string
  message: string
  error?: string
}

type FilterType = "all" | "error" | "success"
type TimeRange = "24h" | "7d" | "30d" | "all"

interface LogsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const DEFAULT_LIMIT = process.env.NEXT_PUBLIC_MAX_LOGS // 默认只加载最近 100 条
const LIST_RENDER_LIMIT = 100 // 列表最大渲染数

const TIME_RANGE_OPTIONS: { value: TimeRange; label: string; hours: number }[] = [
  { value: "24h", label: "最近 24 小时", hours: 24 },
  { value: "7d", label: "最近 7 天", hours: 24 * 7 },
  { value: "30d", label: "最近 30 天", hours: 24 * 30 },
  { value: "all", label: "全部", hours: Infinity },
]

export function LogsSheet({ open, onOpenChange }: LogsSheetProps) {
  const [filter, setFilter] = useState<FilterType>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [viewMode, setViewMode] = useState<"list" | "chart">("list")
  const [timeRange, setTimeRange] = useState<TimeRange>("7d")
  const queryClient = useQueryClient()
  const isMobile = useIsMobile()

  // 构建查询参数
  const queryParams = new URLSearchParams({
    limit: String(DEFAULT_LIMIT),
  })
  if (filter !== "all") {
    queryParams.append("filter", filter)
  }
  if (searchQuery.trim()) {
    queryParams.append("search", searchQuery.trim())
  }

  const { data: logsData, isLoading, isRefetching } = useQuery<{
    logs: LogEntry[]
    stats: { total: number; errorCount: number }
  }>({
    queryKey: ["logs", DEFAULT_LIMIT, filter, searchQuery],
    queryFn: async () => {
      const result = await apiRequest<{
        logs: LogEntry[]
        stats: { total: number; errorCount: number }
      }>(`/api/logs?${queryParams.toString()}`)
      if (!result.success) {
        throw new Error(result.error || "获取日志失败")
      }
      return result.data!
    },
    enabled: open, // 只在打开时获取
    refetchInterval: open ? 5000 : false, // 打开时每 5 秒刷新
  })

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["logs"] })
  }

  const totalCount = logsData?.stats?.total || 0
  const errorCount = logsData?.stats?.errorCount || 0

  // 获取时间范围对应的毫秒数
  const timeRangeMs = useMemo(() => {
    const option = TIME_RANGE_OPTIONS.find((opt) => opt.value === timeRange)
    return option ? option.hours * 60 * 60 * 1000 : Infinity
  }, [timeRange])

  // Hook: 成功/失败趋势数据（按时间）
  const useSuccessErrorTrend = () => {
    return useMemo(() => {
      if (!logsData?.logs?.length) return []

      const now = new Date().getTime()
      const map = new Map<
        string,
        {
          timeLabel: string
          success: number
          error: number
        }
      >()

      // 根据时间范围决定聚合粒度
      const isDaily = timeRangeMs > 24 * 60 * 60 * 1000
      const formatLabel = (d: Date) => {
        const month = (d.getMonth() + 1).toString().padStart(2, "0")
        const day = d.getDate().toString().padStart(2, "0")
        if (isDaily) {
          return `${month}-${day}`
        }
        const hour = d.getHours().toString().padStart(2, "0")
        return `${month}-${day} ${hour}:00`
      }

      logsData.logs.forEach((log) => {
        const ts = new Date(log.timestamp).getTime()
        if (Number.isNaN(ts)) return
        if (timeRangeMs !== Infinity && now - ts > timeRangeMs) return

        const d = new Date(ts)
        const label = formatLabel(d)

        if (!map.has(label)) {
          map.set(label, {
            timeLabel: label,
            success: 0,
            error: 0,
          })
        }
        const bucket = map.get(label)!
        if (log.status === "success") {
          bucket.success += 1
        } else {
          bucket.error += 1
        }
      })

      return Array.from(map.values()).sort((a, b) =>
        a.timeLabel.localeCompare(b.timeLabel),
      )
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [logsData, timeRangeMs])
  }

  // Hook: 启动/停止次数趋势数据（按时间）
  const useActionTrend = () => {
    return useMemo(() => {
      if (!logsData?.logs?.length) return []

      const now = new Date().getTime()
      const map = new Map<
        string,
        {
          timeLabel: string
          start: number
          stop: number
        }
      >()

      const isDaily = timeRangeMs > 24 * 60 * 60 * 1000
      const formatLabel = (d: Date) => {
        const month = (d.getMonth() + 1).toString().padStart(2, "0")
        const day = d.getDate().toString().padStart(2, "0")
        if (isDaily) {
          return `${month}-${day}`
        }
        const hour = d.getHours().toString().padStart(2, "0")
        return `${month}-${day} ${hour}:00`
      }

      logsData.logs.forEach((log) => {
        const ts = new Date(log.timestamp).getTime()
        if (Number.isNaN(ts)) return
        if (timeRangeMs !== Infinity && now - ts > timeRangeMs) return

        const d = new Date(ts)
        const label = formatLabel(d)

        if (!map.has(label)) {
          map.set(label, {
            timeLabel: label,
            start: 0,
            stop: 0,
          })
        }
        const bucket = map.get(label)!
        if (log.action === "start") {
          bucket.start += 1
        } else {
          bucket.stop += 1
        }
      })

      return Array.from(map.values()).sort((a, b) =>
        a.timeLabel.localeCompare(b.timeLabel),
      )
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [logsData, timeRangeMs])
  }

  // Hook: 主机在线/离线统计（基于启动/停止操作推断）
  const useServerStatusTrend = () => {
    return useMemo(() => {
      if (!logsData?.logs?.length) return []

      const now = new Date().getTime()
      const map = new Map<
        string,
        {
          timeLabel: string
          online: number
          offline: number
        }
      >()

      const isDaily = timeRangeMs > 24 * 60 * 60 * 1000
      const formatLabel = (d: Date) => {
        const month = (d.getMonth() + 1).toString().padStart(2, "0")
        const day = d.getDate().toString().padStart(2, "0")
        if (isDaily) {
          return `${month}-${day}`
        }
        const hour = d.getHours().toString().padStart(2, "0")
        return `${month}-${day} ${hour}:00`
      }

      // 按时间排序，追踪服务器状态
      const sortedLogs = [...logsData.logs]
        .filter((log) => {
          const ts = new Date(log.timestamp).getTime()
          if (Number.isNaN(ts)) return false
          if (timeRangeMs !== Infinity && now - ts > timeRangeMs) return false
          return log.status === "success" // 只统计成功的操作
        })
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())

      let currentStatus: "online" | "offline" = "offline"

      sortedLogs.forEach((log) => {
        const ts = new Date(log.timestamp).getTime()
        const d = new Date(ts)
        const label = formatLabel(d)

        if (!map.has(label)) {
          map.set(label, {
            timeLabel: label,
            online: 0,
            offline: 0,
          })
        }

        // 根据操作类型更新状态
        if (log.action === "start") {
          currentStatus = "online"
        } else if (log.action === "stop") {
          currentStatus = "offline"
        }

        // 记录当前时间点的状态
        const bucket = map.get(label)!
        if (currentStatus === "online") {
          bucket.online += 1
        } else {
          bucket.offline += 1
        }
      })

      return Array.from(map.values()).sort((a, b) =>
        a.timeLabel.localeCompare(b.timeLabel),
      )
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [logsData, timeRangeMs])
  }

  // Hook: 失败原因 TopN 数据
  const useErrorReasons = () => {
    return useMemo(() => {
      if (!logsData?.logs?.length) return []

      const errorMap = new Map<string, number>()

      logsData.logs.forEach((log) => {
        if (log.status === "error" && log.error) {
          // 简单分类：提取错误类型关键词
          let reason = "未知错误"
          const errorLower = log.error.toLowerCase()

          if (errorLower.includes("readtimeout") || errorLower.includes("timeout")) {
            reason = "超时错误"
          } else if (errorLower.includes("auth") || errorLower.includes("unauthorized")) {
            reason = "认证错误"
          } else if (errorLower.includes("network") || errorLower.includes("connection")) {
            reason = "网络错误"
          } else if (errorLower.includes("not found") || errorLower.includes("404")) {
            reason = "资源不存在"
          } else if (errorLower.includes("forbidden") || errorLower.includes("403")) {
            reason = "权限错误"
          } else if (errorLower.includes("server") || errorLower.includes("500")) {
            reason = "服务器错误"
          } else {
            // 尝试提取第一个有意义的词
            const match = log.error.match(/(\w+Error|\w+Exception)/i)
            if (match) {
              reason = match[1]
            }
          }

          errorMap.set(reason, (errorMap.get(reason) || 0) + 1)
        }
      })

      return Array.from(errorMap.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 10) // Top 10
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [logsData])
  }

  // Hook: 来源分布数据
  const useSourceDistribution = () => {
    return useMemo(() => {
      if (!logsData?.logs?.length) return []

      const sourceMap = new Map<string, number>()

      logsData.logs.forEach((log) => {
        const source = log.source || "未知"
        const label = source === "webhook" ? "Webhook" : source === "panel" ? "控制面板" : "未知"
        sourceMap.set(label, (sourceMap.get(label) || 0) + 1)
      })

      return Array.from(sourceMap.entries()).map(([name, value]) => ({
        name,
        value,
      }))
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [logsData])
  }

  // 使用 hooks 获取数据
  const successErrorTrend = useSuccessErrorTrend()
  const actionTrend = useActionTrend()
  const serverStatusTrend = useServerStatusTrend()
  const errorReasons = useErrorReasons()
  const sourceDistribution = useSourceDistribution()

  // 成功/失败趋势图表配置
  const successErrorTrendOption: EChartsOption = useMemo(() => {
    if (!successErrorTrend.length) return {}

    return {
      tooltip: {
        trigger: "axis",
      },
      legend: {
        data: ["成功", "失败"],
        top: 0,
        textStyle: { fontSize: 10 },
      },
      grid: {
        left: 40,
        right: 16,
        top: 32,
        bottom: 32,
      },
      xAxis: {
        type: "category",
        data: successErrorTrend.map((d) => d.timeLabel),
        axisLabel: { fontSize: 10 },
      },
      yAxis: {
        type: "value",
        minInterval: 1,
        axisLabel: { fontSize: 10 },
      },
      series: [
        {
          name: "成功",
          type: "line",
          smooth: true,
          symbol: "none",
          data: successErrorTrend.map((d) => d.success),
          itemStyle: { color: "#10b981" },
        },
        {
          name: "失败",
          type: "line",
          smooth: true,
          symbol: "none",
          data: successErrorTrend.map((d) => d.error),
          itemStyle: { color: "#ef4444" },
        },
      ],
    }
  }, [successErrorTrend])

  // 启动/停止趋势图表配置
  const actionTrendOption: EChartsOption = useMemo(() => {
    if (!actionTrend.length) return {}

    return {
      tooltip: {
        trigger: "axis",
      },
      legend: {
        data: ["启动", "停止"],
        top: 0,
        textStyle: { fontSize: 10 },
      },
      grid: {
        left: 40,
        right: 16,
        top: 32,
        bottom: 32,
      },
      xAxis: {
        type: "category",
        data: actionTrend.map((d) => d.timeLabel),
        axisLabel: { fontSize: 10 },
      },
      yAxis: {
        type: "value",
        minInterval: 1,
        axisLabel: { fontSize: 10 },
      },
      series: [
        {
          name: "启动",
          type: "line",
          smooth: true,
          areaStyle: { opacity: 0.2 },
          symbol: "none",
          data: actionTrend.map((d) => d.start),
          itemStyle: { color: "#3b82f6" },
        },
        {
          name: "停止",
          type: "line",
          smooth: true,
          areaStyle: { opacity: 0.2 },
          symbol: "none",
          data: actionTrend.map((d) => d.stop),
          itemStyle: { color: "#f59e0b" },
        },
      ],
    }
  }, [actionTrend])

  // 成功/失败堆叠柱状图配置
  const successErrorStackedOption: EChartsOption = useMemo(() => {
    if (!successErrorTrend.length) return {}

    return {
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
      },
      legend: {
        data: ["成功", "失败"],
        top: 0,
        textStyle: { fontSize: 10 },
      },
      grid: {
        left: 40,
        right: 16,
        top: 32,
        bottom: 32,
      },
      xAxis: {
        type: "category",
        data: successErrorTrend.map((d) => d.timeLabel),
        axisLabel: { fontSize: 10, rotate: 45 },
      },
      yAxis: {
        type: "value",
        minInterval: 1,
        axisLabel: { fontSize: 10 },
      },
      series: [
        {
          name: "成功",
          type: "bar",
          stack: "status",
          data: successErrorTrend.map((d) => d.success),
          itemStyle: { color: "#10b981" },
        },
        {
          name: "失败",
          type: "bar",
          stack: "status",
          data: successErrorTrend.map((d) => d.error),
          itemStyle: { color: "#ef4444" },
        },
      ],
    }
  }, [successErrorTrend])

  // 主机在线/离线统计图表配置
  const serverStatusTrendOption: EChartsOption = useMemo(() => {
    if (!serverStatusTrend.length) return {}

    return {
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
      },
      legend: {
        data: ["在线", "离线"],
        top: 0,
        textStyle: { fontSize: 10 },
      },
      grid: {
        left: 40,
        right: 16,
        top: 32,
        bottom: 32,
      },
      xAxis: {
        type: "category",
        data: serverStatusTrend.map((d) => d.timeLabel),
        axisLabel: { fontSize: 10 },
      },
      yAxis: {
        type: "value",
        minInterval: 1,
        axisLabel: { fontSize: 10 },
      },
      series: [
        {
          name: "在线",
          type: "bar",
          stack: "status",
          data: serverStatusTrend.map((d) => d.online),
          itemStyle: { color: "#10b981" },
        },
        {
          name: "离线",
          type: "bar",
          stack: "status",
          data: serverStatusTrend.map((d) => d.offline),
          itemStyle: { color: "#6b7280" },
        },
      ],
    }
  }, [serverStatusTrend])

  // 失败原因 TopN 图表配置
  const errorReasonsOption: EChartsOption = useMemo(() => {
    if (!errorReasons.length) return {}

    return {
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
      },
      grid: {
        left: 60,
        right: 16,
        top: 16,
        bottom: 32,
      },
      xAxis: {
        type: "value",
        axisLabel: { fontSize: 10 },
      },
      yAxis: {
        type: "category",
        data: errorReasons.map((d) => d.name),
        axisLabel: { fontSize: 10 },
      },
      series: [
        {
          name: "错误次数",
          type: "bar",
          data: errorReasons.map((d) => d.value),
          itemStyle: { color: "#ef4444" },
        },
      ],
    }
  }, [errorReasons])

  // 来源分布饼图配置
  const sourceDistributionOption: EChartsOption = useMemo(() => {
    if (!sourceDistribution.length) return {}

    return {
      tooltip: {
        trigger: "item",
        formatter: "{a} <br/>{b}: {c} ({d}%)",
      },
      legend: {
        orient: "vertical",
        left: "left",
        top: "middle",
        textStyle: { fontSize: 10 },
      },
      series: [
        {
          name: "操作来源",
          type: "pie",
          radius: ["40%", "70%"],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 4,
            borderColor: "#fff",
            borderWidth: 1,
          },
          label: {
            show: true,
            fontSize: 10,
            formatter: "{b}: {c}",
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 12,
              fontWeight: "bold",
            },
          },
          data: sourceDistribution,
        },
      ],
    }
  }, [sourceDistribution])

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
          <SheetTitle>操作日志</SheetTitle>
          <SheetDescription>查看服务器操作历史记录</SheetDescription>
        </SheetHeader>

        {/* 过滤和搜索栏 */}
        <div className="shrink-0 px-4 py-3 border-b space-y-3">
          {/* 第一行：搜索和过滤 */}
          <div className="flex flex-wrap gap-2">
            <div className="flex-1 min-w-[200px] relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="搜索日志..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-8 pr-3 rounded-md border border-input bg-background text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
            <div className="relative">
              <Filter className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none z-10" />
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value as FilterType)}
                className="h-9 pl-8 pr-8 rounded-md border border-input bg-background text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 appearance-none cursor-pointer"
              >
                <option value="all">全部</option>
                <option value="error">仅错误</option>
                <option value="success">仅成功</option>
              </select>
            </div>

              <div className="relative">
                <Clock className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none z-10" />
                <select
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value as TimeRange)}
                  className="h-9 pl-8 pr-8 rounded-md border border-input bg-background text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 appearance-none cursor-pointer"
                >
                  {TIME_RANGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

          </div>

          {/* 第二行：统计信息和视图切换 */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="text-xs text-muted-foreground space-y-1">
              {errorCount > 0 && (
                <div>
                  共 {totalCount} 条日志，其中 {errorCount} 条错误
                  {filter !== "all" || searchQuery.trim() ? `（当前显示前 ${logsData?.logs?.length || 0} 条）` : ""}
                </div>
              )}
            </div>

            {/* 视图切换：列表 / 图表 */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`inline-flex items-center rounded-md px-2 py-1 text-[11px] border ${
                  viewMode === "list"
                    ? "border-primary text-primary bg-primary/5"
                    : "border-border text-muted-foreground bg-transparent"
                }`}
              >
                列表
              </button>
              <button
                type="button"
                onClick={() => setViewMode("chart")}
                className={`inline-flex items-center rounded-md px-2 py-1 text-[11px] border ${
                  viewMode === "chart"
                    ? "border-primary text-primary bg-primary/5"
                    : "border-border text-muted-foreground bg-transparent"
                }`}
              >
                图表
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col">
          <ScrollArea className="flex-1 min-h-0">
            <div className="p-4 relative">
              {isRefetching && logsData && (
                <div className="absolute inset-0 bg-background/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>刷新中...</span>
                  </div>
                </div>
              )}
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  <span className="ml-2 text-sm text-muted-foreground">加载中...</span>
                </div>
              ) : logsData?.logs && logsData.logs.length > 0 ? (
                viewMode === "chart" ? (
                  <div className="space-y-6 pr-2">
                    {/* 成功/失败趋势 */}
                    <div className="space-y-2">
                      <div>
                        <p className="text-sm font-medium">
                          成功/失败趋势
                          {timeRange !== "all" && `（${TIME_RANGE_OPTIONS.find((opt) => opt.value === timeRange)?.label}）`}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          受上方搜索与过滤条件影响
                        </p>
                      </div>
                      {successErrorTrend.length ? (
                        <div className="h-56">
                          <ECharts option={successErrorTrendOption} className="h-full w-full" />
                        </div>
                      ) : (
                        <div className="flex h-40 items-center justify-center rounded border">
                          <span className="text-xs text-muted-foreground">暂无数据</span>
                        </div>
                      )}
                    </div>

                    {/* 主机在线/离线统计 */}
                    <div className="space-y-2">
                      <div>
                        <p className="text-sm font-medium">
                          主机在线/离线统计
                          {timeRange !== "all" && `（${TIME_RANGE_OPTIONS.find((opt) => opt.value === timeRange)?.label}）`}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          基于成功的启动/停止操作推断服务器状态
                        </p>
                      </div>
                      {serverStatusTrend.length ? (
                        <div className="h-56">
                          <ECharts option={serverStatusTrendOption} className="h-full w-full" />
                        </div>
                      ) : (
                        <div className="flex h-40 items-center justify-center rounded border">
                          <span className="text-xs text-muted-foreground">暂无数据</span>
                        </div>
                      )}
                    </div>

                    {/* 启动/停止趋势 */}
                    <div className="space-y-2">
                      <div>
                        <p className="text-sm font-medium">
                          启动/停止趋势
                          {timeRange !== "all" && `（${TIME_RANGE_OPTIONS.find((opt) => opt.value === timeRange)?.label}）`}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          按时间统计启动和停止操作次数
                        </p>
                      </div>
                      {actionTrend.length ? (
                        <div className="h-56">
                          <ECharts option={actionTrendOption} className="h-full w-full" />
                        </div>
                      ) : (
                        <div className="flex h-40 items-center justify-center rounded border">
                          <span className="text-xs text-muted-foreground">暂无数据</span>
                        </div>
                      )}
                    </div>

                    {/* 成功/失败堆叠柱状图 */}
                    <div className="space-y-2">
                      <div>
                        <p className="text-sm font-medium">
                          成功/失败堆叠图
                          {timeRange !== "all" && `（${TIME_RANGE_OPTIONS.find((opt) => opt.value === timeRange)?.label}）`}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          直观查看失败比例
                        </p>
                      </div>
                      {successErrorTrend.length ? (
                        <div className="h-56">
                          <ECharts option={successErrorStackedOption} className="h-full w-full" />
                        </div>
                      ) : (
                        <div className="flex h-40 items-center justify-center rounded border">
                          <span className="text-xs text-muted-foreground">暂无数据</span>
                        </div>
                      )}
                    </div>

                    {/* 失败原因 TopN */}
                    <div className="space-y-2">
                      <div>
                        <p className="text-sm font-medium">失败原因 TopN</p>
                        <p className="text-xs text-muted-foreground">
                          最常见的错误类型
                        </p>
                      </div>
                      {errorReasons.length ? (
                        <div className="h-64">
                          <ECharts option={errorReasonsOption} className="h-full w-full" />
                        </div>
                      ) : (
                        <div className="flex h-40 items-center justify-center rounded border">
                          <span className="text-xs text-muted-foreground">暂无错误数据</span>
                        </div>
                      )}
                    </div>

                    {/* 来源分布 */}
                    <div className="space-y-2">
                      <div>
                        <p className="text-sm font-medium">操作来源分布</p>
                        <p className="text-xs text-muted-foreground">
                          统计操作来源占比
                        </p>
                      </div>
                      {sourceDistribution.length ? (
                        <div className="h-64">
                          <ECharts option={sourceDistributionOption} className="h-full w-full" />
                        </div>
                      ) : (
                        <div className="flex h-40 items-center justify-center rounded border">
                          <span className="text-xs text-muted-foreground">暂无数据</span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 pr-4">
                    {logsData.logs.slice(0,LIST_RENDER_LIMIT).map((log, index) => {
                      const isError = log.status !== "success"
                      return (
                        <div
                          key={log.id}
                          id={`log-${index}`}
                          className={`rounded-lg border p-3 space-y-2 ${
                            isError
                              ? "border-destructive/50 bg-destructive/5 dark:bg-destructive/10"
                              : ""
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge
                                variant={log.status === "success" ? "default" : "destructive"}
                              >
                                {log.action === "start" ? "启动" : "停止"}
                              </Badge>
                              <Badge variant="outline">
                                {log.status === "success" ? "成功" : "失败"}
                              </Badge>
                              {log.source && (
                                <Badge
                                  variant="outline"
                                  className="flex items-center gap-1"
                                >
                                  {log.source === "webhook" ? (
                                    <>
                                      <Webhook className="h-3 w-3" />
                                      Webhook
                                    </>
                                  ) : (
                                    "控制面板"
                                  )}
                                </Badge>
                              )}
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(log.timestamp), "MM-dd HH:mm:ss", {
                                locale: zhCN,
                              })}
                            </span>
                          </div>
                          <div className="flex items-start gap-2">
                            {isError && (
                              <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                            )}
                            <p className={`text-sm ${isError ? "text-destructive font-medium" : ""}`}>
                              {log.message}
                            </p>
                          </div>
                          {log.error && (
                            <div className="rounded-md bg-destructive/10 border border-destructive/20 p-2">
                              <p className="text-xs text-destructive font-medium flex items-center gap-1">
                                <AlertTriangle className="h-3 w-3" />
                                错误详情
                              </p>
                              <p className="text-xs text-destructive mt-1 font-mono break-all">
                                {log.error}
                              </p>
                            </div>
                          )}
                          {log.requestId && (
                            <p className="text-xs text-muted-foreground font-mono">
                              Request ID: {log.requestId}
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )
              ) : (
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <FileText className="size-6" />
                    </EmptyMedia>
                    <EmptyTitle>
                      {searchQuery || filter !== "all" ? "未找到匹配的日志" : "暂无日志"}
                    </EmptyTitle>
                    <EmptyDescription>
                      {searchQuery || filter !== "all"
                        ? "尝试调整搜索条件或过滤选项"
                        : "还没有操作记录，执行启动或停止操作后会显示在这里"}
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              )}
            </div>
          </ScrollArea>

          {/* 固定在底部的刷新按钮 */}
          <StickyFooter>
            <Button
              onClick={handleRefresh}
              variant="outline"
              className="w-full"
              disabled={isRefetching}
            >
              {isRefetching ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="mr-2 h-4 w-4" />
              )}
              刷新日志
            </Button>
          </StickyFooter>
        </div>
      </SheetContent>
    </Sheet>
  )
}

