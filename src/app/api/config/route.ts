import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";

export async function GET(request: NextRequest) {
  // 检查认证
  const authError = await requireAuth(request);
  if (authError) {
    return authError;
  }

  try {
    const provider = process.env.CLOUD_PROVIDER || "aliyun";
    const region =
      process.env.ALIYUN_REGION ||
      process.env.TENCENTCLOUD_REGION ||
      "unknown";
    const instanceId =
      process.env.ALIYUN_INSTANCE_ID ||
      process.env.TENCENTCLOUD_INSTANCE_ID ||
      "unknown";

    // 获取 Webhook URL（从请求头获取）
    const protocol = request.headers.get("x-forwarded-proto") || "http";
    const host = request.headers.get("host") || "localhost:3000";
    const webhookUrl = `${protocol}://${host}/api/webhook`;

    // Webhook Token（完整显示，因为前端需要用于构建 URL）
    const webhookToken = process.env.WEBHOOK_TOKEN || "";

    return NextResponse.json({
      success: true,
      provider,
      region,
      instanceId,
      webhookUrl,
      webhookToken,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "获取配置失败",
      },
      { status: 500 }
    );
  }
}

