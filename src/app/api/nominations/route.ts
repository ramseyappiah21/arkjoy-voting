import { randomUUID } from "crypto";
import { jsonError, jsonOk, rateLimit } from "@/lib/api";
import { submitNomination, uploadNomineePhoto } from "@/lib/data";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (!(await rateLimit(`nominate:${ip}`, 10, 60_000))) {
    return jsonError("Too many nominations. Try again shortly.", 429);
  }

  try {
    const body = (await request.json()) as {
      eventId?: string;
      categoryId?: string;
      fullName?: string;
      email?: string;
      phone?: string;
      bio?: string;
      photoDataUrl?: string;
    };

    if (!body.eventId || !body.fullName || !body.email) {
      return jsonError("Event, name, and email are required");
    }
    if (!body.phone?.trim()) {
      return jsonError("Phone number is required");
    }
    if (!body.bio?.trim() || body.bio.trim().length < 10) {
      return jsonError(
        "Please explain why they should be nominated (at least 10 characters)",
      );
    }

    let photoUrl: string | undefined;
    if (body.photoDataUrl) {
      const match = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(
        body.photoDataUrl,
      );
      if (!match) {
        return jsonError("Photo must be a JPEG, PNG, or WebP image");
      }
      if (body.photoDataUrl.length > 2_000_000) {
        return jsonError("Photo must be smaller than 1.5 MB");
      }

      const contentType = `image/${match[1]}`;
      const bytes = Buffer.from(match[2], "base64");
      const ext = match[1] === "jpeg" ? "jpg" : match[1];
      const path = `${body.eventId}/${randomUUID()}.${ext}`;
      photoUrl = await uploadNomineePhoto(path, bytes, contentType);
    }

    const nomination = await submitNomination({
      eventId: body.eventId,
      categoryId: body.categoryId,
      fullName: body.fullName,
      email: body.email,
      phone: body.phone,
      bio: body.bio,
      photoUrl,
    });
    return jsonOk(nomination);
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Nomination failed",
    );
  }
}
