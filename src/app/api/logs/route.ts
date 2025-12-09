import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { getLogs, getLogsStats } from "@/lib/logs";

export async function GET(request: NextRequest) {
  // 检查认证
  const authError = await requireAuth(request);
  if (authError) {
    return authError;
  }

  try {
    const { searchParams } = new URL(request.url);
    const limit = searchParams.get("limit");
    const filter = searchParams.get("filter");
    const search = searchParams.get("search");
    
    const limitNum = limit ? parseInt(limit, 10) : undefined;
    const filterType = (filter === "error" || filter === "success") ? filter : "all";

    const logs = await getLogs(limitNum, filterType, search || undefined);
    const stats = await getLogsStats();

    return NextResponse.json({
      success: true,
      logs,
      stats,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "获取日志失败",
      },
      { status: 500 }
    );
  }
}

