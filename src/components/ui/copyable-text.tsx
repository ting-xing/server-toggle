"use client"

import { useState } from "react"
import { Copy, Check } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface CopyableTextProps {
  /**
   * 要复制的文本内容
   */
  text: string
  /**
   * 标签名称，用于提示信息（如 "实例 ID"、"公网 IP"）
   */
  label?: string
  /**
   * 自定义样式类名
   */
  className?: string
  /**
   * 是否显示复制图标
   * @default true
   */
  showIcon?: boolean
  /**
   * 是否显示下划线
   * @default true
   */
  showUnderline?: boolean
}

/**
 * CopyableText 组件
 * 可复制的文本组件，点击即可复制到剪贴板
 * 移动端优化：图标始终可见，增加触摸反馈
 * 
 * @example
 * ```tsx
 * <CopyableText text="i-1234567890" label="实例 ID" />
 * ```
 */
export function CopyableText({
  text,
  label = "文本",
  className = "",
  showIcon = true,
  showUnderline = true,
}: CopyableTextProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      toast.success(`${label} 已复制到剪贴板`)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error("复制失败")
    }
  }

  return (
    <div 
      className="flex items-center gap-2 group"
      onClick={handleCopy}
      onTouchStart={(e) => {
        // 移动端触摸反馈
        e.currentTarget.classList.add("opacity-70")
      }}
      onTouchEnd={(e) => {
        e.currentTarget.classList.remove("opacity-70")
      }}
    >
      <p
        className={cn(
          "text-sm font-mono break-all cursor-pointer transition-all select-none",
          "active:opacity-70 touch-manipulation", // 移动端触摸优化
          showUnderline && "hover:underline underline-offset-2",
          className
        )}
        title={`点击复制 ${label}`}
      >
        {text}
      </p>
      {showIcon && (
        <>
          {copied ? (
            <Check className="h-3 w-3 text-green-500 shrink-0" />
          ) : (
            <Copy className={cn(
              "h-3 w-3 text-muted-foreground shrink-0 transition-opacity",
              // 移动端始终显示，桌面端 hover 显示
              "opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
            )} />
          )}
        </>
      )}
    </div>
  )
}

