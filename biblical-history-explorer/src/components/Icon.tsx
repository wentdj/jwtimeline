import type { ReactNode, SVGProps } from 'react'

export type IconName =
  | 'home'
  | 'timeline'
  | 'people'
  | 'family'
  | 'book'
  | 'period'
  | 'map'
  | 'prophecy'
  | 'search'
  | 'menu'
  | 'arrow'
  | 'spark'
  | 'compass'
  | 'close'
  | 'zoom-in'
  | 'zoom-out'
  | 'chevron-left'
  | 'chevron-right'

type IconProps = SVGProps<SVGSVGElement> & { name: IconName; size?: number }

const paths: Record<IconName, ReactNode> = {
  home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9" /><path d="M9 20v-6h6v6" /></>,
  timeline: <><path d="M4 7h16M4 17h16" /><circle cx="8" cy="7" r="2.5" /><circle cx="16" cy="17" r="2.5" /><path d="M8 9.5v5M16 9.5v5" /></>,
  people: <><circle cx="9" cy="8" r="3" /><path d="M3.5 20a5.5 5.5 0 0 1 11 0M16 5.5a3 3 0 0 1 0 5.8M17 14a5 5 0 0 1 3.5 4.8" /></>,
  family: <><circle cx="12" cy="5" r="2.5" /><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="M12 7.5v4M6 15.5v-4h12v4" /></>,
  book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" /><path d="M4 5.5v16M8 7h8M8 11h7" /></>,
  period: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2M4 12h2M18 12h2" /></>,
  map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z" /><path d="M9 3v15M15 6v15" /></>,
  prophecy: <><path d="M12 3v18M3 12h18" /><circle cx="12" cy="12" r="8" /><path d="m8.5 12 2.2 2.2 4.8-5" /></>,
  search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  arrow: <><path d="M4 12h15M13 6l6 6-6 6" /></>,
  spark: <><path d="m12 2 1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" /></>,
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.7 8.3-2.1 5.3-5.3 2.1 2.1-5.3z" /></>,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  'zoom-in': <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5M10.8 7.5v6.6M7.5 10.8h6.6" /></>,
  'zoom-out': <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5M7.5 10.8h6.6" /></>,
  'chevron-left': <><path d="m15 18-6-6 6-6" /></>,
  'chevron-right': <><path d="m9 18 6-6-6-6" /></>,
}

export function Icon({ name, size = 20, ...props }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {paths[name]}
    </svg>
  )
}
