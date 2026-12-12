import type { NextRequest } from "next/server";

export function adminOk(req: NextRequest) {
  const key = process.env.ADMIN_KEY ?? "";
  const supplied = req.headers.get("x-admin-key") ?? req.nextUrl.searchParams.get("key") ?? "";
  return key.length > 0 && supplied === key;
}
