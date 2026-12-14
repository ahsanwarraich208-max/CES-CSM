import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/database-mode";
import { getAdminSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Admin sign-in requires a configured MongoDB database and is unavailable in local preview mode." }, { status: 503 });
  }
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    return NextResponse.json({ error: "Set SESSION_SECRET to a random value of at least 32 characters." }, { status: 503 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The login request was not valid JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || !("username" in body) || !("password" in body) || typeof body.username !== "string" || typeof body.password !== "string") {
    return NextResponse.json({ error: "Enter your username and password." }, { status: 400 });
  }
  const username = body.username.trim();
  let role = "";
  let valid = false;
  const user = await prisma.user.findUnique({ where: { username } });
  if (user) {
    role = user.role;
    valid = await compare(body.password, user.passwordHash);
  }
  if (!role || !valid) return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });

  const session = await getAdminSession();
  session.isAdmin = true;
  session.username = username;
  session.role = role;
  await session.save();
  return NextResponse.json({ ok: true });
}
