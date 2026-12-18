import type { WebServerConfig } from '../types/infra'

function buildNginxHeaders(cfg: WebServerConfig): string[] {
  const lines: string[] = []
  if (cfg.enableSecurityHeaders) {
    lines.push(
      "    add_header X-Frame-Options 'SAMEORIGIN' always;",
      "    add_header X-Content-Type-Options 'nosniff' always;",
      "    add_header Referrer-Policy 'strict-origin-when-cross-origin' always;",
    )
    if (cfg.enableSsl) lines.push("    add_header Strict-Transport-Security 'max-age=31536000; includeSubDomains' always;")
  }
  if (cfg.enableCors) {
    lines.push("    add_header Access-Control-Allow-Origin '*' always;")
    lines.push("    add_header Access-Control-Allow-Methods 'GET, POST, PUT, DELETE, OPTIONS' always;")
  }
  return lines
}

function buildNginxProxyBlock(upstreamPort: number, ws: boolean, indent = '    '): string[] {
  const inner = `${indent}    `
  const block = [
    `${indent}proxy_pass http://127.0.0.1:${upstreamPort};`,
    `${indent}proxy_http_version 1.1;`,
    `${indent}proxy_set_header Host $host;`,
    `${indent}proxy_set_header X-Real-IP $remote_addr;`,
    `${indent}proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`,
    `${indent}proxy_set_header X-Forwarded-Proto $scheme;`,
  ]
  if (ws) {
    block.push(`${indent}proxy_set_header Upgrade $http_upgrade;`, `${indent}proxy_set_header Connection "upgrade";`)
  }
  void inner
  return block
}

export function generateWebServerConfig(cfg: WebServerConfig): string {
  const domain = cfg.domain.trim() || 'example.com'
  const root = cfg.rootPath.trim() || '/var/www/html/dist'
  const apiPrefix = (cfg.apiPrefix?.trim() || '/api').replace(/\/+$/, '')

  if (cfg.kind === 'nginx') {
    const lines: string[] = []
    if (cfg.enableSsl) {
      lines.push('server {', '    listen 80;', `    server_name ${domain};`, '    return 301 https://$host$request_uri;', '}', '')
    }
    lines.push('server {', cfg.enableSsl ? '    listen 443 ssl http2;' : '    listen 80;', `    server_name ${domain};`)
    if (cfg.maxBodySizeMb && cfg.maxBodySizeMb > 0) lines.push(`    client_max_body_size ${cfg.maxBodySizeMb}M;`)
    if (cfg.enableSsl) {
      lines.push(`    ssl_certificate /etc/letsencrypt/live/${domain}/fullchain.pem;`)
      lines.push(`    ssl_certificate_key /etc/letsencrypt/live/${domain}/privkey.pem;`)
    }
    if (cfg.enableGzip) {
      lines.push('    gzip on;', '    gzip_types text/plain text/css application/json application/javascript image/svg+xml;')
    }
    lines.push(...buildNginxHeaders(cfg))

    if (cfg.enableStaticCache && (cfg.mode === 'spa' || cfg.mode === 'hybrid')) {
      lines.push('    location ~* \\.(js|css|png|jpg|jpeg|webp|svg|woff2?)$ {', '        expires 1y;', '        add_header Cache-Control "public, immutable";', '    }')
    }

    if (cfg.mode === 'proxy') {
      lines.push('    location / {', ...buildNginxProxyBlock(cfg.upstreamPort, Boolean(cfg.enableWebSocket), '        '), '    }')
    } else if (cfg.mode === 'hybrid') {
      lines.push(`    root ${root};`, '    index index.html;')
      lines.push(`    location ${apiPrefix}/ {`, ...buildNginxProxyBlock(cfg.upstreamPort, Boolean(cfg.enableWebSocket), '        '), '    }')
      lines.push('    location / {', '        try_files $uri $uri/ /index.html;', '    }')
    } else if (cfg.mode === 'spa') {
      lines.push(`    root ${root};`, '    index index.html;', '    location / {', '        try_files $uri $uri/ /index.html;', '    }')
    } else {
      lines.push(`    root ${root};`, '    index index.php index.html;', '    location / {', '        try_files $uri $uri/ /index.php?$query_string;', '    }', '    location ~ \\.php$ {', `        fastcgi_pass 127.0.0.1:${cfg.upstreamPort};`, '        include fastcgi_params;', '        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;', '    }')
    }
    lines.push('}')
    return lines.join('\n')
  }

  const apacheLines = [`<VirtualHost *:${cfg.enableSsl ? 443 : 80}>`, `    ServerName ${domain}`, `    DocumentRoot ${root}`]
  if (cfg.enableSsl) {
    apacheLines.push('    SSLEngine on', `    SSLCertificateFile /etc/letsencrypt/live/${domain}/fullchain.pem`, `    SSLCertificateKeyFile /etc/letsencrypt/live/${domain}/privkey.pem`)
  }
  if (cfg.mode === 'proxy' || cfg.mode === 'hybrid') {
    const path = cfg.mode === 'hybrid' ? apiPrefix : '/'
    apacheLines.push('    ProxyPreserveHost On', `    ProxyPass ${path} http://127.0.0.1:${cfg.upstreamPort}${path}`, `    ProxyPassReverse ${path} http://127.0.0.1:${cfg.upstreamPort}${path}`)
  }
  if (cfg.mode !== 'proxy') {
    apacheLines.push(`    <Directory ${root}>`, '        AllowOverride All', '        Require all granted', '    </Directory>')
  }
  if (cfg.enableSecurityHeaders) apacheLines.push('    Header always set X-Frame-Options "SAMEORIGIN"', '    Header always set X-Content-Type-Options "nosniff"')
  if (cfg.enableCors) apacheLines.push('    Header always set Access-Control-Allow-Origin "*"')
  apacheLines.push('</VirtualHost>')
  return apacheLines.join('\n')
}
