import { once } from 'node:events';
import { createServer } from 'node:http';
import { extname } from 'node:path';

// Only the in-memory site allowlist is visible from this loopback server.
export async function serve(files, port = 0) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
  const headers = Object.fromEntries(files.get('_headers').trim().split('\n').slice(1).map((line) => {
    const [name, ...rest] = line.trim().split(': ');
    return [name, rest.join(': ')];
  }));
  const server = createServer((req, res) => {
    let path;
    try {
      path = new URL(req.url, 'http://localhost').pathname.slice(1);
    } catch {
      res.writeHead(400);
      return res.end();
    }
    const name = path === '' || path.endsWith('/') ? path + 'index.html' : path;
    if (files.has(name) && types[extname(name)]) {
      res.writeHead(200, { ...headers, 'Content-Type': types[extname(name)] });
      return res.end(files.get(name));
    }
    res.writeHead(404, { ...headers, 'Content-Type': 'text/html' });
    res.end(files.get('404.html'));
  });
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  return server;
}
