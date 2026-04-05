import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ verified: true });
    }

    const users = await prisma.user.findMany({
      where: { email: email.trim().toLowerCase() },
    });

    for (const user of users) {
      const valid = await bcrypt.compare(password, user.password);
      if (valid) {
        // If emailVerified field exists and is false for an ADMIN, block
        if ((user as any).emailVerified === false && user.role === "ADMIN") {
          return NextResponse.json({ verified: false });
        }
        return NextResponse.json({ verified: true });
      }
    }

    return NextResponse.json({ verified: true });
  } catch {
    return NextResponse.json({ verified: true });
  }
}
