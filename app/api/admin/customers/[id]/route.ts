import { NextResponse } from "next/server";
import { isSiteOwner } from "@/lib/admin-auth";
import { eraseCustomerRecord, exportCustomerRecord } from "@/lib/customer-erasure";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "private, no-store" };
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function customerId(context: { params: Promise<{ id: string }> | { id: string } }) {
  const params = await context.params;
  return uuidPattern.test(params.id) ? params.id : "";
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> | { id: string } }) {
  if (!(await isSiteOwner(request))) return NextResponse.json({ error: "Owner access required." }, { status: 403, headers: noStore });
  const id = await customerId(context);
  if (!id) return NextResponse.json({ error: "Choose a customer record." }, { status: 400, headers: noStore });
  try {
    const record = await exportCustomerRecord(id);
    if (!record) return NextResponse.json({ error: "Customer record not found." }, { status: 404, headers: noStore });
    return NextResponse.json(record, { headers: noStore });
  } catch {
    return NextResponse.json({ error: "Could not export this customer record." }, { status: 503, headers: noStore });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> | { id: string } }) {
  if (!(await isSiteOwner(request))) return NextResponse.json({ error: "Owner access required." }, { status: 403, headers: noStore });
  const id = await customerId(context);
  if (!id) return NextResponse.json({ error: "Choose a customer record." }, { status: 400, headers: noStore });
  try {
    const result = await eraseCustomerRecord(id);
    if (!result) return NextResponse.json({ error: "Customer record not found." }, { status: 404, headers: noStore });
    return NextResponse.json(result, { headers: noStore });
  } catch {
    return NextResponse.json({ error: "Could not remove this customer's personal details." }, { status: 503, headers: noStore });
  }
}
