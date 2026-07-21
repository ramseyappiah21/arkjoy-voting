import { beforeEach, describe, expect, it } from "vitest";
import {
  approveNomination,
  deleteEvent,
  getEventById,
  getStore,
  resetStore,
  submitNomination,
  updateCategoryPrice,
  updateEvent,
} from "@/lib/mock/store";

describe("nomination photos and approval", () => {
  beforeEach(() => resetStore());

  it("preserves the photo when approving a nominee", () => {
    const store = getStore();
    const event = store.events[0];
    const category = store.categories[0];
    const photo = "data:image/png;base64,aGVsbG8=";
    const nomination = submitNomination({
      eventId: event.id,
      categoryId: category.id,
      fullName: "Photo Nominee",
      email: "photo@example.com",
      phone: "+233546774063",
      bio: "Strong campus performer with consistent results.",
      photoUrl: photo,
    });

    const approved = approveNomination(nomination.id, event.id);

    expect(approved.nomination.status).toBe("approved");
    expect(approved.nominee.photo_url).toBe(photo);
    expect(approved.nominee.category_id).toBe(category.id);
  });

  it("requires a category before approval", () => {
    const event = getStore().events[0];
    const nomination = submitNomination({
      eventId: event.id,
      fullName: "General Nominee",
      email: "general@example.com",
      phone: "+233546774063",
      bio: "Deserves nomination for community impact.",
    });

    expect(() => approveNomination(nomination.id, event.id)).toThrow(
      "Assign a category",
    );
  });
});

describe("admin vote pricing", () => {
  beforeEach(() => resetStore());

  it("updates a category price", () => {
    const category = getStore().categories[0];
    const updated = updateCategoryPrice(category.id, 2.5);
    expect(updated.price_per_vote).toBe(2.5);
  });

  it("rejects non-positive prices", () => {
    const category = getStore().categories[0];
    expect(() => updateCategoryPrice(category.id, 0)).toThrow();
  });
});

describe("admin event deletion", () => {
  beforeEach(() => resetStore());

  it("requires the organizer to close voting first", () => {
    const event = getStore().events[0];
    expect(() => deleteEvent(event.id)).toThrow("close voting");
  });

  it("hides the event after voting is closed", () => {
    const event = getStore().events[0];
    updateEvent(event.id, { voting_open: false });

    deleteEvent(event.id);

    expect(getEventById(event.id)).toBeNull();
    expect(event.deleted_at).not.toBeNull();
  });
});
