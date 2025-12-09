import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { getCloudProvider } from "@/providers";

export async function GET(request: NextRequest) {
  // 检查认证
  const authError = await requireAuth(request);
  if (authError) {
    return authError;
  }

  try {
    const provider = getCloudProvider();
    
    // 统一调用 getInstanceDetails，无需特殊处理
    const details = await provider.getInstanceDetails();

    return NextResponse.json({
      success: true,
      ...details,
      provider: provider.getProviderName(),
      lastUpdated: new Date().toISOString(),
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "获取状态失败",
      },
      { status: 500 }
    );
  }
}

