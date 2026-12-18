export interface SshConfigInput {
  alias: string
  hostName: string
  user: string
  port: number
  identityFile: string
  proxyJump?: string
  forwardAgent?: boolean
  serverAliveInterval?: number
}

export function buildSshConfigSnippet(cfg: SshConfigInput): string {
  const lines = [
    `Host ${cfg.alias.trim() || 'prod-server'}`,
    `  HostName ${cfg.hostName.trim() || '203.0.113.10'}`,
    `  User ${cfg.user.trim() || 'ubuntu'}`,
    `  Port ${cfg.port || 22}`,
    `  IdentityFile ${cfg.identityFile.trim() || '~/.ssh/id_ed25519'}`,
    '  IdentitiesOnly yes',
  ]
  if (cfg.proxyJump?.trim()) {
    lines.push(`  ProxyJump ${cfg.proxyJump.trim()}`)
  }
  if (cfg.forwardAgent) {
    lines.push('  ForwardAgent yes')
  }
  if (cfg.serverAliveInterval && cfg.serverAliveInterval > 0) {
    lines.push(`  ServerAliveInterval ${cfg.serverAliveInterval}`)
    lines.push('  ServerAliveCountMax 3')
  }
  return lines.join('\n')
}

export function buildSshCopyIdCommand(user: string, hostName: string, port: number, identityFile: string): string {
  const pubKey = `${identityFile.trim() || '~/.ssh/id_ed25519'}.pub`
  const portFlag = port && port !== 22 ? `-p ${port} ` : ''
  return `ssh-copy-id -i ${pubKey} ${portFlag}${user.trim() || 'ubuntu'}@${hostName.trim() || '203.0.113.10'}`
}

export function buildSshKeygenCommand(email: string, algo: 'ed25519' | 'rsa'): string {
  const comment = email.trim() || 'dev@devforge.app'
  return algo === 'ed25519'
    ? `ssh-keygen -t ed25519 -C "${comment}" -f ~/.ssh/id_ed25519`
    : `ssh-keygen -t rsa -b 4096 -C "${comment}" -f ~/.ssh/id_rsa`
}

function arrayBufferToPem(buffer: ArrayBuffer, label: 'PUBLIC KEY' | 'PRIVATE KEY'): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  bytes.forEach((b) => { binary += String.fromCharCode(b) })
  const base64 = btoa(binary)
  const lines = base64.match(/.{1,64}/g)?.join('\n') ?? base64
  return `-----BEGIN ${label}-----\n${lines}\n-----END ${label}-----`
}

export async function generateWebCryptoPemKeypair(algo: 'ECDSA' | 'RSA'): Promise<{ publicKey: string; privateKey: string }> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('WebCrypto SubtleCrypto is unavailable in this environment.')
  }
  const params =
    algo === 'ECDSA'
      ? { name: 'ECDSA', namedCurve: 'P-256' }
      : { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }
  const pair = await crypto.subtle.generateKey(params, true, algo === 'ECDSA' ? ['sign', 'verify'] : ['encrypt', 'decrypt'])
  const spki = await crypto.subtle.exportKey('spki', pair.publicKey)
  const pkcs8 = await crypto.subtle.exportKey('pkcs8', pair.privateKey)
  return {
    publicKey: arrayBufferToPem(spki, 'PUBLIC KEY'),
    privateKey: arrayBufferToPem(pkcs8, 'PRIVATE KEY'),
  }
}
