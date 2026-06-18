import Link from "next/link";
import { Shield, Lock, Search, FileText, CheckCircle, ArrowRight, ShieldCheck, Activity, Award } from "lucide-react";

export default function Home() {
  return (
    <div className="flex-1 flex flex-col min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-panel border-x-0 border-t-0 rounded-none bg-opacity-70 px-4 sm:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-8 h-8 text-indigo-400" />
          <span className="font-mono text-xl font-bold tracking-tight bg-gradient-to-r from-white via-indigo-200 to-indigo-400 bg-clip-text text-transparent">
            SecureScan <span className="text-indigo-400">AI</span>
          </span>
        </div>
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-300">
          <a href="#features" className="hover:text-indigo-400 transition-colors">Features</a>
          <a href="#how-it-works" className="hover:text-indigo-400 transition-colors">How It Works</a>
          <a href="#pricing" className="hover:text-indigo-400 transition-colors">Pricing</a>
        </nav>
        <div>
          <Link 
            href="/dashboard" 
            className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-indigo-600 text-white shadow-lg hover:bg-indigo-500 transition-all duration-300 hover:shadow-indigo-500/20 active:scale-95 flex items-center gap-1.5"
          >
            Go to Dashboard
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="flex-1 flex flex-col justify-center items-center px-4 py-20 text-center max-w-5xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-panel text-xs text-indigo-300 font-semibold mb-6 border border-indigo-500/20">
          <Activity className="w-3.5 h-3.5 animate-pulse text-indigo-400" />
          Zero Setup Website Vulnerability Scanner
        </div>

        <h1 className="font-mono text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight sm:leading-none text-white max-w-4xl mb-6">
          Find Security Issues Before <br className="hidden sm:inline"/>
          <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400 bg-clip-text text-transparent">
            Attackers Do
          </span>
        </h1>

        <p className="text-lg sm:text-xl text-gray-400 max-w-2xl mb-10">
          SecureScan AI empowers startups, agencies, and agencies to identify common vulnerabilities, analyze SSL grades, probe directory listings, and export compliance-ready security reports.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
          <Link 
            href="/dashboard" 
            className="px-8 py-4 rounded-xl text-base font-bold bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-xl shadow-indigo-600/10 hover:shadow-indigo-600/30 hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2"
          >
            Start Free Website Scan
            <ArrowRight className="w-5 h-5" />
          </Link>
          <a 
            href="#features" 
            className="px-8 py-4 rounded-xl text-base font-semibold glass-panel hover:bg-white/5 transition-all duration-300 flex items-center justify-center gap-1.5"
          >
            Explore Scans
          </a>
        </div>

        {/* Mock Screen UI */}
        <div className="mt-16 w-full max-w-4xl glass-panel p-2 shadow-2xl relative group">
          <div className="absolute -inset-1 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 opacity-20 blur-xl group-hover:opacity-35 transition-opacity duration-1000"></div>
          <div className="bg-gray-950/80 rounded-lg overflow-hidden border border-white/5 text-left font-sans">
            {/* Window bar */}
            <div className="px-4 py-3 bg-gray-900/40 border-b border-white/5 flex items-center justify-between">
              <div className="flex gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
                <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
              </div>
              <div className="text-xs text-gray-500 font-mono">securescan-engine.ts</div>
              <div className="w-10"></div>
            </div>
            {/* Window Content */}
            <div className="p-6 font-mono text-xs sm:text-sm text-gray-300 space-y-2.5 overflow-x-auto leading-relaxed">
              <p className="text-indigo-400">$ securescan-cli --target https://my-startup.com</p>
              <p className="text-gray-500">[1/5] Initiating domain ownership check... Verified via DNS TXT Record.</p>
              <p className="text-gray-500">[2/5] Inspecting SSL/TLS configuration...</p>
              <p className="text-green-400">      + Protocol negotiated: TLS 1.3 | Grade: A+</p>
              <p className="text-gray-500">[3/5] Auditing security response headers...</p>
              <p className="text-yellow-400">      - Warning: Content-Security-Policy (CSP) is missing.</p>
              <p className="text-green-400">      + Found: X-Frame-Options: SAMEORIGIN</p>
              <p className="text-gray-500">[4/5] Probing for exposed sensitive configuration and backup files...</p>
              <p className="text-red-400">      ! Critical: Exposed /.env file discovered!</p>
              <p className="text-gray-500">[5/5] Crawling page structures and assessing vulnerabilities...</p>
              <p className="text-yellow-400">      - Found POST form on /login missing CSRF tokens.</p>
              <p className="text-indigo-300">Done! Global Risk Score: 62/100 (HIGH RISK). Report saved to /reports/pdf.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 bg-gray-950/40 border-y border-white/5 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="font-mono text-3xl sm:text-4xl font-extrabold text-white mb-4">Complete Audit Engine</h2>
            <p className="text-gray-400">Six specialized security scanners running in parallel to give you an exhaustive overview of your website vulnerabilities.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="glass-panel p-8 glass-panel-hover flex flex-col items-start">
              <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 mb-6">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-mono text-xl font-bold text-white mb-2">Domain Verification</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Prevent unauthorized security tests. Verify your website ownership in seconds using simple DNS TXT record lookups or automated HTML file checks.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="glass-panel p-8 glass-panel-hover flex flex-col items-start">
              <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 mb-6">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="font-mono text-xl font-bold text-white mb-2">Recursive Crawler</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Maps your entire public page hierarchy. Gathers form action endpoints, scans assets, and identifies directory structures to discover blind spots.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="glass-panel p-8 glass-panel-hover flex flex-col items-start">
              <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 mb-6">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="font-mono text-xl font-bold text-white mb-2">Security Headers Audit</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Verifies critical HTTP headers protecting your server, such as Content Security Policy (CSP), HSTS, X-Frame-Options, and X-Content-Type-Options.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="glass-panel p-8 glass-panel-hover flex flex-col items-start">
              <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 mb-6">
                <Activity className="w-6 h-6" />
              </div>
              <h3 className="font-mono text-xl font-bold text-white mb-2">SSL/TLS Validator</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Inspects certificate validity periods, monitors expiration, warns against self-signed certs, and validates secure protocol versions (TLS 1.2+).
              </p>
            </div>

            {/* Feature 5 */}
            <div className="glass-panel p-8 glass-panel-hover flex flex-col items-start">
              <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 mb-6">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="font-mono text-xl font-bold text-white mb-2">Sensitive File Detector</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Probes public directories for credential leaks and build artifacts, checking for public exposure of `.env` configurations, `.git` configs, and backup SQL archives.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="glass-panel p-8 glass-panel-hover flex flex-col items-start">
              <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 mb-6">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="font-mono text-xl font-bold text-white mb-2">Vulnerability Scanner</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Searches crawled pages for missing CSRF token security in forms, checks for directory listing index files, and flags reflected parameters vulnerable to XSS.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-24 px-4 sm:px-8 max-w-6xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="font-mono text-3xl sm:text-4xl font-extrabold text-white mb-4">Simple, Predictable Plans</h2>
          <p className="text-gray-400">Get complete security summaries and downloadable reports customized for your scanning needs.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          {/* Free Plan */}
          <div className="glass-panel p-8 flex flex-col justify-between items-stretch bg-gray-900/10 border-white/5 relative">
            <div>
              <span className="text-xs uppercase font-mono tracking-widest text-gray-400 font-bold">Free Plan</span>
              <div className="flex items-baseline gap-1 mt-4 mb-6">
                <span className="text-4xl font-mono font-extrabold text-white">₹0</span>
                <span className="text-xs text-gray-500">/ forever</span>
              </div>
              <ul className="space-y-4 text-sm text-gray-400 mb-8 border-t border-white/5 pt-6">
                <li className="flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                  1 Website Scan / month
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                  Domain Verification
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                  Security Header checks
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                  SSL Certificate check
                </li>
              </ul>
            </div>
            <Link 
              href="/dashboard" 
              className="w-full py-3 rounded-lg text-sm font-semibold glass-panel hover:bg-white/5 transition-all text-center block"
            >
              Start Scanning
            </Link>
          </div>

          {/* Starter Plan */}
          <div className="glass-panel p-8 flex flex-col justify-between items-stretch bg-gray-900/40 border-indigo-500/30 relative">
            <div className="absolute top-0 right-8 transform -translate-y-1/2 bg-indigo-600 text-white text-[10px] uppercase tracking-wider font-extrabold px-3 py-1 rounded-full shadow-lg">
              Popular
            </div>
            <div>
              <span className="text-xs uppercase font-mono tracking-widest text-indigo-300 font-bold">Starter Plan</span>
              <div className="flex items-baseline gap-1 mt-4 mb-6">
                <span className="text-4xl font-mono font-extrabold text-white">₹499</span>
                <span className="text-xs text-gray-400">/ month</span>
              </div>
              <ul className="space-y-4 text-sm text-gray-300 mb-8 border-t border-white/5 pt-6">
                <li className="flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                  10 Website Scans / month
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                  HTML File Verification
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                  Full Site crawling (20 pages limit)
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                  Sensitive File scan (.env, .git)
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                  Printable PDF Vulnerability Reports
                </li>
              </ul>
            </div>
            <Link 
              href="/dashboard" 
              className="w-full py-3 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg text-center block transition-all hover:shadow-indigo-500/10"
            >
              Get Started
            </Link>
          </div>

          {/* Pro Plan */}
          <div className="glass-panel p-8 flex flex-col justify-between items-stretch bg-gray-900/10 border-white/5 relative">
            <div>
              <span className="text-xs uppercase font-mono tracking-widest text-gray-400 font-bold">Professional</span>
              <div className="flex items-baseline gap-1 mt-4 mb-6">
                <span className="text-4xl font-mono font-extrabold text-white">₹1,999</span>
                <span className="text-xs text-gray-500">/ month</span>
              </div>
              <ul className="space-y-4 text-sm text-gray-400 mb-8 border-t border-white/5 pt-6">
                <li className="flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                  Unlimited Website Scans
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                  Deep Crawling (50 pages limit)
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                  Sensitive File & Credential leaks
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                  Interactive Vulnerability Dashboard
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                  Priority Email & Chat Support
                </li>
              </ul>
            </div>
            <Link 
              href="/dashboard" 
              className="w-full py-3 rounded-lg text-sm font-semibold glass-panel hover:bg-white/5 transition-all text-center block"
            >
              Go Pro
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-white/5 bg-gray-950/80 px-4 sm:px-8 py-10 text-center text-sm text-gray-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-400" />
            <span className="font-mono text-sm font-bold tracking-tight text-white">
              SecureScan <span className="text-indigo-400">AI</span>
            </span>
          </div>
          <div>
            © {new Date().getFullYear()} SecureScan AI. Built for developers and founders. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
