// The domain and the application live in different Cloudflare accounts.
// Use a Pages custom subdomain and a private service binding in the app
// account. Forward the original request so cookies, WebAuthn and API origin
// checks all refer to the public domain. No second copy of the app or DB.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.origin === env.APP_ORIGIN) return env.MOTIF.fetch(request);
    // Keep pages.dev and deployment aliases out of the account flow.
    const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
    if (!['GET', 'HEAD'].includes(request.method) || url.pathname.startsWith('/api/'))
      return new Response(null, { status: 404, headers });
    headers.Location = env.APP_ORIGIN + url.pathname + url.search;
    return new Response(null, { status: 302, headers });
  },
};
