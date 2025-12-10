"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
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
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyMedia } from "@/components/ui/empty"
import { apiRequest } from "@/lib/api-client"
import { Copy, Eye, EyeOff, Check, AlertCircle } from "lucide-react"
import { toast } from "sonner"

interface WebhookData {
  webhookUrl: string
  webhookToken: string
}

interface WebhookInfo {
  label: string
  action: "start" | "stop"
  url: string
  description: string
}

interface WebhookSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function WebhookSheet({ open, onOpenChange }: WebhookSheetProps) {
  const isMobile = useIsMobile()
  const [showToken, setShowToken] = useState(false)
  const [copied, setCopied] = useState(false)

  const { data: webhookData, isLoading } = useQuery<WebhookData>({
    queryKey: ["config"],
    queryFn: async () => {
      const result = await apiRequest<WebhookData>("/api/config")
      if (!result.success) {
        throw new Error(result.error || "获取配置失败")
      }
      return result.data!
    },
    enabled: open,
  })

  const handleCopy = async (text: string, type: "url" | "token") => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      toast.success(`${type === "url" ? "URL" : "Token"} 已复制到剪贴板`)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error("复制失败")
    }
  }

  // 生成两个 webhook URL（启动和停止）
  const webhooks: WebhookInfo[] = webhookData
    ? [
        {
          label: "启动服务器",
          action: "start",
          url: `${webhookData.webhookUrl}?action=start&token=${webhookData.webhookToken}`,
          description: "通过此 URL 启动服务器",
        },
        {
          label: "停止服务器",
          action: "stop",
          url: `${webhookData.webhookUrl}?action=stop&token=${webhookData.webhookToken}`,
          description: "通过此 URL 停止服务器",
        },
      ]
    : []

  const getCurlExample = (action: "start" | "stop") => {
    if (!webhookData) return ""
    // 生成多行格式的 cURL 命令，便于阅读
    const url = `${webhookData.webhookUrl}?action=${action}&token=${webhookData.webhookToken}`
    // 如果 URL 太长，可以换行显示
    if (url.length > 80) {
      return `curl "${url}"`
    }
    return `curl "${url}"`
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent 
        side={isMobile ? "bottom" : "right"}
        className={cn(isMobile && "h-[90dvh]")}
      >
        <SheetHeader className="border-b">
          <SheetTitle>Webhook 配置</SheetTitle>
          <SheetDescription>查看 Webhook URL 和 Token</SheetDescription>
        </SheetHeader>

        <div className="p-4">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">加载中...</p>
          ) : webhookData ? (
            <div className="space-y-6">
              {/* Webhook Token */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  Webhook Token
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type={showToken ? "text" : "password"}
                    readOnly
                    value={webhookData.webhookToken}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs font-mono"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setShowToken(!showToken)}
                  >
                    {showToken ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleCopy(webhookData.webhookToken, "token")}
                  >
                    {copied ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              {/* 两个 Webhook URL */}
              {webhooks.map((webhook) => (
                <div key={webhook.action} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-muted-foreground">
                      {webhook.label}
                    </label>
                    <span className="text-xs text-muted-foreground">
                      {webhook.description}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={webhook.url}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs font-mono"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleCopy(webhook.url, "url")}
                    >
                      {copied ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  {/* 使用示例 */}
                  <div className="relative">
                    <pre className="rounded-md border bg-muted p-3 text-xs font-mono whitespace-pre-wrap wrap-break-word overflow-x-auto">
                      {getCurlExample(webhook.action)}
                    </pre>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute top-2 right-2"
                      onClick={() => handleCopy(getCurlExample(webhook.action), "url")}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <AlertCircle className="size-6" />
                </EmptyMedia>
                <EmptyTitle>无法加载配置</EmptyTitle>
                <EmptyDescription>
                  请检查服务器配置或联系管理员
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

