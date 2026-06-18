import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getOrCreateDefaultUser } from "@/lib/user";
import crypto from "crypto";

export async function GET() {
  try {
    const user = await getOrCreateDefaultUser();
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const websites = await prisma.website.findMany({
      where: { userId: user.id },
      include: {
        scans: {
          orderBy: { startedAt: "desc" },
          take: 1
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(websites);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getOrCreateDefaultUser();
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const { url, verificationMethod } = await req.json();

    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    // Standardize URL
    let formattedUrl = url.trim();
    if (!formattedUrl.startsWith("http://") && !formattedUrl.startsWith("https://")) {
      formattedUrl = "https://" + formattedUrl;
    }

    // Generate random 16-character hex token for verification mapping
    const token = crypto.randomBytes(8).toString("hex");

    const website = await prisma.website.create({
      data: {
        userId: user.id,
        url: formattedUrl,
        verificationToken: token,
        verificationMethod: verificationMethod || "MOCK",
        isVerified: false
      }
    });

    return NextResponse.json(website);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
