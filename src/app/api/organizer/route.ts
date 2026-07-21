import { jsonError, jsonOk } from "@/lib/api";
import { getCurrentEventSession, getCurrentUser } from "@/lib/auth";
import {
  approveNomination,
  createCategory,
  createNominee,
  listCategories,
  updateEvent,
} from "@/lib/data";

async function requireEventAccess(eventId?: string) {
  const eventSession = await getCurrentEventSession();
  const user = await getCurrentUser();

  if (user?.role === "admin") {
    return { admin: true as const, eventId: eventId ?? null };
  }
  if (!eventSession) return null;
  if (eventId && eventSession.id !== eventId) return null;
  return { admin: false as const, eventId: eventSession.id };
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    action: string;
    [key: string]: unknown;
  };

  const access = await requireEventAccess(
    body.eventId ? String(body.eventId) : undefined,
  );
  if (!access) return jsonError("Unauthorized", 401);

  try {
    switch (body.action) {
      case "update_event": {
        const eventId = access.eventId ?? String(body.eventId);
        if (!eventId) return jsonError("eventId required");
        const event = await updateEvent(eventId, {
          title: body.title ? String(body.title) : undefined,
          description:
            body.description !== undefined
              ? String(body.description)
              : undefined,
          status: body.status as
            | "draft"
            | "scheduled"
            | "live"
            | "ended"
            | "suspended"
            | undefined,
          show_live_results:
            typeof body.showLiveResults === "boolean"
              ? body.showLiveResults
              : undefined,
          nominations_open:
            typeof body.nominationsOpen === "boolean"
              ? body.nominationsOpen
              : undefined,
          voting_open:
            typeof body.votingOpen === "boolean" ? body.votingOpen : undefined,
          starts_at: body.startsAt ? String(body.startsAt) : undefined,
          ends_at: body.endsAt ? String(body.endsAt) : undefined,
        });
        return jsonOk(event);
      }
      case "create_category": {
        const eventId = access.eventId ?? String(body.eventId);
        if (!eventId) return jsonError("eventId required");
        const category = await createCategory(eventId, {
          name: String(body.name ?? ""),
          code: String(body.code ?? ""),
          pricePerVote: Number(body.pricePerVote ?? 1),
        });
        return jsonOk(category);
      }
      case "create_nominee": {
        const categoryId = String(body.categoryId);
        const eventId = access.eventId;
        if (!access.admin) {
          if (!eventId) return jsonError("Forbidden", 403);
          const categories = await listCategories(eventId);
          if (!categories.some((c) => c.id === categoryId)) {
            return jsonError("Forbidden", 403);
          }
        }
        const nominee = await createNominee(categoryId, {
          name: String(body.name ?? ""),
          code: String(body.code ?? ""),
          bio: body.bio ? String(body.bio) : undefined,
        });
        return jsonOk(nominee);
      }
      case "approve_nomination": {
        const eventId = access.eventId ?? String(body.eventId);
        if (!eventId) return jsonError("eventId required");
        const approved = await approveNomination(
          String(body.nominationId),
          eventId,
        );
        return jsonOk(approved);
      }
      default:
        return jsonError("Unknown action — event creation is admin-only");
    }
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Action failed");
  }
}
