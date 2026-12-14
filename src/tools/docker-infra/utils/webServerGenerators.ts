import type { WebServerConfig } from '../types/infra'

export function generateWebServerConfig(cfg: WebServerConfig): string {
  const domain = cfg.domain.trim() || 'example.com'
  const root = cfg.rootPath.trim() || '/var/www/html/dist'

  if (cfg.kind === 'nginx') {
    const lines: string[] = []
    if (cfg.enableSsl) {
      lines.push('server {', '    listen 80;', `    server_name ${domain};`, `    return 301 https://$host$request_uri;`, '}', '')
    }
    lines.push('server {')
    lines.push(cfg.enableSsl ? '    listen 443 ssl http2;' : '    listen 80;')
    lines.push(`    server_name ${domain};`)
    if (cfg.enableSsl) {
      lines.push(`    ssl_certificate /etc/letsencrypt/live/${domain}/fullchain.pem;`)
      lines.push(`    ssl_certificate_key /etc/letsencrypt/live/${domain}/privkey.pem;`)
    }
    if (cfg.enableGzip) {
      lines.push('    gzip on;', '    gzip_types text/plain text/css application/json application/javascript;')
    }
    if (cfg.enableCors) {
      lines.push("    add_header Access-Control-Allow-Origin '*' always;")
      lines.push("    add_header Access-Control-Allow-Methods 'GET, POST, PUT, DELETE, OPTIONS' always;")
    }
    if (cfg.mode === 'proxy') {
      lines.push('    location / {', `        proxy_pass http://127.0.0.1:${cfg.upstreamPort};`, '        proxy_set_header Host $host;', '        proxy_set_header X-Real-IP $remote_addr;', '    }')
    } else if (cfg.mode === 'spa') {
      lines.push(`    root ${root};`, '    index index.html;', '    location / {', '        try_files $uri $uri/ /index.html;', '    }')
    } else {
      lines.push(`    root ${root};`, '    index index.php index.html;', '    location / {', '        try_files $uri $uri/ /index.php?$query_string;', '    }', '    location ~ \\.php$ {', `        fastcgi_pass 127.0.0.1:${cfg.upstreamPort};`, '        include fastcgi_params;', '    }')
    }
    lines.push('}')
    return lines.join('\n')
  }

  const apacheLines = [
    `<VirtualHost *:${cfg.enableSsl ? 443 : 80}>`,
    `    ServerName ${domain}`,
    `    DocumentRoot ${root}`,
  ]
  if (cfg.enableSsl) {
    apacheLines.push('    SSLEngine on', `    SSLCertificateFile /etc/letsencrypt/live/${domain}/fullchain.pem`, `    SSLCertificateKeyFile /etc/letsencrypt/live/${domain}/privkey.pem`)
  }
  if (cfg.mode === 'proxy') {
    apacheLines.push('    ProxyPreserveHost On', `    ProxyPass / http://127.0.0.1:${cfg.upstreamPort}/`, `    ProxyPassReverse / http://127.0.0.1:${cfg.upstreamPort}/`)
  } else {
    apacheLines.push(`    <Directory ${root}>`, '        AllowOverride All', '        Require all granted', '    </Directory>')
  }
  if (cfg.enableCors) apacheLines.push('    Header always set Access-Control-Allow-Origin "*"')
  apacheLines.push('</VirtualHost>')
  return apacheLines.join('\n')
}
