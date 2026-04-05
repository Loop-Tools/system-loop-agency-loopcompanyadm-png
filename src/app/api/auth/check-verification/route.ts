import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  const { email, password } = await req.json();
  if (!email || !password) {
    return NextResponse.json({ verified: true });
  }

  const users = await prisma.user.findMany({
    where: { email: email.trim().toLowerCase() },
    select: { id: true, password: true, emailVerified: true, role: true },
  });

  for (const user of users) {
    const valid = await bcrypt.compare(password, user.password);
    if (valid) {
      if (!user.emailVerified && user.role === "ADMIN") {
        return NextResponse.json({ verified: false });
      }
      return NextResponse.json({ verified: true });
    }
  }

  // Wrong credentials — let signIn handle the error
  return NextResponse.json({ verified: true });
}
