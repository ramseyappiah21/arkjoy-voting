import { getEnv } from "@/lib/env";
import * as mock from "@/lib/mock/store";
import * as supabase from "@/lib/data/supabase-repo";

function useMock() {
  return getEnv().USE_MOCK_DATA;
}

function asAsync<T>(value: T): Promise<T> {
  return Promise.resolve(value);
}

export async function listPublicEvents(search?: string) {
  return useMock()
    ? asAsync(mock.listPublicEvents(search))
    : supabase.listPublicEvents(search);
}

export async function getEventBySlug(slug: string) {
  return useMock()
    ? asAsync(mock.getEventBySlug(slug))
    : supabase.getEventBySlug(slug);
}

export async function getEventById(id: string) {
  return useMock()
    ? asAsync(mock.getEventById(id))
    : supabase.getEventById(id);
}

export async function listCategories(eventId: string) {
  return useMock()
    ? asAsync(mock.listCategories(eventId))
    : supabase.listCategories(eventId);
}

export async function getCategory(eventId: string, categorySlug: string) {
  return useMock()
    ? asAsync(mock.getCategory(eventId, categorySlug))
    : supabase.getCategory(eventId, categorySlug);
}

export async function listNominees(categoryId: string, search?: string) {
  return useMock()
    ? asAsync(mock.listNominees(categoryId, search))
    : supabase.listNominees(categoryId, search);
}

export async function getNominee(id: string) {
  return useMock() ? asAsync(mock.getNominee(id)) : supabase.getNominee(id);
}

export async function getNomineeBySlug(categoryId: string, slug: string) {
  return useMock()
    ? asAsync(mock.getNomineeBySlug(categoryId, slug))
    : supabase.getNomineeBySlug(categoryId, slug);
}

export async function getNomineeByEventAndSlug(eventId: string, slug: string) {
  return useMock()
    ? asAsync(mock.getNomineeByEventAndSlug(eventId, slug))
    : supabase.getNomineeByEventAndSlug(eventId, slug);
}

export async function listBulkPackages(categoryId: string) {
  return useMock()
    ? asAsync(mock.listBulkPackages(categoryId))
    : supabase.listBulkPackages(categoryId);
}

export async function createCheckout(input: {
  nomineeId: string;
  voteQuantity: number;
  email?: string | null;
}) {
  return useMock()
    ? asAsync(mock.createCheckout(input))
    : supabase.createCheckout(input);
}

export async function updatePaymentCheckout(
  reference: string,
  patch: {
    paystack_access_code?: string | null;
    paystack_authorization_url?: string | null;
  },
) {
  return useMock()
    ? asAsync(mock.updatePaymentCheckout(reference, patch))
    : supabase.updatePaymentCheckout(reference, patch);
}

export async function getPaymentByReference(reference: string) {
  return useMock()
    ? asAsync(mock.getPaymentByReference(reference))
    : supabase.getPaymentByReference(reference);
}

export async function fulfillPayment(reference: string) {
  return useMock()
    ? asAsync(mock.fulfillPayment(reference))
    : supabase.fulfillPayment(reference);
}

export async function recordWebhook(input: {
  eventType: string;
  reference: string | null;
  payload: Record<string, unknown>;
  signatureValid: boolean;
}) {
  return useMock()
    ? asAsync(mock.recordWebhook(input))
    : supabase.recordWebhook(input);
}

export async function markWebhookProcessed(id: string, error?: string) {
  return useMock()
    ? asAsync(mock.markWebhookProcessed(id, error))
    : supabase.markWebhookProcessed(id, error);
}

export async function getOrganizerForUser(userId: string) {
  return useMock()
    ? asAsync(mock.getOrganizerForUser(userId))
    : supabase.getOrganizerForUser(userId);
}

export async function createOrganizerEvent(
  organizerId: string,
  input: Parameters<typeof mock.createOrganizerEvent>[1],
) {
  return useMock()
    ? asAsync(mock.createOrganizerEvent(organizerId, input))
    : supabase.createOrganizerEvent(organizerId, input);
}

export async function issueEventCredentials(eventId: string) {
  return useMock()
    ? mock.issueEventCredentials(eventId)
    : supabase.issueEventCredentials(eventId);
}

export async function loginWithEventCredentials(
  eventCode: string,
  pin: string,
) {
  return useMock()
    ? mock.loginWithEventCredentials(eventCode, pin)
    : supabase.loginWithEventCredentials(eventCode, pin);
}

export async function getEventSession(token: string | undefined | null) {
  return useMock()
    ? asAsync(mock.getEventSession(token))
    : supabase.getEventSession(token);
}

export async function clearEventSession(token: string | undefined | null) {
  return useMock()
    ? asAsync(mock.clearEventSession(token))
    : supabase.clearEventSession(token);
}

export async function listNominationsForEvent(eventId: string) {
  return useMock()
    ? asAsync(mock.listNominationsForEvent(eventId))
    : supabase.listNominationsForEvent(eventId);
}

export async function listSettlementsForEvent(eventId: string) {
  return useMock()
    ? asAsync(mock.listSettlementsForEvent(eventId))
    : supabase.listSettlementsForEvent(eventId);
}

export async function eventSalesTotals(eventId: string) {
  return useMock()
    ? asAsync(mock.eventSalesTotals(eventId))
    : supabase.eventSalesTotals(eventId);
}

export async function ensureOrganizer(
  input: Parameters<typeof mock.ensureOrganizer>[0],
) {
  return useMock()
    ? asAsync(mock.ensureOrganizer(input))
    : supabase.ensureOrganizer(input);
}

export async function listOrganizers() {
  return useMock()
    ? asAsync(mock.listOrganizers())
    : supabase.listOrganizers();
}

export async function updateEvent(
  eventId: string,
  patch: Parameters<typeof mock.updateEvent>[1],
) {
  return useMock()
    ? asAsync(mock.updateEvent(eventId, patch))
    : supabase.updateEvent(eventId, patch);
}

export async function deleteEvent(eventId: string) {
  return useMock()
    ? asAsync(mock.deleteEvent(eventId))
    : supabase.deleteEvent(eventId);
}

export async function createCategory(
  eventId: string,
  input: Parameters<typeof mock.createCategory>[1],
) {
  return useMock()
    ? asAsync(mock.createCategory(eventId, input))
    : supabase.createCategory(eventId, input);
}

export async function createNominee(
  categoryId: string,
  input: Parameters<typeof mock.createNominee>[1],
) {
  return useMock()
    ? asAsync(mock.createNominee(categoryId, input))
    : supabase.createNominee(categoryId, input);
}

export async function updateCategoryPrice(
  categoryId: string,
  pricePerVote: number,
) {
  return useMock()
    ? asAsync(mock.updateCategoryPrice(categoryId, pricePerVote))
    : supabase.updateCategoryPrice(categoryId, pricePerVote);
}

export async function adminStats() {
  return useMock() ? asAsync(mock.adminStats()) : supabase.adminStats();
}

export async function listAllPayments() {
  return useMock()
    ? asAsync(mock.listAllPayments())
    : supabase.listAllPayments();
}

export async function categoryResults(categoryId: string) {
  return useMock()
    ? asAsync(mock.categoryResults(categoryId))
    : supabase.categoryResults(categoryId);
}

export async function listNominationEvents() {
  return useMock()
    ? asAsync(mock.listNominationEvents())
    : supabase.listNominationEvents();
}

export async function submitNomination(
  input: Parameters<typeof mock.submitNomination>[0],
) {
  return useMock()
    ? asAsync(mock.submitNomination(input))
    : supabase.submitNomination(input);
}

export async function approveNomination(
  nominationId: string,
  eventId: string,
) {
  return useMock()
    ? asAsync(mock.approveNomination(nominationId, eventId))
    : supabase.approveNomination(nominationId, eventId);
}

export async function setDefaultCommission(percent: number) {
  return useMock()
    ? asAsync(mock.setDefaultCommission(percent))
    : supabase.setDefaultCommission(percent);
}

export async function getDefaultCommissionPublic() {
  return useMock()
    ? asAsync(mock.getDefaultCommissionPublic())
    : supabase.getDefaultCommissionPublic();
}

export async function getOrganizerById(id: string) {
  return useMock()
    ? asAsync(mock.getOrganizerById(id))
    : supabase.getOrganizerById(id);
}

export async function updateOrganizer(
  id: string,
  patch: Parameters<typeof mock.updateOrganizer>[1],
) {
  return useMock()
    ? asAsync(mock.updateOrganizer(id, patch))
    : supabase.updateOrganizer(id, patch);
}

export async function getProfileById(id: string) {
  return useMock()
    ? asAsync(mock.getProfileById(id))
    : supabase.getProfileById(id);
}

export async function listActiveEventsForAdmin() {
  return useMock()
    ? asAsync(mock.listActiveEventsForAdmin())
    : supabase.listActiveEventsForAdmin();
}

export async function uploadNomineePhoto(
  path: string,
  bytes: Buffer,
  contentType: string,
) {
  return useMock()
    ? mock.uploadNomineePhoto(path, bytes, contentType)
    : supabase.uploadNomineePhoto(path, bytes, contentType);
}

export async function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
) {
  return useMock()
    ? asAsync(mock.consumeRateLimit(key, limit, windowMs))
    : supabase.consumeRateLimit(key, limit, windowMs);
}

/** Test-only helpers — always mock. */
export { resetStore, getStore, loginDemo, getSessionProfile } from "@/lib/mock/store";
