export class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function reply(data, status = 200, cookies = []) {
  const headers = new Headers({
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=UTF-8',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    'Cross-Origin-Resource-Policy': 'same-origin',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  });
  for (const value of cookies) headers.append('Set-Cookie', value);
  return new Response(status === 204 ? null : JSON.stringify(data), { status, headers });
}

export async function readBody(req, limit) {
  if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json' ||
      req.headers.has('content-encoding') || !req.body) throw new Problem(415, 'Expected JSON.');
  const oversized = () => new Problem(413, 'This copy exceeds the online size limit. Use Save copy to keep it on your device.');
  if (Number(req.headers.get('content-length')) > limit) throw oversized();
  const decoder = new TextDecoder(), reader = req.body.getReader();
  let bytes = 0, raw = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((bytes += value.byteLength) > limit) {
      await reader.cancel();
      throw oversized();
    }
    raw += decoder.decode(value, { stream: true });
  }
  let data;
  try { data = JSON.parse(raw + decoder.decode()); } catch {}
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Problem(400, 'Invalid request.');
  return data;
}
