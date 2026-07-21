import { cookies } from "next/headers";
import {
  clearEventSession,
  getEventSession,
  getOrganizerForUser,
  getSessionProfile,
  loginDemo,
  loginWithEventCredentials,
} from "@/lib/data";
import type { ContestEvent, Organizer, Profile } from "@/types/database";
import { getEnv } from "@/lib/env";

export const SESSION_COOKIE = "arkjoy_session";
export const EVENT_SESSION_COOKIE = "arkjoy_event_session";

export async function getCurrentUser(): Promise<Profile | null> {
  const env = getEnv();
  if (!env.USE_MOCK_DATA) {
    try {
      const { createClient } = await import("@/lib/supabase/server");
      const supabase = await createClient();
      const { data } = await supabase.auth.getUser();
      if (!data.user) return null;
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", data.user.id)
        .single();
      return (profile as Profile | null) ?? null;
    } catch {
      return null;
    }
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  return getSessionProfile(token);
}

export async function getCurrentEventSession(): Promise<ContestEvent | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(EVENT_SESSION_COOKIE)?.value;
  return getEventSession(token);
}

export async function requireUser(roles?: Array<Profile["role"]>) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");
  if (roles && !roles.includes(user.role)) throw new Error("Forbidden");
  return user;
}

export async function getCurrentOrganizer(): Promise<{
  user: Profile;
  organizer: Organizer;
} | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const organizer = await getOrganizerForUser(user.id);
  if (!organizer) return null;
  return { user, organizer };
}

export async function loginWithPassword(email: string, password: string) {
  const env = getEnv();

  if (!env.USE_MOCK_DATA) {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data.user) return null;
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();
    const adminProfile = profile as Profile | null;
    if (!adminProfile || adminProfile.role !== "admin") {
      await supabase.auth.signOut();
      return null;
    }
    return adminProfile;
  }

  const result = loginDemo(email, password);
  if (!result || result.profile.role !== "admin") return null;
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, result.token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
  });
  return result.profile;
}

export async function loginOrganizerWithEventId(
  eventCode: string,
  pin: string,
) {
  const result = await loginWithEventCredentials(eventCode, pin);
  if (!result) return null;
  return result;
}

export async function logoutSession() {
  const env = getEnv();
  const cookieStore = await cookies();
  const eventToken = cookieStore.get(EVENT_SESSION_COOKIE)?.value;
  await clearEventSession(eventToken);
  cookieStore.delete(SESSION_COOKIE);
  cookieStore.delete(EVENT_SESSION_COOKIE);

  if (!env.USE_MOCK_DATA) {
    try {
      const { createClient } = await import("@/lib/supabase/server");
      const supabase = await createClient();
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
  }
}
