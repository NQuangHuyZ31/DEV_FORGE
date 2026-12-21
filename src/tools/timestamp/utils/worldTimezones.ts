import { WORLD_TIMEZONES } from '../configs/worldTimezones'

export interface WorldTimezoneRow {
  zone: string
  label: string
  formatted: string
  offset: string
}

function getZoneOffset(date: Date, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
    }).formatToParts(date)
    return parts.find((p) => p.type === 'timeZoneName')?.value ?? ''
  } catch {
    return ''
  }
}

export function formatWorldTimezones(date: Date): WorldTimezoneRow[] {
  return WORLD_TIMEZONES.map(({ zone, label }) => {
    let formatted = date.toISOString()
    try {
      formatted = new Intl.DateTimeFormat('en-GB', {
        timeZone: zone,
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(date)
    } catch {
      // Keep ISO fallback if environment lacks tzdata
    }

    return {
      zone,
      label,
      formatted,
      offset: getZoneOffset(date, zone),
    }
  })
}
