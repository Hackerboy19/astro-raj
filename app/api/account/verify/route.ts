import { NextResponse } from "next/server";
import { consumeLoginToken, startCustomerSession } from "@/lib/server/customer-auth";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const email = token ? await consumeLoginToken(token) : null;
  if (!email) return NextResponse.redirect(new URL("/account?expired=1", req.url));
  await startCustomerSession(email);
  return NextResponse.redirect(new URL("/account", req.url));
}
