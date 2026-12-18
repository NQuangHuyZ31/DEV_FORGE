import { describe, expect, it } from 'vitest'
import { parseCronExpression } from '../utils/cronUtils'
import { chmodToOctal, chmodToSymbolic, explainLinuxCommand, octalToChmod } from '../utils/linuxUtils'
import { buildSshConfigSnippet, buildSshCopyIdCommand, buildSshKeygenCommand } from '../utils/sshUtils'

describe('devops-cli utils', () => {
  it('parses valid cron expressions and computes upcoming UTC runs', () => {
    const res = parseCronExpression('*/15 * * * *', 3, new Date('2026-12-16T10:00:00Z'))
    expect(res.valid).toBe(true)
    expect(res.nextRuns).toEqual([
      '2026-12-16 10:15 UTC',
      '2026-12-16 10:30 UTC',
      '2026-12-16 10:45 UTC',
    ])
    expect(parseCronExpression('invalid').valid).toBe(false)
  })

  it('converts between octal and symbolic Linux chmod permissions', () => {
    const state = octalToChmod('750')
    expect(state).not.toBeNull()
    if (state) {
      expect(chmodToOctal(state)).toBe('750')
      expect(chmodToSymbolic(state)).toBe('rwxr-x---')
    }
    expect(octalToChmod('999')).toBeNull()
  })

  it('explains Linux/Docker commands and builds SSH config & keygen snippets', () => {
    const tokens = explainLinuxCommand('chmod -R 755 /var/www')
    expect(tokens[0].explanation).toContain('permissions')
    expect(tokens[2].explanation).toContain('755')
    expect(buildSshKeygenCommand('huy@dev.io', 'ed25519')).toContain('ssh-keygen -t ed25519 -C "huy@dev.io"')
    const snippet = buildSshConfigSnippet({
      alias: 'api',
      hostName: '1.2.3.4',
      user: 'root',
      port: 2222,
      identityFile: '~/.ssh/id_ed25519',
      proxyJump: 'bastion',
      forwardAgent: true,
      serverAliveInterval: 60,
    })
    expect(snippet).toContain('Port 2222')
    expect(snippet).toContain('ProxyJump bastion')
    expect(snippet).toContain('ForwardAgent yes')
    expect(snippet).toContain('ServerAliveInterval 60')
    expect(buildSshCopyIdCommand('ubuntu', '10.0.0.5', 2222, '~/.ssh/id_ed25519')).toBe('ssh-copy-id -i ~/.ssh/id_ed25519.pub -p 2222 ubuntu@10.0.0.5')
    expect(buildSshCopyIdCommand('ubuntu', '10.0.0.5', 22, '~/.ssh/id_ed25519')).toBe('ssh-copy-id -i ~/.ssh/id_ed25519.pub ubuntu@10.0.0.5')
  })
})
