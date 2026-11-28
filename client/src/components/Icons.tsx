type IconName =
  | 'grid'
  | 'book'
  | 'check'
  | 'trend'
  | 'event'
  | 'megaphone'
  | 'bell'
  | 'user'
  | 'school'
  | 'settings'
  | 'search'
  | 'plus'
  | 'close'
  | 'send'
  | 'lock'
  | 'menu'
  | 'alert'
  | 'users'
  | 'chevron'

const paths: Record<IconName, string> = {
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  book: 'M5 5.5A2.5 2.5 0 0 1 7.5 3H20v16H7.5A2.5 2.5 0 0 0 5 21.5zM5 5.5V21',
  check: 'M20 6 9 17l-5-5',
  trend: 'M4 16l5-5 4 4 7-8',
  event: 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  megaphone: 'M4 10v4l10 4V6L4 10zM14 9.5a4 4 0 0 1 0 5',
  bell: 'M6 9a6 6 0 1 1 12 0c0 7 3 7 3 7H3s3 0 3-7M10 19a2 2 0 0 0 4 0',
  user: 'M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4zM5 20a7 7 0 0 1 14 0',
  school: 'M3 10 12 4l9 6-9 6-9-6zM7 12.5V17l5 3 5-3v-4.5',
  settings: 'M12 15.5A3.5 3.5 0 1 0 8.5 12 3.5 3.5 0 0 0 12 15.5zM19.4 15a7.8 7.8 0 0 0 .1-2l2-1.2-2-3.4-2.3.6a8 8 0 0 0-1.7-1L15 5h-4l-.5 2.9a8 8 0 0 0-1.7 1L6.5 8.4l-2 3.4L6.5 13a7.8 7.8 0 0 0 .1 2l-2 1.2 2 3.4 2.3-.6a8 8 0 0 0 1.7 1L11 22h4l.5-2.9a8 8 0 0 0 1.7-1l2.3.6 2-3.4z',
  search: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-3.5-3.5',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  send: 'M4 12 20 5l-6 15-2.5-6.5z',
  lock: 'M8 11V8a4 4 0 0 1 8 0v3M6 11h12v9H6z',
  menu: 'M4 7h16M4 12h16M4 17h16',
  alert: 'M12 9v4M12 17h.01M10.3 4.7 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.7a2 2 0 0 0-3.4 0z',
  users: 'M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM20 20v-1a3.5 3.5 0 0 0-2.5-3.3M16 4.1a3.5 3.5 0 0 1 0 6.8',
  chevron: 'M9 6l6 6-6 6',
}

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}

export type { IconName }
