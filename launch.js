import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';

const config = [
  '-c',
  'mcp_servers.motif.command=' + JSON.stringify(process.execPath),
  '-c',
  'mcp_servers.motif.args=' + JSON.stringify([fileURLToPath(new URL('./mcp.js', import.meta.url))]),
];
if (process.argv.includes('--check')) {
  const cli = spawn('codex', [...config, 'mcp', 'get', 'motif'], { stdio: 'inherit' });
  process.exitCode = (await once(cli, 'exit'))[0] ?? 1;
} else {
  process.env.PORT = '0';
  const { server } = await import('./web.js');
  if (!server.listening) await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port;
  spawn('/usr/bin/open', [url]).on('error', () => console.log('Open ' + url + ' in your browser.'));
  if (process.argv.includes('--codex')) {
    console.log(
      'Select a molecule and ask Codex to use the Motif MCP tools. Exit Codex to stop this workspace.',
    );
    const cli = spawn('codex', config, { stdio: 'inherit' });
    cli.on('error', () =>
      console.error('Could not start Codex. The editor remains available until you press Control-C.'),
    );
    cli.on('exit', () => server.close());
  } else console.log('Press Control-C to stop the workspace.');
}
