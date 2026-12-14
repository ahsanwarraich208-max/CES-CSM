import { NextResponse, type NextRequest } from "next/server";
import { getIronSession } from "iron-session";

export async function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const password = process.env.SESSION_SECRET;
  if (!password || password.length < 32) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const session = await getIronSession<{ isAdmin?: boolean }>(request, response, {
    password,
    cookieName: "ces_admin_session",
  });
  if (!session.isAdmin) return NextResponse.redirect(new URL("/login", request.url));
  return response;
}

export const config = { matcher: ["/admin/:path*"] };
