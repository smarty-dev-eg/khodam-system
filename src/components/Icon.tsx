/**
 * مجموعة أيقونات النظام — SVG مرسومة بالخطوط (stroke) وبتاخد لونها من currentColor،
 * فبتتلوّن بذهبي/كحلي من الورقة نفسها. مفيش إيموجي في الواجهة: الإيموجي بيتغيّر
 * شكله أو بيبقى مربع فاضي على حسب خط الجهاز.
 *
 * كل وحدة بتستعمل نفس المجموعة: <Icon name="users" size={18} />
 */
import type { CSSProperties } from 'react';

export type IconName =
  | 'home'
  | 'users'
  | 'check'
  | 'book'
  | 'search'
  | 'layers'
  | 'settings'
  | 'menu'
  | 'bell'
  | 'power'
  | 'alert'
  | 'bolt'
  | 'clipboard'
  | 'user'
  | 'tag'
  | 'pencil'
  | 'clock'
  | 'inbox'
  | 'folder'
  | 'lock'
  | 'chart'
  | 'target'
  | 'cross'
  | 'megaphone'
  | 'calendar'
  | 'cap'
  | 'refresh'
  | 'plus'
  | 'waves';

const PATHS: Record<IconName, string[]> = {
  home: ['M3 11.2 12 4l9 7.2V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'],
  users: [
    'M15.5 20v-1.2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20',
    'M9.2 11.2a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2',
    'M16.6 11a3 3 0 1 0 0-6',
    'M21 20v-1.2a3.6 3.6 0 0 0-2.8-3.5',
  ],
  check: ['M20.5 11.2V12a8.5 8.5 0 1 1-5-7.8', 'M21 5.5 12 14.5l-2.7-2.7'],
  book: [
    'M4 5.6A2.6 2.6 0 0 1 6.6 3H11v18H6.6A2.6 2.6 0 0 1 4 18.4z',
    'M20 5.6A2.6 2.6 0 0 0 17.4 3H13v18h4.4A2.6 2.6 0 0 0 20 18.4z',
  ],
  search: ['M10.8 17.1a6.3 6.3 0 1 0 0-12.6 6.3 6.3 0 0 0 0 12.6', 'M15.4 15.4 20 20'],
  layers: ['M12 3.2 20 7.6 12 12 4 7.6z', 'M4 12.2 12 16.6 20 12.2', 'M4 16.6 12 21l8-4.4'],
  settings: [
    'M4 7h5M13 7h7M4 12h9M17 12h3M4 17h3M11 17h9',
    'M11 5v4M15 10v4M9 15v4',
  ],
  menu: ['M4 7h16M4 12h16M4 17h16'],
  bell: ['M6.2 9.4a5.8 5.8 0 0 1 11.6 0c0 3.9 1.4 5.4 2 5.9H4.2c.6-.5 2-2 2-5.9z', 'M10 19a2 2 0 0 0 4 0'],
  power: ['M12 3.2v8.4', 'M7.2 6.6a7.6 7.6 0 1 0 9.6 0'],
  alert: ['M12 3.6 21 19.4H3z', 'M12 9.4v4.2', 'M12 16.6v.1'],
  bolt: ['M13.4 2.5 4.8 14h5.6l-.8 7.5 8.6-11.5h-5.6z'],
  clipboard: ['M8 4.6H6.4A1.4 1.4 0 0 0 5 6v13.4A1.4 1.4 0 0 0 6.4 20.8h11.2A1.4 1.4 0 0 0 19 19.4V6a1.4 1.4 0 0 0-1.4-1.4H16', 'M9 3h6v3.4H9z', 'M8.6 11h6.8M8.6 15h4.4'],
  user: ['M12 11.4a3.9 3.9 0 1 0 0-7.8 3.9 3.9 0 0 0 0 7.8', 'M4.8 20.4v-1a4.4 4.4 0 0 1 4.4-4.4h5.6a4.4 4.4 0 0 1 4.4 4.4v1'],
  tag: ['M3.4 11.4V4.2h7.2l10 10-7.2 7.2z', 'M7.6 7.8v.1'],
  pencil: ['M4 20.2l4.6-1.2L19.4 8.2 15.8 4.6 5 15.4z', 'M14.6 5.8 18.2 9.4'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18', 'M12 7.2V12l3.4 2'],
  inbox: ['M3.4 12.6h4.4l1.8 2.8h4.8l1.8-2.8h4.4', 'M5.6 5.2h12.8l2.2 7.4v5.4a1.6 1.6 0 0 1-1.6 1.6H5a1.6 1.6 0 0 1-1.6-1.6v-5.4z'],
  folder: ['M3.4 7.2A2.2 2.2 0 0 1 5.6 5h3.6l2 2.2h7.2a2.2 2.2 0 0 1 2.2 2.2v8a2.2 2.2 0 0 1-2.2 2.2H5.6a2.2 2.2 0 0 1-2.2-2.2z'],
  lock: ['M5.4 10.6h13.2v9.2H5.4z', 'M8.4 10.6V7.8a3.6 3.6 0 0 1 7.2 0v2.8'],
  chart: ['M4 20.4h16', 'M7.4 20.4v-6M12 20.4V7.6M16.6 20.4v-9'],
  target: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18', 'M12 16.6a4.6 4.6 0 1 0 0-9.2 4.6 4.6 0 0 0 0 9.2', 'M12 13.2a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4'],
  cross: ['M12 3v18', 'M6.4 8.6h11.2', 'M12 3a1.1 1.1 0 1 0 0-.1M6.4 8.6a1.1 1.1 0 1 0 0-.1M17.6 8.6a1.1 1.1 0 1 0 0-.1'],
  megaphone: ['M3.4 10.4v3.2l3.4 1v-5.2z', 'M6.8 9.4 17.6 5v14L6.8 14.6z', 'M9.6 15.4v4.2h3.2'],
  calendar: ['M4.4 6.6h15.2v13H4.4z', 'M4.4 11h15.2', 'M8.6 3.6v3.4M15.4 3.6v3.4'],
  cap: ['M2.8 9 12 5l9.2 4-9.2 4z', 'M6.8 11.2v4.2c0 1.6 10.4 1.6 10.4 0v-4.2', 'M21.2 9v5.4'],
  refresh: ['M20 12a8 8 0 1 1-2.6-5.9', 'M20 4v4.6h-4.6'],
  plus: ['M12 5v14M5 12h14'],
  waves: ['M3 12c1.8-2.6 3.6-2.6 5.4 0s3.6 2.6 5.4 0 3.6-2.6 5.4 0', 'M3 16.6c1.8-2.6 3.6-2.6 5.4 0s3.6 2.6 5.4 0 3.6-2.6 5.4 0'],
};

export default function Icon({
  name,
  size = 18,
  className = '',
  strokeWidth = 1.7,
  style,
  title,
}: {
  name: IconName;
  size?: number;
  className?: string;
  strokeWidth?: number;
  style?: CSSProperties;
  title?: string;
}) {
  return (
    <svg
      className={`ic ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : 'presentation'}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      style={style}
    >
      {PATHS[name].map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}
