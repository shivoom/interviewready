import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const input = process.argv[2];
let url;
try {
  url = new URL(input);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error();
  }
  if (['localhost', '127.0.0.1', '[::1]', '0.0.0.0'].includes(url.hostname)) {
    throw new Error();
  }
} catch {
  console.error('Usage: npm run demo:qr -- http://<laptop-wifi-ip>:5173 (or use a hosted HTTPS app URL)');
  process.exit(1);
}

url.searchParams.set('demo', '1');
url.hash = '';
const output = 'outputs/iready-demo-qr.png';
mkdirSync('outputs', { recursive: true });
const result = spawnSync('qrencode', ['-s', '12', '-l', 'M', '-o', output, '--', url.href], {
  stdio: 'inherit',
});
if (result.error?.code === 'ENOENT') {
  console.error('Install qrencode and run this command again.');
  process.exit(1);
}
if (result.error || result.status !== 0) {
  console.error(result.error?.message ?? 'QR generation failed.');
  process.exit(1);
}
console.log(`${output}\n${url.href}`);
