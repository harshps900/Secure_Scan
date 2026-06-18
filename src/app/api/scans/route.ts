import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { scanQueue } from "@/lib/worker";

export async function POST(req: Request) {
  try {
    const { websiteId } = await req.json();

    if (!websiteId) {
      return NextResponse.json({ error: "Website ID is required" }, { status: 400 });
    }

    const website = await prisma.website.findUnique({
      where: { id: websiteId }
    });

    if (!website) {
      return NextResponse.json({ error: "Website not found" }, { status: 404 });
    }

    if (!website.isVerified) {
      return NextResponse.json({ error: "Website must be verified before scanning" }, { status: 400 });
    }

    // Create Scan record in PENDING state
    const scan = await prisma.scan.create({
      data: {
        websiteId,
        status: "PENDING"
      }
    });

    // Schedule task asynchronously with background queue worker
    scanQueue.addScan(scan.id);

    return NextResponse.json(scan);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
