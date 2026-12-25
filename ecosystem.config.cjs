// PM2 config for deploying Khmer Animator AI Studio on a real internet server.
// Usage: pm2 start ecosystem.config.cjs
module.exports = {
  apps: [
    {
      name: 'khmer-animator-studio',
      script: 'server.js',
      exec_mode: 'cluster',
      instances: 'max',
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        HOST: '0.0.0.0',
        PORT: 4173,
        ALLOW_REMOTE: '1',
        STATIC_CACHE_MB: 256,
        TTS_CONCURRENCY: 12,
        STORY_CONCURRENCY: 6,
      },
    },
  ],
};
