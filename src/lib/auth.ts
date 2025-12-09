import { cookies } from "next/headers";

const SESSION_COOKIE_NAME = "server-toggle-session";
const SESSION_SECRET = process.env.SESSION_SECRET || "default-secret-change-in-production";

/**
 * 验证用户名和密码
 */
export function verifyCredentials(username: string, password: string): boolean {
  const adminUsername = process.env.ADMIN_USERNAME || "admin";
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminPassword) {
    console.warn("ADMIN_PASSWORD 未设置，使用默认密码 'admin'");
    return username === adminUsername && password === "admin";
  }

  return username === adminUsername && password === adminPassword;
}

/**
 * 创建会话（简单实现，使用固定 token）
 */
export function createSession(): string {
  // 简单实现：使用时间戳 + 随机数
  // 生产环境应该使用更安全的 JWT 或 Session ID
  const sessionId = `${Date.now()}-${Math.random().toString(36).substring(7)}`;
  return Buffer.from(sessionId).toString("base64");
}

/**
 * 验证会话
 */
export function verifySession(sessionId: string): boolean {
  // 简单实现：验证格式
  // 生产环境应该验证 JWT 签名或查询 Session 存储
  try {
    Buffer.from(sessionId, "base64").toString();
    return true;
  } catch {
    return false;
  }
}

/**
 * 从请求中获取会话 ID
 */
export async function getSessionFromRequest(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value || null;
}

/**
 * 检查用户是否已认证
 */
export async function isAuthenticated(): Promise<boolean> {
  const sessionId = await getSessionFromRequest();
  if (!sessionId) {
    return false;
  }
  return verifySession(sessionId);
}

/**
 * 设置会话 Cookie
 */
export function setSessionCookie(sessionId: string) {
  return {
    name: SESSION_COOKIE_NAME,
    value: sessionId,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge: 60 * 60 * 24 * 7, // 7 天
    path: "/",
  };
}

/**
 * 清除会话 Cookie
 */
export function clearSessionCookie() {
  return {
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge: 0,
    path: "/",
  };
}

