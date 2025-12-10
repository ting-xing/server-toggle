"use client"

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { CopyableText } from "@/components/ui/copyable-text"
import { apiRequest } from "@/lib/api-client"
import { useQuery } from "@tanstack/react-query"
import { useIsMobile } from "@/lib/use-is-mobile"
import { cn } from "@/lib/utils"
import { AlertCircle } from "lucide-react"

interface ConfigData {
  provider: string
  region: string
  instanceId: string
}

interface ConfigSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ConfigSheet({ open, onOpenChange }: ConfigSheetProps) {
  const isMobile = useIsMobile()
  const { data: configData, isLoading } = useQuery<ConfigData>({
    queryKey: ["config"],
    queryFn: async () => {
      const result = await apiRequest<ConfigData>("/api/config")
      if (!result.success) {
        throw new Error(result.error || "获取配置失败")
      }
      return result.data!
    },
    enabled: open,
  })


  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent 
        side={isMobile ? "bottom" : "right"}
        className={cn(isMobile && "h-[90dvh]")}
      >
        <SheetHeader className="border-b">
          <SheetTitle>配置信息</SheetTitle>
          <SheetDescription>查看当前云服务商配置</SheetDescription>
        </SheetHeader>

        <div className="mt-6 p-4">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">加载中...</p>
          ) : configData ? (
            <Card>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-start">
                  <span className="text-sm font-medium text-muted-foreground">
                    云服务商
                  </span>
                  <span className="text-sm text-right">{configData.provider}</span>
                </div>

                <Separator />

                <div className="flex justify-between items-start">
                  <span className="text-sm font-medium text-muted-foreground">
                    区域
                  </span>
                  <div className="text-right">
                    <CopyableText
                      text={configData.region}
                      label="区域"
                      className="text-sm"
                      showUnderline={true}
                    />
                  </div>
                </div>

                <Separator />

                <div className="flex justify-between items-start gap-4">
                  <span className="text-sm font-medium text-muted-foreground shrink-0">
                    实例 ID
                  </span>
                  <div className="text-right">
                    <CopyableText
                      text={configData.instanceId}
                      label="实例 ID"
                      className="text-sm"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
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

