import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      role?: "junior" | "admin";
      passcode?: string;
    };
    const passcode = String(body.passcode || "").trim();

    if (body.role === "admin") {
      const expected = process.env.ADMIN_PASSCODE?.trim() || "ADMIN2026";
      if (passcode !== expected) {
        return NextResponse.json(
          { ok: false, error: "অ্যাডমিন পাসকোড মেলেনি।" },
          { status: 401 }
        );
      }
      return NextResponse.json({ ok: true });
    }

    if (body.role === "junior") {
      const expected = process.env.JUNIOR_PASSCODE?.trim() || "RTEC2026";
      if (passcode !== expected) {
        return NextResponse.json(
          { ok: false, error: "ক্যাম্পাস পাসকোড মেলেনি।" },
          { status: 401 }
        );
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json(
      { ok: false, error: "ভুল অনুরোধ।" },
      { status: 400 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "সার্ভার এরর।" },
      { status: 500 }
    );
  }
}
