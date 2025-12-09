import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "./auth";

const SESSION_COOKIE_NAME = "server-toggle-session";

/**
 * API 路由认证中间件
 * 检查用户是否已登录
 */
export async function requireAuth(
  request: NextRequest
): Promise<NextResponse | null> {
  const sessionId = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionId || !verifySession(sessionId)) {
    return NextResponse.json(
      { success: false, error: "未授权，请先登录" },
      { status: 401 }
    );
  }

  return null; // 已认证，继续处理
}

