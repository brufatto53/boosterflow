module.exports = {
  apps: [
    {
      name: 'boosterflow-server',
      script: 'dist-server/server/src/index.js',
      cwd: './',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '300M',
      env: {
        NODE_ENV: 'production',
        PORT: 3001,
        DATA_DIR: './data'
      }
    }
  ]
};
