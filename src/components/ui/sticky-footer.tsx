"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

interface StickyFooterProps extends React.ComponentProps<"div"> {
  /**
   * 是否显示顶部边框
   * @default true
   */
  showBorder?: boolean
}

/**
 * StickyFooter 组件
 * 用于在滚动容器底部固定显示内容（如按钮）
 * 
 * @example
 * ```tsx
 * <StickyFooter>
 *   <Button>操作按钮</Button>
 * </StickyFooter>
 * ```
 */
function StickyFooter({
  className,
  showBorder = true,
  ...props
}: StickyFooterProps) {
  return (
    <div
      data-slot="sticky-footer"
      className={cn(
        "sticky bottom-0 z-20 bg-background p-4",
        showBorder && "border-t",
        className
      )}
      {...props}
    />
  )
}

export { StickyFooter }

