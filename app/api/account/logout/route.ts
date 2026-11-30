import { NextResponse } from "next/server";
import { endCustomerSession } from "@/lib/server/customer-auth";
export async function POST() { await endCustomerSession(); return NextResponse.json({ ok: true }); }
