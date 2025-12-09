import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";

const SESSION_COOKIE_NAME = "server-toggle-session";

export async function GET(request: NextRequest) {
  const sessionId = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const authenticated = sessionId ? verifySession(sessionId) : false;

  return NextResponse.json({
    success: true,
    authenticated,
  });
}

