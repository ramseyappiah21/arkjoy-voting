import { jsonError, jsonOk } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import {
  createOrganizerEvent,
  deleteEvent,
  ensureOrganizer,
  getOrganizerById,
  issueEventCredentials,
  listOrganizers,
  setDefaultCommission,
  updateCategoryPrice,
  updateEvent,
  updateOrganizer,
} from "@/lib/data";
import { createSubaccount } from "@/lib/paystack";
import { getEnv } from "@/lib/env";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return jsonError("Forbidden", 403);
  }

  const body = (await request.json()) as {
    action: string;
    eventId?: string;
    commissionPercent?: number;
    status?: "live" | "suspended" | "ended" | "draft" | "scheduled";
    title?: string;
    description?: string;
    businessName?: string;
    organizerEmail?: string;
    phone?: string;
    settlementBank?: string;
    settlementAccountNumber?: string;
    subaccountCode?: string;
    organizerId?: string;
    startsAt?: string;
    endsAt?: string;
    categoryId?: string;
    pricePerVote?: number;
    confirmedOrganizerContact?: boolean;
    percentageCharge?: number;
  };

  try {
    switch (body.action) {
      case "set_commission": {
        if (typeof body.commissionPercent !== "number") {
          return jsonError("commissionPercent required");
        }
        const defaultCommission = await setDefaultCommission(
          body.commissionPercent,
        );
        if (body.eventId) {
          await updateEvent(body.eventId, {
            platform_commission_percent: body.commissionPercent,
          });
        }
        return jsonOk({ defaultCommission });
      }
      case "set_event_status": {
        if (!body.eventId || !body.status) {
          return jsonError("eventId and status required");
        }
        const event = await updateEvent(body.eventId, { status: body.status });
        return jsonOk(event);
      }
      case "delete_event": {
        if (!body.eventId) return jsonError("eventId required");
        if (body.confirmedOrganizerContact !== true) {
          return jsonError(
            "Confirm that you contacted the organizer before deleting",
          );
        }
        return jsonOk(await deleteEvent(body.eventId));
      }
      case "create_organizer": {
        if (!body.businessName?.trim()) {
          return jsonError("businessName required");
        }
        const organizer = await ensureOrganizer({
          businessName: body.businessName,
          email: body.organizerEmail,
          phone: body.phone,
          settlementBank: body.settlementBank,
          settlementAccountNumber: body.settlementAccountNumber,
          subaccountCode: body.subaccountCode,
        });
        return jsonOk(organizer);
      }
      case "create_event": {
        if (!body.title?.trim()) return jsonError("title required");
        let organizerId = body.organizerId;
        if (!organizerId) {
          if (!body.businessName?.trim()) {
            return jsonError("organizerId or businessName required");
          }
          organizerId = (
            await ensureOrganizer({
              businessName: body.businessName,
              email: body.organizerEmail,
              phone: body.phone,
              settlementBank: body.settlementBank,
              settlementAccountNumber: body.settlementAccountNumber,
              subaccountCode: body.subaccountCode,
            })
          ).id;
        }
        const { event, pin } = await createOrganizerEvent(organizerId, {
          title: body.title,
          description: body.description,
          startsAt: body.startsAt ?? null,
          endsAt: body.endsAt ?? null,
          status: "draft",
        });
        return jsonOk({
          event,
          credentials: {
            public_event_code: event.public_event_code,
            pin,
          },
        });
      }
      case "issue_credentials": {
        if (!body.eventId) return jsonError("eventId required");
        const issued = await issueEventCredentials(body.eventId);
        return jsonOk({
          event: issued.event,
          credentials: {
            public_event_code: issued.public_event_code,
            pin: issued.pin,
          },
        });
      }
      case "set_category_price": {
        if (!body.categoryId) return jsonError("categoryId required");
        if (
          typeof body.pricePerVote !== "number" ||
          !Number.isFinite(body.pricePerVote) ||
          body.pricePerVote <= 0
        ) {
          return jsonError("A valid price greater than zero is required");
        }
        const category = await updateCategoryPrice(
          body.categoryId,
          body.pricePerVote,
        );
        return jsonOk(category);
      }
      case "create_subaccount": {
        if (!body.organizerId) return jsonError("organizerId required");
        const organizer = await getOrganizerById(body.organizerId);
        if (!organizer) return jsonError("Organizer not found", 404);
        if (!body.settlementBank?.trim() || !body.settlementAccountNumber?.trim()) {
          return jsonError("Settlement bank and account number are required");
        }

        const env = getEnv();
        let subaccountCode = body.subaccountCode?.trim() || null;

        if (!env.USE_MOCK_DATA && !subaccountCode) {
          const created = await createSubaccount({
            businessName: organizer.business_name,
            settlementBank: body.settlementBank.trim(),
            accountNumber: body.settlementAccountNumber.trim(),
            percentageCharge:
            typeof body.percentageCharge === "number"
            ? body.percentageCharge
            : 0,
  });

         subaccountCode = created.subaccount_code;
        } else if (!subaccountCode) {
          subaccountCode = `ACCT_mock_${organizer.id.slice(0, 8)}`;
        }

        const updated = await updateOrganizer(organizer.id, {
          settlement_bank: body.settlementBank.trim(),
          settlement_account_number: body.settlementAccountNumber.trim(),
          paystack_subaccount_code: subaccountCode,
          paystack_business_name: organizer.business_name,
          is_verified: Boolean(subaccountCode),
        });
        return jsonOk(updated);
      }
      case "list_organizers": {
        return jsonOk(await listOrganizers());
      }
      default:
        return jsonError("Unknown action");
    }
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Admin action failed",
    );
  }
}
