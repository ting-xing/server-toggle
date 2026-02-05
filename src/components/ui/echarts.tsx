"use client"

import type { CSSProperties } from "react"
import React, { useEffect, useRef } from "react"
import * as echarts from "echarts/core"
import { LineChart, BarChart,PieChart } from "echarts/charts"
import {
  TooltipComponent,
  GridComponent,
  LegendComponent,
  TitleComponent,
  DataZoomComponent
} from "echarts/components"
import { CanvasRenderer } from "echarts/renderers"
import type { EChartsOption } from "echarts"

echarts.use([
  LineChart,
  BarChart,
  PieChart,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  TitleComponent,
  DataZoomComponent,
  CanvasRenderer,
])

export interface EChartsProps {
  option: EChartsOption
  className?: string
  style?: CSSProperties
}

export function ECharts({ option, className, style }: EChartsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const chartRef = useRef<echarts.EChartsType | null>(null)

  useEffect(() => {
    if (typeof window === "undefined") return
    if (!containerRef.current) return

    const instance = echarts.init(containerRef.current)
    chartRef.current = instance

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            instance.resize()
          })
        : null

    if (resizeObserver && containerRef.current) {
      resizeObserver.observe(containerRef.current)
    }

    return () => {
      resizeObserver?.disconnect()
      if (chartRef.current) {
        chartRef.current.dispose()
        chartRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (chartRef.current) {
      chartRef.current.setOption(option, { notMerge: true })
    }
  }, [option])

  return <div ref={containerRef} className={className} style={style} />
}

