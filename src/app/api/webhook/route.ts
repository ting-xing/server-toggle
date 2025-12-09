import { NextRequest, NextResponse } from "next/server";
import { getCloudProvider } from "@/providers";
import { addLog } from "@/lib/logs";

/**
 * Webhook API 接口
 * 支持通过查询参数传递 action (start | stop)
 * 认证方式：Authorization Bearer Token 或 token 查询参数
 */
export async function POST(request: NextRequest) {
  try {
    // 获取认证 Token
    const authHeader = request.headers.get("authorization");
    const tokenFromHeader = authHeader?.startsWith("Bearer ")
      ? authHeader.substring(7)
      : null;
    
    const { searchParams } = new URL(request.url);
    const tokenFromQuery = searchParams.get("token");
    const action = searchParams.get("action") || "start";

    // 验证 Token
    const webhookToken = process.env.WEBHOOK_TOKEN;
    if (!webhookToken) {
      return NextResponse.json(
        {
          success: false,
          error: "Webhook token not configured",
        },
        { status: 500 }
      );
    }

    const providedToken = tokenFromHeader || tokenFromQuery;
    if (!providedToken || providedToken !== webhookToken) {
      // 记录未授权访问
      await addLog({
        action: action === "stop" ? "stop" : "start",
        status: "error",
        source: "webhook",
        message: "Webhook 认证失败",
        error: "Invalid or missing token",
      });

      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized",
        },
        { status: 401 }
      );
    }

    // 验证 action 参数
    if (action !== "start" && action !== "stop") {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid action. Must be 'start' or 'stop'",
        },
        { status: 400 }
      );
    }

    // 执行操作
    const provider = getCloudProvider();
    const body = await request.json().catch(() => ({}));
    const instanceId = body.instanceId;

    try {
      const requestId =
        action === "start"
          ? await provider.startInstance(instanceId)
          : await provider.stopInstance(instanceId);

      // 记录成功日志
      await addLog({
        action: action === "start" ? "start" : "stop",
        status: "success",
        source: "webhook",
        requestId,
        message: `服务器${action === "start" ? "启动" : "停止"}请求已发送: ${requestId}`,
      });

      return NextResponse.json({
        success: true,
        message: `服务器正在${action === "start" ? "启动" : "停止"}`,
        requestId,
        action,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : `${action === "start" ? "启动" : "停止"}失败`;

      // 记录错误日志
      await addLog({
        action: action === "start" ? "start" : "stop",
        status: "error",
        source: "webhook",
        message: `服务器${action === "start" ? "启动" : "停止"}失败`,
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
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Webhook 请求处理失败",
      },
      { status: 500 }
    );
  }
}

/**
 * GET 方法也支持（通过查询参数）
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");
    const action = searchParams.get("action") || "start";

    // 验证 Token
    const webhookToken = process.env.WEBHOOK_TOKEN;
    if (!webhookToken) {
      return NextResponse.json(
        {
          success: false,
          error: "Webhook token not configured",
        },
        { status: 500 }
      );
    }

    if (!token || token !== webhookToken) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized",
        },
        { status: 401 }
      );
    }

    // 验证 action 参数
    if (action !== "start" && action !== "stop") {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid action. Must be 'start' or 'stop'",
        },
        { status: 400 }
      );
    }

    // 执行操作
    const provider = getCloudProvider();
    const instanceId = searchParams.get("instanceId") || undefined;

    try {
      const requestId =
        action === "start"
          ? await provider.startInstance(instanceId)
          : await provider.stopInstance(instanceId);

      // 记录成功日志
      await addLog({
        action: action === "start" ? "start" : "stop",
        status: "success",
        source: "webhook",
        requestId,
        message: `服务器${action === "start" ? "启动" : "停止"}请求已发送: ${requestId}`,
      });

      return NextResponse.json({
        success: true,
        message: `服务器正在${action === "start" ? "启动" : "停止"}`,
        requestId,
        action,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : `${action === "start" ? "启动" : "停止"}失败`;

      // 记录错误日志
      await addLog({
        action: action === "start" ? "start" : "stop",
        status: "error",
        source: "webhook",
        message: `服务器${action === "start" ? "启动" : "停止"}失败`,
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
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Webhook 请求处理失败",
      },
      { status: 500 }
    );
  }
}

