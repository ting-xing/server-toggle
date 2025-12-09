import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { getCloudProvider } from "@/providers";
import { addLog } from "@/lib/logs";

export async function POST(request: NextRequest) {
  // 检查认证
  const authError = await requireAuth(request);
  if (authError) {
    return authError;
  }

  try {
    const provider = getCloudProvider();
    const body = await request.json().catch(() => ({}));
    const instanceId = body.instanceId;

    const requestId = await provider.startInstance(instanceId);

    // 记录日志
    await addLog({
      action: "start",
      status: "success",
      source: "panel", // 控制面板操作
      requestId,
      message: `服务器启动请求已发送: ${requestId}`,
    });

    return NextResponse.json({
      success: true,
      message: "服务器正在启动",
      requestId,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "启动失败";

    // 记录错误日志
    await addLog({
      action: "start",
      status: "error",
      source: "panel", // 控制面板操作
      message: "服务器启动失败",
      error: errorMessage,
    });

    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
      },
      { status: 500 }
    );
  }
}

