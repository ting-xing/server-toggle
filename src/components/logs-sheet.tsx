"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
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
import { FileText, AlertTriangle, Webhook, RefreshCw, Loader2, Search, Filter } from "lucide-react"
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

interface LogsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const DEFAULT_LIMIT = 100 // 默认只加载最近 100 条

export function LogsSheet({ open, onOpenChange }: LogsSheetProps) {
  const [filter, setFilter] = useState<FilterType>("all")
  const [searchQuery, setSearchQuery] = useState("")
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
        <div className="shrink-0 px-4 py-3 border-b space-y-2">
          <div className="flex gap-2">
            <div className="flex-1 relative">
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
          </div>
          <div className="text-xs text-muted-foreground space-y-1">
            {errorCount > 0 && (
              <div>
                共 {totalCount} 条日志，其中 {errorCount} 条错误
                {filter !== "all" || searchQuery.trim() ? `（当前显示前 ${logsData?.logs?.length || 0} 条）` : ""}
              </div>
            )}
            {totalCount > DEFAULT_LIMIT && (
              <div className="text-muted-foreground/80">
                仅显示最近 {DEFAULT_LIMIT} 条记录，使用搜索或过滤可查看更多
              </div>
            )}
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
                <div className="space-y-4 pr-4">
                  {logsData.logs.map((log, index) => {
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

