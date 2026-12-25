// Multi-core Production Cluster Server for Khmer Animator AI Studio.
// Scales cleanly across ALL CPU cores for 100+ local Chrome tabs and thousands of concurrent internet users,
// plus spawns 1 dedicated background job worker (`worker-jobs.js`) so heavy TTS/export tasks never block HTTP workers.
// Usage: node cluster-server.js   (or start-cluster.bat / pm2 start ecosystem.config.cjs)
import cluster from 'node:cluster';
import os from 'node:os';
import { fork } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const workers = Math.max(1, Number(process.env.WEB_CONCURRENCY) || Math.min(os.cpus().length, 8));
const startJobWorker = process.env.JOB_WORKER !== '0';

if (cluster.isPrimary) {
  console.log(`[cluster] Primary PID ${process.pid} starting ${workers} HTTP worker(s)${startJobWorker ? ' + 1 job worker' : ''} on ${process.env.HOST || '127.0.0.1'}:${process.env.PORT || 4173}`);
  let shuttingDown = false;
  let jobProc = null;

  const spawnJobWorker = () => {
    if (!startJobWorker || shuttingDown) return;
    jobProc = fork(path.join(ROOT, 'worker-jobs.js'), [], {
      env: { ...process.env, KAS_JOB_WORKER_PROC: '1' },
      stdio: 'inherit',
    });
    jobProc.on('exit', (code, signal) => {
      if (shuttingDown) return;
      console.warn(`[cluster] Job worker exited (${signal || code}); restarting in 1s...`);
      setTimeout(spawnJobWorker, 1000).unref?.();
    });
  };

  for (let i = 0; i < workers; i++) cluster.fork();
  spawnJobWorker();

  cluster.on('exit', (worker, code, signal) => {
    if (shuttingDown) return;
    console.warn(`[cluster] Worker ${worker.process.pid} exited (${signal || code}); restarting...`);
    cluster.fork();
  });

  const stopAll = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log('[cluster] Graceful shutdown...');
    for (const w of Object.values(cluster.workers)) w?.kill('SIGTERM');
    if (jobProc) jobProc.kill('SIGTERM');
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGINT', stopAll);
  process.on('SIGTERM', stopAll);
} else {
  await import('./server.js');
}
