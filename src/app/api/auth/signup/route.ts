// Legacy route — redirects to /api/signup
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const res = await fetch(new URL("/api/signup", req.url), {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": req.headers.get("x-forwarded-for") || "" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
