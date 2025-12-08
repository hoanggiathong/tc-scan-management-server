module.exports = {
  apps: [
    {
      name: 'tc-scan-management-server-uat',
      script: './bin/www',
      cwd: './',
      instances: 1,
      exec_mode: 'fork',

      env: {
        NODE_ENV: 'uat',
        PORT: 3110,
      },

      // Logging
      log_file: './logs/uat-combined.log',
      out_file: './logs/uat-out.log',
      error_file: './logs/uat-error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',

      // Auto restart settings
      watch: false,
      ignore_watch: ['node_modules', 'logs'],
      max_memory_restart: '1G',

      // Restart policies
      restart_delay: 1000,
      max_restarts: 5, // Fewer restarts for UAT
      min_uptime: '10s',

      // Advanced settings
      kill_timeout: 5000,
      listen_timeout: 3000,

      // Health check
      health_check_grace_period: 10000,
    },
    {
      name: 'tc-scan-management-server-prod',
      script: './bin/www',
      cwd: './',
      instances: 1,
      exec_mode: 'fork',

      env: {
        NODE_ENV: 'production',
        PORT: 3111,
      },

      // Logging
      log_file: './logs/prod-combined.log',
      out_file: './logs/prod-out.log',
      error_file: './logs/prod-error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',

      // Auto restart settings
      watch: false,
      ignore_watch: ['node_modules', 'logs'],
      max_memory_restart: '2G',

      // Restart policies
      restart_delay: 1000,
      max_restarts: 10,
      min_uptime: '10s',

      // Advanced settings
      kill_timeout: 5000,
      listen_timeout: 3000,

      // Health check
      health_check_grace_period: 10000,
    },
  ],
};
