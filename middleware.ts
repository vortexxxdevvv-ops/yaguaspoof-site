import { NextResponse, type NextRequest } from "next/server";

const allowed = new Set([
  "https://yagua.store",
  "https://www.yagua.store",
  "https://app.yaguaspoof.local",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

export function middleware(request: NextRequest) {
  const origin = request.headers.get("origin");
  const permit = origin && allowed.has(origin);

  if (request.method === "OPTIONS") {
    const response = new NextResponse(null, { status: 204 });
    if (permit) response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Vary", "Origin");
    response.headers.set("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-HWID");
    response.headers.set("Access-Control-Max-Age", "86400");
    return response;
  }

  const response = NextResponse.next();
  if (permit) response.headers.set("Access-Control-Allow-Origin", origin);
  response.headers.set("Vary", "Origin");
  response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-HWID");
  return response;
}

export const config = {
  matcher: "/api/:path*",
};
