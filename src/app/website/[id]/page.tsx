"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { Shield, ArrowLeft, CheckCircle, AlertTriangle, Play, RefreshCw, FileText, ChevronDown, ChevronUp, Lock, Terminal, HelpCircle } from "lucide-react";

interface Finding {
  id: string;
  category: "Headers" | "SSL" | "SensitiveFiles" | "Vulnerabilities";
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  title: string;
  description: string;
  url: string;
  remediation: string;
}

interface Scan {
  id: string;
  status: "PENDING" | "SCANNING" | "COMPLETED" | "FAILED";
  score: number | null;
  startedAt: string;
  completedAt: string | null;
  findings: Finding[];
}

interface Website {
  id: string;
  url: string;
  isVerified: boolean;
  verificationToken: string;
  verificationMethod: string;
  scans: Scan[];
}

export default function WebsiteDetail({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  const [website, setWebsite] = useState<Website | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeScan, setActiveScan] = useState<Scan | null>(null);
  const [scanIntervalId, setScanIntervalId] = useState<NodeJS.Timeout | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [startingScan, setStartingScan] = useState(false);
  const [expandedFinding, setExpandedFinding] = useState<string | null>(null);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);

  const fetchWebsiteData = async () => {
    try {
      const res = await fetch(`/api/websites/${id}`);
      if (res.ok) {
        const matched: Website = await res.json();
        setWebsite(matched);
        
        // Check for active scan (PENDING or SCANNING)
        const latestScan = matched.scans && matched.scans.length > 0 ? matched.scans[0] : null;
        if (latestScan && (latestScan.status === "PENDING" || latestScan.status === "SCANNING")) {
          startPollingScan(latestScan.id);
        }
      }
    } catch (e) {
      console.error("Error fetching website detail:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWebsiteData();
    return () => {
      if (scanIntervalId) clearInterval(scanIntervalId);
    };
  }, [id]);

  const startPollingScan = (scanId: string) => {
    if (scanIntervalId) clearInterval(scanIntervalId);

    // Initial terminal logs
    setTerminalLogs([
      "Connecting to Scan Orchestrator...",
      "Queuing scan job inside background thread..."
    ]);

    const intId = setInterval(async () => {
      try {
        const res = await fetch(`/api/scans/${scanId}`);
        if (res.ok) {
          const scanData: Scan = await res.json();
          setActiveScan(scanData);

          // Update logs depending on status
          if (scanData.status === "PENDING") {
            setTerminalLogs(prev => [
              ...prev.filter(l => !l.startsWith("Queued")),
              `Queued. Job ID: ${scanId}. Waiting for worker...`
            ]);
          } else if (scanData.status === "SCANNING") {
            setTerminalLogs([
              "Worker picked up task successfully.",
              "Auditing SSL/TLS Connection cipher chains...",
              "Querying security-related HTTP response headers...",
              "Spawning recursive crawler to inventory local forms and links...",
              "Probing directories for backup archives and credential configs...",
              "Analyzing inputs for XSS injection reflections and missing CSRFs..."
            ]);
          } else if (scanData.status === "COMPLETED") {
            setTerminalLogs(prev => [
              ...prev,
              "Audit sequence complete.",
              `Found ${scanData.findings.length} items. Risk Score calculated: ${scanData.score}/100.`
            ]);
            clearInterval(intId);
            setScanIntervalId(null);
            fetchWebsiteData(); // Refresh page data
          } else if (scanData.status === "FAILED") {
            setTerminalLogs(prev => [...prev, "ERROR: Scanner crashed or connection timed out."]);
            clearInterval(intId);
            setScanIntervalId(null);
            fetchWebsiteData();
          }
        }
      } catch (err) {
        console.error("Error polling scan status:", err);
      }
    }, 2000);

    setScanIntervalId(intId);
  };

  const handleVerify = async (method: "DNS" | "FILE" | "MOCK") => {
    setVerifying(true);
    try {
      const res = await fetch(`/api/websites/${id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method })
      });
      const data = await res.json();
      if (data.verified) {
        alert("Domain verified successfully!");
        fetchWebsiteData();
      } else {
        alert(data.error || "Verification failed.");
      }
    } catch (e) {
      alert("An error occurred during verification.");
    } finally {
      setVerifying(false);
    }
  };

  const handleStartScan = async () => {
    if (!website || !website.isVerified) return;
    setStartingScan(true);

    try {
      const res = await fetch(`/api/scans`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ websiteId: website.id })
      });

      if (res.ok) {
        const scan: Scan = await res.json();
        setActiveScan(scan);
        startPollingScan(scan.id);
      } else {
        const err = await res.json();
        alert(err.error || "Failed to start scan");
      }
    } catch (e) {
      alert("Network error starting scan.");
    } finally {
      setStartingScan(false);
    }
  };

  const toggleFinding = (findingId: string) => {
    setExpandedFinding(expandedFinding === findingId ? null : findingId);
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen text-gray-400 gap-3">
        <RefreshCw className="w-8 h-8 animate-spin text-indigo-400" />
        <span>Loading domain details...</span>
      </div>
    );
  }

  if (!website) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen gap-4">
        <AlertTriangle className="w-12 h-12 text-rose-400" />
        <h2 className="text-xl font-bold text-white font-mono">Website Not Found</h2>
        <Link href="/dashboard" className="px-4 py-2 bg-indigo-600 rounded-lg text-white font-semibold">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const latestCompletedScan = website.scans && website.scans.length > 0 
    ? website.scans.find(s => s.status === "COMPLETED") 
    : null;

  const currentScanRunning = activeScan && (activeScan.status === "PENDING" || activeScan.status === "SCANNING");

  // Severity Count
  const severityCount = {
    CRITICAL: latestCompletedScan?.findings.filter(f => f.severity === "CRITICAL").length || 0,
    HIGH: latestCompletedScan?.findings.filter(f => f.severity === "HIGH").length || 0,
    MEDIUM: latestCompletedScan?.findings.filter(f => f.severity === "MEDIUM").length || 0,
    LOW: latestCompletedScan?.findings.filter(f => f.severity === "LOW").length || 0,
  };

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      {/* Top Header */}
      <header className="sticky top-0 z-40 glass-panel border-x-0 border-t-0 rounded-none bg-opacity-70 px-4 sm:px-8 py-4 flex items-center justify-between no-print">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="p-2 rounded-lg text-gray-400 hover:text-white glass-panel hover:bg-white/5 transition-all">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <span className="font-mono text-lg font-bold text-white max-w-[200px] sm:max-w-none truncate">{website.url}</span>
        </div>
        <div className="flex gap-2">
          {website.isVerified && latestCompletedScan && (
            <button 
              onClick={handlePrint}
              className="px-4 py-2 rounded-lg text-sm font-semibold glass-panel hover:bg-white/5 transition-all flex items-center gap-1.5"
            >
              <FileText className="w-4 h-4" />
              Print Report
            </button>
          )}
          <button
            onClick={handleStartScan}
            disabled={!website.isVerified || currentScanRunning || startingScan}
            className="px-4 py-2 rounded-lg text-sm font-bold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white flex items-center gap-1.5 transition-all shadow-lg hover:shadow-indigo-500/10"
          >
            {currentScanRunning ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Scanning...
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Start Scan
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Details Panel */}
      <main className="flex-1 px-4 sm:px-8 py-8 max-w-6xl mx-auto w-full space-y-8">
        
        {/* Verification Status Banner if Unverified */}
        {!website.isVerified && (
          <div className="glass-panel border-amber-500/30 p-6 bg-amber-500/[0.02] flex flex-col md:flex-row gap-6 justify-between items-start md:items-center no-print">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-amber-400 font-bold font-mono">
                <AlertTriangle className="w-5 h-5" />
                Ownership Verification Required
              </div>
              <p className="text-sm text-gray-400 max-w-xl">
                To prevent unauthorized vulnerability probing, you must verify your ownership of the domain before initiating a scan.
              </p>
            </div>
            
            <div className="flex gap-3 w-full md:w-auto">
              <button 
                onClick={() => handleVerify("MOCK")}
                disabled={verifying}
                className="flex-1 md:flex-none px-4 py-2.5 rounded-lg text-xs font-bold font-mono bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
              >
                Mock Verify (Dev)
              </button>
              <button 
                onClick={() => handleVerify("DNS")}
                disabled={verifying}
                className="flex-1 md:flex-none px-4 py-2.5 rounded-lg text-xs font-bold font-mono glass-panel hover:bg-white/5 transition-colors text-white"
              >
                DNS TXT Check
              </button>
            </div>
          </div>
        )}

        {/* Ownership Setup Guidelines Accordion if Unverified */}
        {!website.isVerified && (
          <div className="glass-panel p-6 space-y-6 bg-gray-950/20 no-print">
            <h3 className="font-mono text-base font-bold text-white flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-indigo-400" />
              Verification Steps
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-sm">
              <div className="space-y-3">
                <div className="font-semibold text-gray-300 font-mono">Method 1: DNS TXT Record</div>
                <p className="text-gray-400 text-xs leading-relaxed">
                  Log in to your domain registrar (Namecheap, Cloudflare, GoDaddy, etc.) and add the following TXT record to your DNS settings:
                </p>
                <div className="p-3 bg-gray-950 border border-white/5 rounded-lg font-mono text-xs text-gray-300 select-all">
                  Name: <span className="text-indigo-400">@</span> (or blank)<br/>
                  Type: <span className="text-indigo-400">TXT</span><br/>
                  Value: <span className="text-indigo-400">securescan-verification={website.verificationToken}</span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="font-semibold text-gray-300 font-mono">Method 2: HTML File Upload</div>
                <p className="text-gray-400 text-xs leading-relaxed">
                  Create a public file on your website server containing the verification token:
                </p>
                <div className="p-3 bg-gray-950 border border-white/5 rounded-lg font-mono text-xs text-gray-300 select-all">
                  Path: <span className="text-indigo-400">/securescan-verification-{website.verificationToken}.html</span><br/>
                  Content: <span className="text-indigo-400">{website.verificationToken}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Real-time scan worker log terminal */}
        {currentScanRunning && (
          <div className="glass-panel p-5 border border-indigo-500/20 bg-gray-950 shadow-2xl relative overflow-hidden no-print">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 animate-pulse"></div>
            <div className="flex items-center gap-2 mb-3.5 border-b border-white/5 pb-2">
              <Terminal className="w-4 h-4 text-indigo-400 animate-pulse" />
              <span className="font-mono text-xs font-bold text-gray-300">Live Scanning Engine Output</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 ml-auto animate-pulse">
                Running
              </span>
            </div>
            
            <div className="font-mono text-xs text-gray-400 space-y-2 h-44 overflow-y-auto leading-relaxed select-text">
              {terminalLogs.map((log, index) => (
                <div key={index} className="flex gap-2">
                  <span className="text-indigo-500 font-semibold">&gt;</span>
                  <span>{log}</span>
                </div>
              ))}
              <div className="flex items-center gap-1.5 text-indigo-300 animate-pulse mt-3 font-semibold">
                <RefreshCw className="w-3 h-3 animate-spin" />
                Working...
              </div>
            </div>
          </div>
        )}

        {/* Scan Results View (Summary and Findings list) */}
        {latestCompletedScan ? (
          <div className="space-y-8">
            {/* Summary Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              
              {/* Score Circle Panel */}
              <div className="glass-panel p-8 flex flex-col items-center justify-center text-center">
                <span className="text-xs uppercase font-mono tracking-widest text-gray-500 font-bold mb-4">Security Index</span>
                
                {/* Visual SVG Dial */}
                <div className="relative w-36 h-36 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle 
                      cx="72" cy="72" r="62" 
                      className="stroke-white/5 fill-none" 
                      strokeWidth="8"
                    />
                    <circle 
                      cx="72" cy="72" r="62" 
                      className={`score-circle fill-none ${
                        (latestCompletedScan.score ?? 100) >= 90 
                          ? "stroke-emerald-500" 
                          : (latestCompletedScan.score ?? 100) >= 70 
                            ? "stroke-amber-500" 
                            : "stroke-rose-500"
                      }`} 
                      strokeWidth="8"
                      strokeDasharray="389"
                      strokeDashoffset={389 - (389 * (latestCompletedScan.score ?? 0)) / 100}
                    />
                  </svg>
                  <div className="absolute font-mono text-3xl font-extrabold text-white">
                    {latestCompletedScan.score}%
                  </div>
                </div>

                <div className="mt-4 text-xs font-mono font-bold text-gray-400">
                  Calculated Risk Grade:{" "}
                  <span className={
                    (latestCompletedScan.score ?? 100) >= 90 
                      ? "text-emerald-400" 
                      : (latestCompletedScan.score ?? 100) >= 70 
                        ? "text-amber-400" 
                        : "text-rose-400"
                  }>
                    {(latestCompletedScan.score ?? 100) >= 90 ? "SECURE" : (latestCompletedScan.score ?? 100) >= 70 ? "WARNING" : "VULNERABLE"}
                  </span>
                </div>
              </div>

              {/* Severity Counts widget */}
              <div className="glass-panel p-8 flex flex-col justify-between md:col-span-2">
                <div>
                  <h3 className="font-mono text-base font-bold text-white mb-2">Scan Executive Summary</h3>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    A scan was successfully completed on {new Date(latestCompletedScan.completedAt || "").toLocaleString()}. 
                    The scanner inspected response headers, checked SSL validity, crawled page hierarchy, and probed for exposed system files.
                  </p>
                </div>

                <div className="grid grid-cols-4 gap-4 mt-6">
                  <div className="p-4 bg-rose-500/5 border border-rose-500/10 rounded-xl text-center">
                    <div className="text-2xl font-mono font-bold text-rose-500">{severityCount.CRITICAL}</div>
                    <div className="text-[10px] text-gray-500 uppercase font-mono tracking-wider font-bold mt-1">Critical</div>
                  </div>
                  <div className="p-4 bg-orange-500/5 border border-orange-500/10 rounded-xl text-center">
                    <div className="text-2xl font-mono font-bold text-orange-500">{severityCount.HIGH}</div>
                    <div className="text-[10px] text-gray-500 uppercase font-mono tracking-wider font-bold mt-1">High</div>
                  </div>
                  <div className="p-4 bg-yellow-500/5 border border-yellow-500/10 rounded-xl text-center">
                    <div className="text-2xl font-mono font-bold text-yellow-500">{severityCount.MEDIUM}</div>
                    <div className="text-[10px] text-gray-500 uppercase font-mono tracking-wider font-bold mt-1">Medium</div>
                  </div>
                  <div className="p-4 bg-blue-500/5 border border-blue-500/10 rounded-xl text-center">
                    <div className="text-2xl font-mono font-bold text-blue-500">{severityCount.LOW}</div>
                    <div className="text-[10px] text-gray-500 uppercase font-mono tracking-wider font-bold mt-1">Low</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Findings List Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-mono text-lg font-bold text-white">Vulnerability Findings ({latestCompletedScan.findings.length})</h3>
                <span className="text-xs text-gray-500 font-mono">Click item to view remediation steps</span>
              </div>

              {latestCompletedScan.findings.length === 0 ? (
                <div className="glass-panel p-10 text-center text-gray-500 flex flex-col items-center justify-center gap-3">
                  <CheckCircle className="w-10 h-10 text-emerald-400" />
                  <span className="font-mono text-base text-white font-bold">No Vulnerabilities Discovered</span>
                  <p className="text-xs text-gray-500 max-w-sm">Congratulations! The scanner found no major header, SSL, sensitive file, or crawler configuration flaws.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {latestCompletedScan.findings.map((finding) => {
                    const isExpanded = expandedFinding === finding.id;

                    // Severity styling
                    let sevBadge = "";
                    if (finding.severity === "CRITICAL") sevBadge = "severity-critical bg-rose-500/10 border-rose-500/20 text-rose-400";
                    else if (finding.severity === "HIGH") sevBadge = "severity-high bg-orange-500/10 border-orange-500/20 text-orange-400";
                    else if (finding.severity === "MEDIUM") sevBadge = "severity-medium bg-yellow-500/10 border-yellow-500/20 text-yellow-400";
                    else sevBadge = "severity-low bg-blue-500/10 border-blue-500/20 text-blue-400";

                    return (
                      <div 
                        key={finding.id} 
                        className={`glass-panel border-white/5 transition-all overflow-hidden ${
                          isExpanded ? "border-indigo-500/30 bg-indigo-500/[0.01]" : "hover:bg-white/[0.01]"
                        }`}
                      >
                        {/* Summary Header click toggle */}
                        <div 
                          onClick={() => toggleFinding(finding.id)}
                          className="p-5 flex items-center justify-between gap-4 cursor-pointer select-none"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                            <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border shrink-0 ${sevBadge}`}>
                              {finding.severity}
                            </span>
                            <span className="font-mono text-sm font-bold text-white leading-tight">
                              {finding.title}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-4 shrink-0">
                            <span className="text-xs text-gray-500 font-mono hidden sm:inline truncate max-w-[200px]">
                              {finding.category}
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-gray-400" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-gray-400" />
                            )}
                          </div>
                        </div>

                        {/* Collapsible Details */}
                        {isExpanded && (
                          <div className="px-5 pb-5 pt-1 border-t border-white/5 text-sm space-y-4 bg-gray-950/20">
                            <div>
                              <div className="text-xs uppercase font-mono tracking-wider text-gray-500 font-bold mb-1.5">Description</div>
                              <p className="text-gray-300 leading-relaxed text-xs sm:text-sm">{finding.description}</p>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <div className="text-xs uppercase font-mono tracking-wider text-gray-500 font-bold mb-1.5">Detected URL</div>
                                <div className="p-2.5 bg-gray-950 border border-white/5 rounded font-mono text-xs text-indigo-300 break-all select-all">
                                  {finding.url}
                                </div>
                              </div>

                              <div>
                                <div className="text-xs uppercase font-mono tracking-wider text-gray-500 font-bold mb-1.5">Remediation Guide</div>
                                <p className="text-emerald-400 font-sans leading-relaxed text-xs">{finding.remediation}</p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="glass-panel p-16 text-center text-gray-400 flex flex-col items-center justify-center gap-4 no-print">
            <div className="p-4 bg-indigo-500/5 rounded-full border border-indigo-500/10 text-indigo-400 mb-2">
              <Lock className="w-10 h-10" />
            </div>
            <div className="font-mono text-lg text-white font-bold">Domain is Ready for Audit</div>
            <p className="text-sm text-gray-500 max-w-sm">The domain is verified. Run a scan to execute audits for headers, SSL certificates, exposed database backups, and client-side forms.</p>
            <button 
              onClick={handleStartScan}
              disabled={!website.isVerified || currentScanRunning || startingScan}
              className="mt-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              Start Security Scan
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
