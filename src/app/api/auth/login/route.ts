import { NextResponse } from "next/server";
import {
  EVENT_SESSION_COOKIE,
  SESSION_COOKIE,
  loginWithPassword,
  logoutSession,
} from "@/lib/auth";
import { jsonError, rateLimit } from "@/lib/api";
import { loginWithEventCredentials } from "@/lib/data";
import { getEnv } from "@/lib/env";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    email?: string;
    password?: string;
    eventCode?: string;
    pin?: string;
    action?: "login" | "logout" | "event_login";
  };

  if (body.action === "logout") {
    await logoutSession();
    const response = NextResponse.json({ ok: true, data: { loggedOut: true } });
    response.cookies.set(SESSION_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    response.cookies.set(EVENT_SESSION_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return response;
  }

  // Organizer: Event ID + PIN
  if (body.action === "event_login" || (body.eventCode && body.pin)) {
    const ip = request.headers.get("x-forwarded-for") ?? "local";
    const codeKey = (body.eventCode ?? "").trim().toUpperCase();
    if (!(await rateLimit(`event-login:${ip}`, 15, 60_000))) {
      return jsonError("Too many login attempts. Try again shortly.", 429);
    }
    if (!(await rateLimit(`event-login-code:${codeKey}`, 8, 60_000))) {
      return jsonError("Too many attempts for this Event ID.", 429);
    }
    if (!body.eventCode || !body.pin) {
      return jsonError("Event ID and PIN are required");
    }

    const result = await loginWithEventCredentials(body.eventCode, body.pin);
    if (!result) {
      return NextResponse.json(
        { ok: false, error: "Invalid Event ID or PIN" },
        { status: 401 },
      );
    }

    const response = NextResponse.json({
      ok: true,
      data: {
        event: {
          id: result.event.id,
          title: result.event.title,
          public_event_code: result.event.public_event_code,
        },
      },
    });
    response.cookies.set(EVENT_SESSION_COOKIE, result.token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 12,
    });
    return response;
  }

  // Admin: email + password
  if (!body.email || !body.password) {
    return jsonError("Email and password are required");
  }

  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (!(await rateLimit(`admin-login:${ip}`, 10, 60_000))) {
    return jsonError("Too many login attempts. Try again shortly.", 429);
  }

  const profile = await loginWithPassword(body.email, body.password);
  if (!profile || profile.role !== "admin") {
    return NextResponse.json(
      { ok: false, error: "Invalid admin credentials" },
      { status: 401 },
    );
  }

  const response = NextResponse.json({
    ok: true,
    data: { profile },
  });

  // Mock mode still uses arkjoy_session cookie; Supabase Auth stores its own cookies.
  if (getEnv().USE_MOCK_DATA) {
    // loginWithPassword already set the cookie in mock mode via cookies().
  }

  return response;
}
