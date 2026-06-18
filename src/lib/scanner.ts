import dns from "dns";
import tls from "tls";
import https from "https";
import http from "http";
import * as cheerio from "cheerio";

// Define TypeScript interfaces for scanning results
export interface FindingItem {
  category: "Headers" | "SSL" | "SensitiveFiles" | "Vulnerabilities";
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  title: string;
  description: string;
  url: string;
  remediation: string;
}

export interface CrawledPage {
  url: string;
  forms: Array<{
    action: string;
    method: string;
    inputs: Array<{ name: string; type: string }>;
    hasCsrfToken: boolean;
  }>;
  links: string[];
}

export interface ScanResult {
  score: number;
  findings: FindingItem[];
  pagesCrawled: number;
}

// 1. Ownership Verification Engine
export async function verifyDomain(targetUrl: string, token: string, method: "DNS" | "FILE" | "MOCK"): Promise<boolean> {
  if (method === "MOCK") {
    return true; // Fast pass for local development simulation
  }

  try {
    const parsedUrl = new URL(targetUrl);
    const domain = parsedUrl.hostname;

    if (method === "DNS") {
      const records = await dns.promises.resolveTxt(domain);
      const expectedRecord = `securescan-verification=${token}`;
      return records.some(record => record.some(val => val.trim() === expectedRecord));
    }

    if (method === "FILE") {
      const fileUrl = `${parsedUrl.protocol}//${parsedUrl.host}/securescan-verification-${token}.html`;
      const responseText = await fetchWithTimeout(fileUrl, 5000);
      return responseText.includes(token);
    }
  } catch (err) {
    console.error("Verification failed:", err);
  }
  return false;
}

// Helper fetch with timeout
async function fetchWithTimeout(url: string, timeout = 60000): Promise<string> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(id);
    if (!response.ok) return "";
    return await response.text();
  } catch (err) {
    clearTimeout(id);
    return "";
  }
}

// Helper fetch headers only
async function fetchHeadersWithTimeout(url: string, timeout = 10000): Promise<Headers | null> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { method: "GET", signal: controller.signal });
    clearTimeout(id);
    return response.headers;
  } catch (err) {
    clearTimeout(id);
    return null;
  }
}

// Helper fetch with status and headers and text
async function fetchFullWithTimeout(url: string, timeout = 10000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(id);
    return {
      status: response.status,
      headers: response.headers,
      body: await response.text()
    };
  } catch (err) {
    clearTimeout(id);
    return { status: 0, headers: null, body: "" };
  }
}

// 2. Recursive Crawler Engine
export async function crawlWebsite(rootUrl: string, limit = 20): Promise<CrawledPage[]> {
  const visited = new Set<string>();
  const queue: string[] = [rootUrl];
  const pages: CrawledPage[] = [];

  const parsedRoot = new URL(rootUrl);

  while (queue.length > 0 && pages.length < limit) {
    const currentUrl = queue.shift()!;
    if (visited.has(currentUrl)) continue;
    visited.add(currentUrl);

    try {
      const fullRes = await fetchFullWithTimeout(currentUrl, 10000);
      if (fullRes.status !== 200 || !fullRes.body) continue;

      const $ = cheerio.load(fullRes.body);
      const pageForms: CrawledPage["forms"] = [];
      const pageLinks: string[] = [];

      // Extract forms
      $("form").each((_, formElem) => {
        const formAction = $(formElem).attr("action") || "";
        const formMethod = ($(formElem).attr("method") || "GET").toUpperCase();
        const inputs: Array<{ name: string; type: string }> = [];
        let hasCsrfToken = false;

        $(formElem).find("input").each((_, inputElem) => {
          const type = $(inputElem).attr("type") || "text";
          const name = $(inputElem).attr("name") || "";
          inputs.push({ name, type });

          // Basic CSRF token identification
          const lowerName = name.toLowerCase();
          if (
            type === "hidden" &&
            (lowerName.includes("csrf") ||
              lowerName.includes("xsrf") ||
              lowerName.includes("token") ||
              lowerName.includes("authenticity"))
          ) {
            hasCsrfToken = true;
          }
        });

        pageForms.push({
          action: formAction,
          method: formMethod,
          inputs,
          hasCsrfToken
        });
      });

      // Extract links
      $("a[href]").each((_, elem) => {
        const href = $(elem).attr("href")?.trim();
        if (!href) return;

        try {
          const absoluteUrl = new URL(href, currentUrl);
          // Only crawl links on the same host & protocol (http/https only, no file extensions)
          if (
            absoluteUrl.hostname === parsedRoot.hostname &&
            (absoluteUrl.protocol === "http:" || absoluteUrl.protocol === "https:") &&
            !absoluteUrl.pathname.match(/\.(zip|tar|gz|pdf|png|jpg|jpeg|gif|css|js|txt|mp4|exe|csv)$/i)
          ) {
            // Remove hash/fragment
            absoluteUrl.hash = "";
            const sanitizedLink = absoluteUrl.toString();
            if (!visited.has(sanitizedLink) && !queue.includes(sanitizedLink)) {
              pageLinks.push(sanitizedLink);
              queue.push(sanitizedLink);
            }
          }
        } catch (e) {
          // Ignore invalid URLs
        }
      });

      pages.push({
        url: currentUrl,
        forms: pageForms,
        links: pageLinks
      });
    } catch (err) {
      console.error(`Error crawling ${currentUrl}:`, err);
    }
  }

  return pages;
}

// 3. Security Headers Scanner
export function scanHeaders(url: string, headers: Headers | null): FindingItem[] {
  const findings: FindingItem[] = [];
  if (!headers) {
    return [
      {
        category: "Headers",
        severity: "HIGH",
        title: "Could Not Inspect Security Headers",
        description: `The website did not return any headers or connection timed out when scanning security headers.`,
        url,
        remediation: "Verify that the server is online and accepting connections on standard ports."
      }
    ];
  }

  // Check CSP
  if (!headers.has("content-security-policy")) {
    findings.push({
      category: "Headers",
      severity: "HIGH",
      title: "Missing Content Security Policy (CSP)",
      description: "Content Security Policy (CSP) is an effective defense against Cross-Site Scripting (XSS) and data injection attacks.",
      url,
      remediation: "Configure the 'Content-Security-Policy' header on your server to define allowed sources of script, style, and image content."
    });
  }

  // Check HSTS
  if (!headers.has("strict-transport-security")) {
    findings.push({
      category: "Headers",
      severity: "MEDIUM",
      title: "Missing HTTP Strict Transport Security (HSTS)",
      description: "Strict-Transport-Security (HSTS) forces browsers to connect to your website using secure HTTPS only.",
      url,
      remediation: "Add the 'Strict-Transport-Security: max-age=63072000; includeSubDomains; preload' header to your production HTTPS response."
    });
  }

  // Check X-Frame-Options
  if (!headers.has("x-frame-options")) {
    findings.push({
      category: "Headers",
      severity: "MEDIUM",
      title: "Missing X-Frame-Options",
      description: "X-Frame-Options protects your users against Clickjacking attacks by preventing your pages from being loaded inside frames/iframes on third-party sites.",
      url,
      remediation: "Add the 'X-Frame-Options: DENY' or 'X-Frame-Options: SAMEORIGIN' header to all server responses."
    });
  }

  // Check X-Content-Type-Options
  if (!headers.has("x-content-type-options")) {
    findings.push({
      category: "Headers",
      severity: "LOW",
      title: "Missing X-Content-Type-Options",
      description: "X-Content-Type-Options: nosniff prevents the browser from MIME-sniffing a response away from the declared content-type, blocking script execution in non-script elements.",
      url,
      remediation: "Configure your server to send the 'X-Content-Type-Options: nosniff' header."
    });
  }

  // Check Referrer-Policy
  if (!headers.has("referrer-policy")) {
    findings.push({
      category: "Headers",
      severity: "LOW",
      title: "Missing Referrer-Policy",
      description: "Referrer-Policy determines how much referrer information is passed to other websites when clicking links.",
      url,
      remediation: "Add a secure 'Referrer-Policy: strict-origin-when-cross-origin' or 'no-referrer' header."
    });
  }

  // Check Server version info disclosure
  const serverHeader = headers.get("server") || "";
  const poweredByHeader = headers.get("x-powered-by") || "";
  if (serverHeader.match(/\d/) || poweredByHeader) {
    findings.push({
      category: "Headers",
      severity: "LOW",
      title: "Server Version Information Disclosure",
      description: `The response header discloses server technologies/version numbers: Server: "${serverHeader}", X-Powered-By: "${poweredByHeader}". Attackers can use version information to find matched CVE exploits.`,
      url,
      remediation: "Configure your server to suppress version numbers in the 'Server' header and disable the 'X-Powered-By' header."
    });
  }

  return findings;
}

// 4. SSL/TLS Certificate Scanner
export function scanSSL(urlStr: string): Promise<FindingItem[]> {
  return new Promise((resolve) => {
    const findings: FindingItem[] = [];
    let parsedUrl: URL;

    try {
      parsedUrl = new URL(urlStr);
    } catch (e) {
      return resolve([
        {
          category: "SSL",
          severity: "HIGH",
          title: "Invalid URL Format",
          description: `Cannot parse target URL ${urlStr} to inspect SSL.`,
          url: urlStr,
          remediation: "Please verify that the website URL is fully qualified."
        }
      ]);
    }

    if (parsedUrl.protocol === "http:") {
      findings.push({
        category: "SSL",
        severity: "HIGH",
        title: "Insecure Protocol (HTTP) in Use",
        description: "The website is loaded over unencrypted HTTP. All data transmitted between the client and server is sent in plaintext, vulnerable to interception or modification.",
        url: urlStr,
        remediation: "Install an SSL certificate and redirect all unencrypted HTTP traffic to HTTPS."
      });
      return resolve(findings);
    }

    const hostname = parsedUrl.hostname;
    const port = parsedUrl.port ? parseInt(parsedUrl.port) : 443;

    // Use Node tls module to inspect certificate details
    const socket = tls.connect(
      {
        host: hostname,
        port,
        servername: hostname,
        rejectUnauthorized: false // We want to inspect the cert even if invalid
      },
      () => {
        const cert = socket.getPeerCertificate(true);
        if (!cert || Object.keys(cert).length === 0) {
          findings.push({
            category: "SSL",
            severity: "HIGH",
            title: "No SSL Certificate Found",
            description: `A secure TLS connection was established but the server did not present a valid certificate.`,
            url: urlStr,
            remediation: "Configure a valid SSL/TLS certificate on the web server."
          });
          socket.destroy();
          return resolve(findings);
        }

        const now = Date.now();
        const validTo = Date.parse(cert.valid_to);
        const validFrom = Date.parse(cert.valid_from);

        // Check if certificate is expired or not yet valid
        if (now > validTo) {
          findings.push({
            category: "SSL",
            severity: "CRITICAL",
            title: "SSL Certificate Expired",
            description: `The SSL certificate presented by the server expired on ${cert.valid_to}. Browsers will block access to this site.`,
            url: urlStr,
            remediation: "Renew your SSL/TLS certificate immediately."
          });
        } else if (now < validFrom) {
          findings.push({
            category: "SSL",
            severity: "HIGH",
            title: "SSL Certificate Not Yet Active",
            description: `The SSL certificate validity period begins on ${cert.valid_from}, which is in the future.`,
            url: urlStr,
            remediation: "Ensure your server system time is synchronized and configure a valid, active certificate."
          });
        } else {
          // Check expiration warning (expiring in less than 30 days)
          const daysRemaining = (validTo - now) / (1000 * 60 * 60 * 24);
          if (daysRemaining < 30) {
            findings.push({
              category: "SSL",
              severity: "MEDIUM",
              title: `SSL Certificate Expiring Soon`,
              description: `The SSL certificate will expire in ${Math.round(daysRemaining)} days (${cert.valid_to}).`,
              url: urlStr,
              remediation: "Renew the SSL/TLS certificate before it expires to prevent downtime."
            });
          }
        }

        // Verify Certificate Authority trust chain
        const authorized = socket.authorized;
        if (!authorized) {
          findings.push({
            category: "SSL",
            severity: "HIGH",
            title: "Self-Signed or Untrusted SSL Certificate Chain",
            description: `The SSL certificate is self-signed or the issuer CA is not trusted by the client. Error: "${socket.authorizationError}".`,
            url: urlStr,
            remediation: "Obtain a free SSL certificate from Let's Encrypt or purchase one from a recognized Certificate Authority (CA)."
          });
        }

        // Check weak signature algorithm (SHA1)
        const sigAlg = (cert as any).sigalg || "";
        if (sigAlg.toLowerCase().includes("sha1")) {
          findings.push({
            category: "SSL",
            severity: "MEDIUM",
            title: "Weak SSL Signature Algorithm (SHA-1)",
            description: `The certificate uses SHA-1 signature algorithm (${sigAlg}), which is cryptographically weak and deprecated.`,
            url: urlStr,
            remediation: "Generate a new Certificate Signing Request (CSR) utilizing a secure algorithm like SHA-256."
          });
        }

        socket.destroy();
        resolve(findings);
      }
    );

    socket.on("error", (err) => {
      findings.push({
        category: "SSL",
        severity: "HIGH",
        title: "SSL/TLS Handshake Connection Failed",
        description: `Failed to complete TLS handshake on port ${port}. Details: "${err.message}".`,
        url: urlStr,
        remediation: "Ensure that port 443 is open and that the web server is correctly configured for SSL connections."
      });
      resolve(findings);
    });
  });
}

// 5. Sensitive File Exposure Detector
export async function scanExposedFiles(baseUrl: string): Promise<FindingItem[]> {
  const findings: FindingItem[] = [];
  const parsedBase = new URL(baseUrl);
  const cleanBase = `${parsedBase.protocol}//${parsedBase.host}${parsedBase.pathname.endsWith("/") ? parsedBase.pathname.slice(0, -1) : parsedBase.pathname}`;

  // Sensitive paths configuration
  const pathsToCheck = [
    { path: "/.env", signature: "DB_", severity: "CRITICAL" as const, title: "Exposed .env Configuration File", desc: "Your environmental environment variables file (.env) is publicly accessible. This file contains secrets like database passwords, API keys, and private configuration data." },
    { path: "/.env.local", signature: "PORT=", severity: "CRITICAL" as const, title: "Exposed .env.local Configuration File", desc: "A local environmental variables file is publicly accessible, leaking configuration secrets." },
    { path: "/.git/config", signature: "[core]", severity: "CRITICAL" as const, title: "Exposed Git Configuration Folder", desc: "The repository's internal Git folder (/.git/config) is exposed. This leaks the source code structure, commit history, and potential remote repository URLs/credentials." },
    { path: "/.git/HEAD", signature: "ref:", severity: "CRITICAL" as const, title: "Exposed Git HEAD Reference", desc: "The /.git/HEAD file is publicly exposed, indicating that your entire version control history might be accessible to attackers." },
    { path: "/backup.sql", signature: "INSERT INTO", severity: "HIGH" as const, title: "Exposed MySQL Database Backup File", desc: "A database sql backup file (/backup.sql) was found publicly exposed. This gives attackers absolute access to your raw database tables and client records." },
    { path: "/db.sql", signature: "CREATE TABLE", severity: "HIGH" as const, title: "Exposed Database Schema File", desc: "A database schema backup file (/db.sql) is publicly exposed." },
    { path: "/backup.zip", signature: "PK", severity: "HIGH" as const, title: "Exposed ZIP Backup Archive", desc: "A backup archive file (/backup.zip) is publicly exposed. This likely contains old server logs, codebase archives, or private media files." },
    { path: "/wp-config.php.bak", signature: "DB_NAME", severity: "CRITICAL" as const, title: "Exposed WordPress Config Backup File", desc: "A backup of your WordPress configuration (/wp-config.php.bak) is publicly exposed, leaking active database credentials." },
    { path: "/docker-compose.yml", signature: "services:", severity: "HIGH" as const, title: "Exposed Docker Compose Configuration File", desc: "Your Docker architecture file (/docker-compose.yml) is exposed, leaking environment variables and internal microservice structures." }
  ];

  for (const item of pathsToCheck) {
    try {
      const targetUrl = `${cleanBase}${item.path}`;
      const res = await fetchFullWithTimeout(targetUrl, 5000);
      
      // Confirm that the status is 200 and matches the signature (avoiding generic 404 custom pages that return 200 OK)
      if (res.status === 200 && res.body && res.body.includes(item.signature)) {
        findings.push({
          category: "SensitiveFiles",
          severity: item.severity,
          title: item.title,
          description: `${item.desc} Found at ${targetUrl}.`,
          url: targetUrl,
          remediation: `Restructure public root access, modify your server config (nginx.conf, .htaccess, next.config.js) to return 403 Forbidden for this path, or delete the file from the public directory immediately.`
        });
      }
    } catch (err) {
      // Ignore network timeouts
    }
  }

  return findings;
}

// 6. Vulnerabilities Scanner (CSRF, XSS reflection, Directory listing)
export async function scanVulnerabilities(crawledPages: CrawledPage[]): Promise<FindingItem[]> {
  const findings: FindingItem[] = [];

  for (const page of crawledPages) {
    // A. Check for POST forms without CSRF tokens
    for (const form of page.forms) {
      if (form.method === "POST" && !form.hasCsrfToken) {
        findings.push({
          category: "Vulnerabilities",
          severity: "HIGH",
          title: "Missing CSRF Protection in POST Form",
          description: `A POST form targeting "${form.action}" was found on page ${page.url} which does not contain a hidden CSRF token input. This allows Cross-Site Request Forgery attacks, enabling unauthorized transactions or actions.`,
          url: page.url,
          remediation: "Ensure your web framework's CSRF token utility is enabled and injected as a hidden field in all POST forms."
        });
      }
    }

    // B. Check for Open Directory Listing
    try {
      const res = await fetchFullWithTimeout(page.url, 5000);
      if (res.status === 200 && res.body) {
        const bodyLower = res.body.toLowerCase();
        if (
          bodyLower.includes("index of /") ||
          bodyLower.includes("parent directory") ||
          (bodyLower.includes("directory listing") && bodyLower.includes("size"))
        ) {
          findings.push({
            category: "Vulnerabilities",
            severity: "MEDIUM",
            title: "Directory Listing Exposed",
            description: `The directory path "${page.url}" displays a standard file index listing. Attackers can use this to map asset structures, find unlinked assets, and inspect server directories.`,
            url: page.url,
            remediation: "Turn off directory indexes on your web server configuration (e.g., 'Options -Indexes' in Apache, or remove autoindex in Nginx)."
          });
        }
      }
    } catch (e) {
      // Ignore connection issues
    }
  }

  // C. Passive query parameters reflection check (Potential XSS)
  // Check if pages contain URL query strings that reflect directly in their HTML body
  for (const page of crawledPages) {
    try {
      const url = new URL(page.url);
      if (url.searchParams.size > 0) {
        // If there are search parameters, let's see if we can check for reflections
        const res = await fetchFullWithTimeout(page.url, 5000);
        if (res.status === 200 && res.body) {
          for (const [key, val] of url.searchParams.entries()) {
            if (val && val.length > 2 && res.body.includes(val)) {
              // Passive warning
              findings.push({
                category: "Vulnerabilities",
                severity: "MEDIUM",
                title: "Reflected URL Parameter (Potential XSS)",
                description: `The value of the URL parameter "${key}" ("${val}") is reflected directly inside the response HTML on page ${page.url}. If input sanitization or output escaping is missing, this is vulnerable to Reflected Cross-Site Scripting (XSS).`,
                url: page.url,
                remediation: "Implement robust HTML entity encoding on all reflected input parameters prior to printing them into the DOM."
              });
              break; // Prevent spamming findings for the same page
            }
          }
        }
      }
    } catch (e) {
      // Ignore invalid URLs or query parsing errors
    }
  }

  return findings;
}

// 7. Core scoring algorithm
export function generateScore(findings: FindingItem[]): number {
  let score = 100;

  // Deduct points based on the severity of issues found
  findings.forEach((finding) => {
    switch (finding.severity) {
      case "CRITICAL":
        score -= 25;
        break;
      case "HIGH":
        score -= 15;
        break;
      case "MEDIUM":
        score -= 8;
        break;
      case "LOW":
        score -= 3;
        break;
    }
  });

  // Ensure score stays between 0 and 100
  return Math.max(0, Math.min(100, score));
}

// 8. Integrator: Main scan orchestrator
export async function runFullScan(urlStr: string, limit = 20, updateCallback?: (status: string) => void): Promise<ScanResult> {
  const findings: FindingItem[] = [];

  // Standardize URL
  let targetUrl = urlStr.trim();
  if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
    targetUrl = "https://" + targetUrl;
  }

  // Step 1: Network check & SSL
  updateCallback?.("Checking SSL/TLS Configuration...");
  const sslFindings = await scanSSL(targetUrl);
  findings.push(...sslFindings);

  // Step 2: Fetch headers
  updateCallback?.("Inspecting Security Headers...");
  const headers = await fetchHeadersWithTimeout(targetUrl, 10000);
  const headerFindings = scanHeaders(targetUrl, headers);
  findings.push(...headerFindings);

  // Step 3: Probing sensitive files
  updateCallback?.("Checking for exposed credentials and configuration files...");
  const fileFindings = await scanExposedFiles(targetUrl);
  findings.push(...fileFindings);

  // Step 4: Crawling
  updateCallback?.("Crawling website to map page hierarchy and forms...");
  const crawledPages = await crawlWebsite(targetUrl, limit);

  // Step 5: Vulnerability scanning
  updateCallback?.(`Scanning ${crawledPages.length} crawled pages for vulnerabilities...`);
  const vulnerabilityFindings = await scanVulnerabilities(crawledPages);
  findings.push(...vulnerabilityFindings);

  // Calculate score
  const score = generateScore(findings);
  
  updateCallback?.("Scan completed successfully!");

  return {
    score,
    findings,
    pagesCrawled: crawledPages.length
  };
}
