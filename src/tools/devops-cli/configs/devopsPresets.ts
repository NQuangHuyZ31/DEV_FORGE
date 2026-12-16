export const CRON_PRESETS = [
  { label: 'Every Minute', expr: '* * * * *' },
  { label: 'Every 5 Min', expr: '*/5 * * * *' },
  { label: 'Hourly', expr: '0 * * * *' },
  { label: 'Daily 9 AM', expr: '0 9 * * *' },
  { label: 'Weekdays 9 AM', expr: '0 9 * * 1-5' },
  { label: 'Weekly Sun', expr: '0 0 * * 0' },
  { label: 'Monthly 1st', expr: '0 0 1 * *' },
]

export const CHMOD_PRESETS = [
  { label: '755 (Executable / Dir)', octal: '755' },
  { label: '644 (Standard File)', octal: '644' },
  { label: '600 (SSH Private Key)', octal: '600' },
  { label: '700 (Private Dir)', octal: '700' },
  { label: '775 (Group Writable)', octal: '775' },
]

export const SAMPLE_LINUX_COMMANDS = [
  'docker compose up -d --build',
  'tar -czvf backup.tar.gz ./app',
  'chmod -R 755 /var/www/html',
  'rsync -avz ./dist user@server:/var/www',
  'find /var/log -name "*.log" -mtime +7',
]

export const COMMAND_DICTIONARY: Record<string, string> = {
  docker: 'Container runtime & management CLI',
  compose: 'Multi-container Docker Compose orchestration',
  up: 'Create and start containers',
  '-d': 'Detached mode (run in background)',
  '--build': 'Rebuild images before starting containers',
  tar: 'Archive & compress files into a tarball',
  '-czvf': 'Create (-c) gzip (-z) verbose (-v) archive file (-f)',
  '-xzvf': 'Extract (-x) gzip (-z) verbose (-v) archive file (-f)',
  chmod: 'Change file or directory access permissions',
  '-R': 'Apply recursively to subdirectories and files',
  chown: 'Change file owner and group',
  rsync: 'Fast incremental file & directory sync',
  '-avz': 'Archive (-a), verbose (-v), compress during transfer (-z)',
  find: 'Search for files in a directory hierarchy',
  '-name': 'Match filename pattern',
  '-mtime': 'Filter by modification time (days)',
  grep: 'Search text using patterns',
  '-rn': 'Recursive (-r) with line numbers (-n)',
  systemctl: 'Control systemd services and daemons',
  restart: 'Stop and start the specified service',
  status: 'Show runtime status and recent logs',
  curl: 'Transfer data from or to a server',
  '-X': 'Specify HTTP request method (GET, POST, etc.)',
  '-H': 'Pass custom HTTP header',
  ssh: 'OpenSSH remote login client',
  '-i': 'Identity (private key) file path',
}
