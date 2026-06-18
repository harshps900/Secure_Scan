import { EventEmitter } from "events";
import { prisma } from "./db";
import { runFullScan } from "./scanner";

class ScanQueue extends EventEmitter {
  private activeScans = new Set<string>();

  constructor() {
    super();
    this.on("scan", this.processScan.bind(this));
  }

  public addScan(scanId: string) {
    this.emit("scan", scanId);
  }

  private async processScan(scanId: string) {
    if (this.activeScans.has(scanId)) return;
    this.activeScans.add(scanId);

    console.log(`[ScanQueue] Starting background job for Scan ID: ${scanId}`);

    try {
      // 1. Fetch scan metadata
      const scan = await prisma.scan.findUnique({
        where: { id: scanId },
        include: { website: true }
      });

      if (!scan) {
        console.error(`[ScanQueue] Scan ${scanId} not found in DB`);
        this.activeScans.delete(scanId);
        return;
      }

      if (scan.status === "COMPLETED" || scan.status === "FAILED") {
        console.warn(`[ScanQueue] Scan ${scanId} is already completed/failed`);
        this.activeScans.delete(scanId);
        return;
      }

      // 2. Set status to SCANNING
      await prisma.scan.update({
        where: { id: scanId },
        data: { status: "SCANNING" }
      });

      // 3. Run full scan checks
      const scanResult = await runFullScan(scan.website.url, 20, (statusText) => {
        console.log(`[ScanQueue] [Scan ${scanId}]: ${statusText}`);
      });

      // 4. Save scan findings
      const prismaFindings = scanResult.findings.map(finding => ({
        scanId,
        category: finding.category,
        severity: finding.severity,
        title: finding.title,
        description: finding.description,
        url: finding.url,
        remediation: finding.remediation
      }));

      // Delete existing findings just in case
      await prisma.finding.deleteMany({
        where: { scanId }
      });

      if (prismaFindings.length > 0) {
        await prisma.finding.createMany({
          data: prismaFindings
        });
      }

      // 5. Update Scan as COMPLETED
      await prisma.scan.update({
        where: { id: scanId },
        data: {
          status: "COMPLETED",
          score: scanResult.score,
          completedAt: new Date()
        }
      });

      console.log(`[ScanQueue] Scan ${scanId} completed successfully with score ${scanResult.score}`);

    } catch (err: any) {
      console.error(`[ScanQueue] Error executing background scan ${scanId}:`, err);
      try {
        await prisma.scan.update({
          where: { id: scanId },
          data: {
            status: "FAILED",
            completedAt: new Date()
          }
        });
      } catch (dbErr) {
        console.error("[ScanQueue] Failed to update status to FAILED in DB:", dbErr);
      }
    } finally {
      this.activeScans.delete(scanId);
    }
  }
}

// Global queue singleton to prevent hot-reloading from creating multiple queues
const globalForQueue = global as unknown as { scanQueue: ScanQueue };

let queueInstance: ScanQueue;
if (typeof window === "undefined") {
  if (!globalForQueue.scanQueue) {
    globalForQueue.scanQueue = new ScanQueue();
  }
  queueInstance = globalForQueue.scanQueue;
} else {
  queueInstance = null as any;
}

export const scanQueue = queueInstance;
