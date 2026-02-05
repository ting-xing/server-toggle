"use client"

import {useQuery} from "@tanstack/react-query"
import {useMemo} from "react"
import {ECharts} from "@/components/ui/echarts"
import type {EChartsOption} from "echarts"
import {apiRequest} from "@/lib/api-client"

type LogEntryForTrend = {
    id: string
    timestamp: string
    action: "start" | "stop"
    status: "success" | "error"
}

type TrendDataPoint = {
    timeLabel: string
    total: number
    success: number
    error: number
    start: number
    stop: number
}

function buildTrendChartData(logs: LogEntryForTrend[]): TrendDataPoint[] {
    const map = new Map<string, TrendDataPoint>()

    logs.forEach((log) => {
        const ts = new Date(log.timestamp).getTime()
        if (Number.isNaN(ts)) return

        const d = new Date(ts)
        const hour = d.getHours().toString().padStart(2, "0")
        const month = (d.getMonth() + 1).toString().padStart(2, "0")
        const day = d.getDate().toString().padStart(2, "0")
        const year = d.getFullYear().toString().padStart(2, "0")
        const label = `${year}-${month}-${day}:${hour}:00`

        if (!map.has(label)) {
            map.set(label, {
                timeLabel: label,
                total: 0,
                success: 0,
                error: 0,
                start: 0,
                stop: 0,
            })
        }
        const bucket = map.get(label)!
        bucket.total += 1
        if (log.status === "success") {
            bucket.success += 1
        } else {
            bucket.error += 1
        }
        if (log.action === "start") bucket.start += 1
        if (log.action === "stop") bucket.stop += 1
    })

    return Array.from(map.values()).sort((a, b) =>
        a.timeLabel.localeCompare(b.timeLabel),
    )
}

function buildTrendOption(data: TrendDataPoint[]): EChartsOption {
    if (!data.length) return {}

    return {
        tooltip: {
            trigger: "axis",
            axisPointer: {
                type: "cross",
            },
        },
        legend: {
            data: ["总调用", "成功", "失败"],
            top: 0,
            textStyle: {
                fontSize: 10,
            },
        },
        grid: {
            left: 32,
            right: 8,
            top: 32,
            bottom: 24,
        },
        dataZoom: [
            {
                type: "inside", // 内置型数据区域缩放组件
                xAxisIndex: 0, // 控制第一个 x 轴
                start: 0, // 初始缩放范围的开始百分比
                end: 100, // 初始缩放范围的结束百分比
                minValueSpan: 10, // 最小显示数据数量，防止缩放过小
                zoomOnMouseWheel: true, // 允许鼠标滚轮缩放
                moveOnMouseMove: true, // 鼠标拖动可以平移
                preventDefaultMouseMove: true, // 防止默认行为
            }
        ],
        xAxis: {
            type: "category",
            data: data.map((d) => d.timeLabel),
            axisLabel: {
                fontSize: 10,
            },
        },
        yAxis: {
            type: "value",
            minInterval: 1,
            axisLabel: {
                fontSize: 10,
            },
        },
        series: [
            {
                name: "总调用",
                type: "line",
                smooth: true,
                areaStyle: {
                    opacity: 0.1,
                },
                symbol: "none",
                data: data.map((d) => d.total),
                itemStyle: {
                    color: "#3b82f6",
                },
            },
            {
                name: "成功",
                type: "line",
                smooth: true,
                symbol: "none",
                data: data.map((d) => d.success),
                itemStyle: {
                    color: "#10b981",
                },
            },
            {
                name: "失败",
                type: "line",
                smooth: true,
                symbol: "none",
                data: data.map((d) => d.error),
                itemStyle: {
                    color: "#ef4444",
                },
            },
        ],
    }
}

export function RecentTrendChart() {
    const {data: logsTrendData} = useQuery<{
        logs: LogEntryForTrend[]
    }>({
        queryKey: ["logs", "trend", 500],
        queryFn: async () => {
            const result = await apiRequest<{
                logs: LogEntryForTrend[]
                stats: { total: number; errorCount: number }
            }>("/api/logs?limit=" + 500)
            if (!result.success) {
                throw new Error(result.error || "获取日志失败")
            }
            return {logs: result.data!.logs}
        },
        staleTime: 30_000,
    })

    const trendData = useMemo(
        () => (logsTrendData ? buildTrendChartData(logsTrendData.logs) : []),
        [logsTrendData],
    )

    const trendOption: EChartsOption = useMemo(
        () => buildTrendOption(trendData),
        [trendData],
    )

    const totalCount = trendData.reduce((n, d) => n + d.total, 0)
    const successCount = trendData.reduce((n, d) => n + d.success, 0)
    const errorCount = trendData.reduce((n, d) => n + d.error, 0)

    return (
        <div className="pointer-events-none fixed right-4 bottom-4 z-40 flex justify-end">
            <div
                className="pointer-events-auto w-96 max-w-full rounded-lg border bg-background/80 backdrop-blur shadow-sm">
                <div className="flex items-center justify-between px-3 py-2 border-b">
          <span className="text-xs font-medium text-muted-foreground">
            调用趋势
          </span>
                    <span className="text-[10px] text-muted-foreground/80">
            {totalCount > 0 ? (
                <span>
                总计: {totalCount} | 成功: {successCount} | 失败: {errorCount}
              </span>
            ) : (
                "暂无数据"
            )}
          </span>
                </div>
                <div className="h-40 px-2 pb-2 pt-1">
                    {trendData.length ? (
                        <ECharts option={trendOption} className="h-full w-full"/>
                    ) : (
                        <div className="flex h-full items-center justify-center">
                            <span className="text-xs text-muted-foreground">最近 24 小时暂无调用记录</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

