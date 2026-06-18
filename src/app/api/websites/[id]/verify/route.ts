import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyDomain } from "@/lib/scanner";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const website = await prisma.website.findUnique({
      where: { id }
    });

    if (!website) {
      return NextResponse.json({ error: "Website not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => ({}));
    const method = body.method || website.verificationMethod;

    const isVerified = await verifyDomain(
      website.url,
      website.verificationToken,
      method
    );

    if (isVerified) {
      await prisma.website.update({
        where: { id },
        data: {
          isVerified: true,
          verificationMethod: method
        }
      });
      return NextResponse.json({ success: true, verified: true });
    } else {
      return NextResponse.json({
        success: true,
        verified: false,
        error: "Verification failed. Ensure the DNS TXT record or HTML file is correctly published."
      });
    }
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
