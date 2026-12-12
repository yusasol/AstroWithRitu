import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { payments } from "@/db/schema";
import { encryptPaymentNote, readPaymentNote } from "@/lib/security";

// The first owner read rewrites a legacy plaintext note into enc:v1 ciphertext.
// Prefixed values that fail to decrypt are left untouched.
export async function loadPaymentNote(paymentId: string, stored: string): Promise<string> {
  const read = await readPaymentNote(stored);
  if (!read.legacy) return read.note;
  await getDb().update(payments).set({ note: await encryptPaymentNote(read.note) }).where(eq(payments.id, paymentId)).run();
  return read.note;
}
