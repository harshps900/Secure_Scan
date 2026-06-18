"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Shield, Plus, Globe, CheckCircle2, AlertTriangle, ArrowRight, Trash2, ShieldAlert, BarChart3, RefreshCw } from "lucide-react";

interface Website {
  id: string;
  url: string;
  isVerified: boolean;
  verificationToken: string;
  verificationMethod: string;
  createdAt: string;
  scans: Array<{
    id: string;
    status: "PENDING" | "SCANNING" | "COMPLETED" | "FAILED";
    score: number | null;
    completedAt: string | null;
  }>;
}

export default function Dashboard() {
  const [websites, setWebsites] = useState<Website[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  
  // Form state
  const [newUrl, setNewUrl] = useState("");
  const [newMethod, setNewMethod] = useState<"DNS" | "FILE" | "MOCK">("MOCK");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const fetchWebsites = async () => {
    try {
      const res = await fetch("/api/websites");
      if (res.ok) {
        const data = await res.json();
        setWebsites(data);
      }
    } catch (e) {
      console.error("Error fetching websites:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWebsites();
  }, []);

  const handleAddWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl) return;

    setSubmitting(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/websites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: newUrl, verificationMethod: newMethod })
      });

      if (res.ok) {
        setNewUrl("");
        setShowAddModal(false);
        fetchWebsites();
      } else {
        const err = await res.json();
        setErrorMsg(err.error || "Failed to add website");
      }
    } catch (err) {
      setErrorMsg("Network error occurred.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteWebsite = async (id: string) => {
    if (!confirm("Are you sure you want to delete this website and all its scan history?")) return;

    try {
      const res = await fetch(`/api/websites/${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchWebsites();
      }
    } catch (e) {
      console.error("Error deleting website:", e);
    }
  };

  const triggerVerification = async (id: string, method: string) => {
    try {
      const res = await fetch(`/api/websites/${id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method })
      });

      const data = await res.json();
      if (data.verified) {
        alert("Domain verified successfully!");
        fetchWebsites();
      } else {
        alert(data.error || "Verification failed. Make sure the record or file is set up.");
      }
    } catch (e) {
      console.error("Error verifying website:", e);
    }
  };

  // Stats calculation
  const totalDomains = websites.length;
  const verifiedDomains = websites.filter(w => w.isVerified).length;
  const scannedWebsites = websites.filter(w => w.scans && w.scans.length > 0 && w.scans[0].score !== null);
  const averageScore = scannedWebsites.length > 0 
    ? Math.round(scannedWebsites.reduce((acc, curr) => acc + (curr.scans[0].score || 0), 0) / scannedWebsites.length)
    : null;

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 glass-panel border-x-0 border-t-0 rounded-none bg-opacity-70 px-4 sm:px-8 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Shield className="w-7 h-7 text-indigo-400" />
          <span className="font-mono text-lg font-bold tracking-tight text-white">
            SecureScan <span className="text-indigo-400">AI</span>
          </span>
        </Link>
        <div className="flex items-center gap-4">
          <button 
            onClick={fetchWebsites} 
            className="p-2 text-gray-400 hover:text-white glass-panel hover:bg-white/5 transition-colors duration-200"
            title="Refresh statistics"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setShowAddModal(true)} 
            className="px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 transition-all shadow-lg hover:shadow-indigo-500/10"
          >
            <Plus className="w-4 h-4" />
            Add Website
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 px-4 sm:px-8 py-8 max-w-6xl mx-auto w-full space-y-8">
        
        {/* Page Title */}
        <div>
          <h1 className="font-mono text-3xl font-extrabold text-white">Security Console</h1>
          <p className="text-sm text-gray-400 mt-1">Manage verified website targets and monitor security vulnerabilities.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="glass-panel p-6 flex items-center gap-5">
            <div className="p-3.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
              <Globe className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-mono font-bold text-white">{totalDomains}</div>
              <div className="text-xs text-gray-400 mt-0.5">Monitored Domains ({verifiedDomains} verified)</div>
            </div>
          </div>

          {/* Card 2 */}
          <div className="glass-panel p-6 flex items-center gap-5">
            <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-mono font-bold text-white">
                {averageScore !== null ? `${averageScore}/100` : "N/A"}
              </div>
              <div className="text-xs text-gray-400 mt-0.5">Average Security Score</div>
            </div>
          </div>

          {/* Card 3 */}
          <div className="glass-panel p-6 flex items-center gap-5">
            <div className="p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-mono font-bold text-white">
                {websites.filter(w => w.scans?.[0]?.score !== null && (w.scans?.[0]?.score ?? 100) < 80).length}
              </div>
              <div className="text-xs text-gray-400 mt-0.5">Sites Requiring Attention</div>
            </div>
          </div>
        </div>

        {/* Websites List Section */}
        <div className="glass-panel overflow-hidden border border-white/5 bg-gray-950/20">
          <div className="px-6 py-5 border-b border-white/5 flex justify-between items-center bg-gray-900/10">
            <h2 className="font-mono text-lg font-bold text-white">Target Inventory</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/5 text-gray-300">
              {websites.length} total
            </span>
          </div>

          {loading ? (
            <div className="p-16 text-center text-gray-400 flex flex-col items-center justify-center gap-3">
              <RefreshCw className="w-8 h-8 animate-spin text-indigo-400" />
              <span>Loading registered domains...</span>
            </div>
          ) : websites.length === 0 ? (
            <div className="p-16 text-center text-gray-400 flex flex-col items-center justify-center gap-4">
              <div className="p-4 bg-indigo-500/5 rounded-full border border-indigo-500/10 text-indigo-400 mb-2">
                <Globe className="w-10 h-10" />
              </div>
              <div className="font-mono text-lg text-white font-bold">No Websites Added Yet</div>
              <p className="text-sm text-gray-500 max-w-sm">Add your website URL and verify ownership to initiate your first vulnerability scan.</p>
              <button 
                onClick={() => setShowAddModal(true)} 
                className="mt-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white"
              >
                Add Your First Website
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {websites.map((site) => {
                const lastScan = site.scans && site.scans.length > 0 ? site.scans[0] : null;
                
                // Score styling
                let scoreColor = "text-gray-400 bg-white/5 border-white/5";
                if (lastScan && lastScan.score !== null) {
                  if (lastScan.score >= 90) scoreColor = "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
                  else if (lastScan.score >= 70) scoreColor = "text-amber-400 bg-amber-500/10 border-amber-500/20";
                  else scoreColor = "text-rose-400 bg-rose-500/10 border-rose-500/20";
                }

                return (
                  <div key={site.id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.01] transition-colors duration-200">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-lg font-bold text-white hover:text-indigo-400 transition-colors">
                          <Link href={`/website/${site.id}`}>{site.url}</Link>
                        </span>
                        
                        {site.isVerified ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Verified
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            Unverified
                          </span>
                        )}
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-400">
                        <span>Added: {new Date(site.createdAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <span>Verification Method: {site.verificationMethod}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      {/* Scan Status Badge */}
                      {site.isVerified ? (
                        lastScan ? (
                          <div className="flex items-center gap-3">
                            <div className="text-right hidden sm:block">
                              <div className="text-xs text-gray-500 uppercase tracking-wider font-mono">Last Scan</div>
                              <div className="text-xs font-semibold text-gray-300">
                                {lastScan.status === "COMPLETED" && lastScan.completedAt 
                                  ? new Date(lastScan.completedAt).toLocaleDateString()
                                  : lastScan.status}
                              </div>
                            </div>
                            
                            <div className={`px-4 py-2 border rounded-lg font-mono font-bold text-sm ${scoreColor}`}>
                              {lastScan.status === "COMPLETED" && lastScan.score !== null 
                                ? `${lastScan.score}/100`
                                : lastScan.status === "SCANNING" 
                                  ? "Scanning..."
                                  : lastScan.status === "PENDING"
                                    ? "Queued..."
                                    : "Failed"}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-gray-500 italic">Never Scanned</span>
                        )
                      ) : (
                        <button 
                          onClick={() => triggerVerification(site.id, site.verificationMethod)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white transition-colors"
                        >
                          Verify Ownership
                        </button>
                      )}

                      {/* Detail navigation */}
                      <Link 
                        href={`/website/${site.id}`}
                        className="px-4 py-2 rounded-lg text-sm font-semibold glass-panel hover:bg-white/5 transition-all text-center flex items-center gap-1"
                      >
                        Manage
                        <ArrowRight className="w-4 h-4" />
                      </Link>

                      {/* Delete */}
                      <button 
                        onClick={() => handleDeleteWebsite(site.id)}
                        className="p-2 text-gray-500 hover:text-rose-400 glass-panel hover:bg-rose-500/5 hover:border-rose-500/10 transition-colors"
                        title="Delete Website"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Add Website Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-md bg-gray-900 border border-white/10 shadow-2xl p-6 relative">
            <h3 className="font-mono text-lg font-bold text-white mb-1">Add Website Target</h3>
            <p className="text-xs text-gray-400 mb-5">Identify vulnerabilities by registering your URL domain target.</p>
            
            <form onSubmit={handleAddWebsite} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Website URL</label>
                <input 
                  type="text" 
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="e.g. my-startup.com" 
                  className="w-full px-3.5 py-2.5 rounded-lg bg-gray-950 border border-white/10 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-sans"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Verification Method</label>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setNewMethod("MOCK")}
                    className={`px-3 py-2.5 border rounded-lg text-xs font-bold font-mono transition-all text-center ${newMethod === "MOCK" ? "bg-indigo-600 border-indigo-500 text-white shadow-lg" : "glass-panel text-gray-400"}`}
                  >
                    Mock (Dev)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewMethod("DNS")}
                    className={`px-3 py-2.5 border rounded-lg text-xs font-bold font-mono transition-all text-center ${newMethod === "DNS" ? "bg-indigo-600 border-indigo-500 text-white shadow-lg" : "glass-panel text-gray-400"}`}
                  >
                    DNS TXT
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewMethod("FILE")}
                    className={`px-3 py-2.5 border rounded-lg text-xs font-bold font-mono transition-all text-center ${newMethod === "FILE" ? "bg-indigo-600 border-indigo-500 text-white shadow-lg" : "glass-panel text-gray-400"}`}
                  >
                    HTML File
                  </button>
                </div>
                <div className="text-[10px] text-gray-500 mt-2">
                  {newMethod === "MOCK" && "Auto-approves ownership. Highly recommended for sandbox/local testing."}
                  {newMethod === "DNS" && "Resolve DNS TXT records. Add a TXT record with securescan-verification=[token] to host."}
                  {newMethod === "FILE" && "Upload file. Serve verifies files at securescan-verification-[token].html on root host."}
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg">
                  {errorMsg}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button 
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 rounded-lg text-sm font-semibold glass-panel hover:bg-white/5 transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 transition-all shadow-lg"
                >
                  {submitting ? "Adding..." : "Add Website"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
