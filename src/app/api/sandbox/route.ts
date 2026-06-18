import { NextResponse } from "next/server";

export async function GET() {
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Index of /uploads</title>
      </head>
      <body className="bg-gray-100 p-8 font-sans">
        <h1 className="text-xl font-bold">Index of /uploads</h1>
        <hr/>
        <pre>
<a href="../">Parent Directory</a>
<a href="backup.sql">backup.sql</a>          18-Jun-2026 08:30    1.4M
<a href="logo.png">logo.png</a>            18-Jun-2026 08:30    45K
        </pre>
        <hr/>

        <div className="mt-8 p-6 bg-white rounded shadow-md max-w-md">
          <h2 className="text-lg font-bold mb-4">Insecure Login Panel</h2>
          <form method="POST" action="/api/sandbox/login" className="space-y-4">
            <div>
              <label className="block text-sm font-semibold">Username</label>
              <input type="text" name="username" className="w-full border p-2 rounded" />
            </div>
            <div>
              <label className="block text-sm font-semibold">Password</label>
              <input type="password" name="password" className="w-full border p-2 rounded" />
            </div>
            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">
              Login
            </button>
          </form>
        </div>
      </body>
    </html>
  `;

  // Return response with intentionally vulnerable response headers
  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Server": "Apache/2.4.41 (Ubuntu) OpenSSL/1.1.1d",
      "X-Powered-By": "PHP/7.4.3",
      // Purposely omit CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy
    }
  });
}
