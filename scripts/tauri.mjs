// `pnpm tauri …` runs the Tauri CLI. `pnpm tauri dev` adds tauri.dev.conf.json, so the dev
// build is "Cortex Dev" (com.umut.cortex.dev) with its own data folder: its database,
// settings and account never touch the installed Cortex's.
import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
if (args[0] === 'dev' && !args.includes('--config') && !args.includes('-c')) {
  args.push('--config', 'src-tauri/tauri.dev.conf.json');
}
const child = spawn('tauri', args, { stdio: 'inherit', shell: process.platform === 'win32' });
child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 1);
});
