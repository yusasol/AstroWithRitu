import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { bookings, customers, feedback, payments, testimonials } from "@/db/schema";
import { loadPaymentNote } from "@/lib/payment-notes";
import { decryptIntake, encryptIntake } from "@/lib/security";

function normalizeContact(value: unknown) {
  return String(value ?? "").trim().toLowerCase().replace(/\s+/g, "");
}

async function matchingFeedback(contact: string) {
  const rows = await getDb().select().from(feedback).all();
  const matches = [];
  for (const item of rows) {
    let content: Record<string, unknown>;
    try { content = await decryptIntake(item.encryptedPayload); } catch { continue; }
    if (normalizeContact(content.contact) !== contact) continue;
    matches.push({ id: item.id, status: item.status, rating: item.rating, createdAt: item.createdAt, ...content });
  }
  return matches;
}

export async function exportCustomerRecord(id: string) {
  const db = getDb();
  const row = (await db.select().from(customers).where(eq(customers.id, id)).limit(1).all())[0];
  if (!row) return null;
  const profile = await decryptIntake(row.encryptedPayload);
  const bookingRows = await db.select().from(bookings).where(eq(bookings.customerId, id)).all();
  const bookingRecords = await Promise.all(bookingRows.map(async (booking) => {
    let intake: Record<string, unknown> = {};
    try { intake = await decryptIntake(booking.encryptedPayload); } catch { intake = { intakeUnavailable: true }; }
    return {
      id: booking.id, serviceId: booking.serviceId, sessionDate: booking.sessionDate, sessionTime: booking.sessionTime,
      status: booking.status, paymentStatus: booking.paymentStatus, createdAt: booking.createdAt, ...intake,
    };
  }));
  const paymentRows = await db.select().from(payments).where(eq(payments.customerId, id)).all();
  const paymentRecords = await Promise.all(paymentRows.map(async (payment) => {
    let reference = "";
    if (payment.encryptedReference) {
      try { reference = String((await decryptIntake(payment.encryptedReference)).reference ?? ""); } catch { reference = ""; }
    }
    return {
      id: payment.id, bookingId: payment.bookingId, amountRupees: payment.amountRupees, method: payment.method,
      status: payment.status, receivedAt: payment.receivedAt, verifiedAt: payment.verifiedAt,
      reference, note: await loadPaymentNote(payment.id, payment.note),
    };
  }));
  const contact = normalizeContact(profile.contact);
  return {
    customer: { id: row.id, createdAt: row.createdAt, updatedAt: row.updatedAt, ...profile },
    bookings: bookingRecords,
    payments: paymentRecords,
    feedback: contact ? await matchingFeedback(contact) : [],
  };
}

export async function eraseCustomerRecord(id: string) {
  const db = getDb();
  const row = (await db.select().from(customers).where(eq(customers.id, id)).limit(1).all())[0];
  if (!row) return null;
  const profile = await decryptIntake(row.encryptedPayload);
  const paymentRows = await db.select().from(payments).where(eq(payments.customerId, id)).all();
  if (profile.redacted === true) {
    for (const payment of paymentRows) {
      await db.update(payments).set({ note: "", encryptedReference: "" }).where(eq(payments.id, payment.id)).run();
    }
    return { identityRemoved: true, completeErasure: false, paymentsRetained: paymentRows.length, utrCleared: paymentRows.length, bookingsRedacted: 0, bookingsDeleted: 0, feedbackDeleted: 0 };
  }
  const contact = normalizeContact(profile.contact);
  const bookingRows = await db.select().from(bookings).where(eq(bookings.customerId, id)).all();
  const paidBookingIds = new Set(paymentRows.map((payment) => payment.bookingId).filter((bookingId): bookingId is string => Boolean(bookingId)));
  const redactedPayload = await encryptIntake({ redacted: true, redactedAt: new Date().toISOString() });
  let bookingsRedacted = 0;
  let bookingsDeleted = 0;
  for (const booking of bookingRows) {
    if (paidBookingIds.has(booking.id)) {
      await db.update(bookings).set({ encryptedPayload: redactedPayload, meetingUrl: null, paymentReference: null, updatedAt: new Date().toISOString() }).where(eq(bookings.id, booking.id)).run();
      bookingsRedacted += 1;
    } else {
      await db.delete(bookings).where(eq(bookings.id, booking.id)).run();
      bookingsDeleted += 1;
    }
  }
  for (const payment of paymentRows) {
    await db.update(payments).set({ note: "", encryptedReference: "" }).where(eq(payments.id, payment.id)).run();
  }
  let feedbackDeleted = 0;
  if (contact) {
    const matches = await matchingFeedback(contact);
    for (const item of matches) {
      await db.delete(testimonials).where(eq(testimonials.id, `feedback-${item.id}`)).run();
      await db.delete(feedback).where(eq(feedback.id, item.id)).run();
      feedbackDeleted += 1;
    }
  }
  if (paymentRows.length > 0) {
    await db.update(customers).set({ contactHash: `redacted-${crypto.randomUUID()}`, encryptedPayload: redactedPayload, updatedAt: new Date().toISOString() }).where(eq(customers.id, id)).run();
  } else {
    await db.delete(customers).where(eq(customers.id, id)).run();
  }
  return { identityRemoved: true, completeErasure: false, paymentsRetained: paymentRows.length, utrCleared: paymentRows.length, bookingsRedacted, bookingsDeleted, feedbackDeleted };
}
