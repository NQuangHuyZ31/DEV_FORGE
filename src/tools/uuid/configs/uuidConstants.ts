import { v5 as uuidV5 } from 'uuid'

export const UUID_NAMESPACES: Record<'DNS' | 'URL' | 'OID' | 'X500', string> = {
  DNS: uuidV5.DNS,
  URL: uuidV5.URL,
  OID: '6ba7b812-9dad-11d1-80b4-00c04fd430c8',
  X500: '6ba7b814-9dad-11d1-80b4-00c04fd430c8',
}
