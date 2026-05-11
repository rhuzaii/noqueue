// Tiny inline SVG icons — no external icon library needed
export const Icon = ({ d, size = 18, className = '', strokeWidth = 2 }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size} height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d={d} />
  </svg>
);

// Individual icon components
export const LayoutDashboard = (p) => <Icon {...p} d="M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z" />;
export const Search = (p) => <Icon {...p} d="M21 21l-6-6m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0z" />;
export const BarChart2 = (p) => <Icon {...p} d="M18 20V10M12 20V4M6 20v-6" />;
export const Settings = (p) => <Icon {...p} d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8.7-1a8.4 8.4 0 0 0 .2-2 8.4 8.4 0 0 0-.2-2l-2.8-1.6a7.9 7.9 0 0 0-.7-1.2L17.5 4a9.9 9.9 0 0 0-3.5-1.5L12 5a8 8 0 0 0-2.4 0L7.5 2.5A9.9 9.9 0 0 0 4 4L4.1 7.2a8 8 0 0 0-.7 1.2L.8 10a8.4 8.4 0 0 0-.2 2 8.4 8.4 0 0 0 .2 2l2.6 1.6a8 8 0 0 0 .7 1.2L4 20a9.9 9.9 0 0 0 3.5 1.5L9.6 19a8 8 0 0 0 2.4 0l2.1 2.5A9.9 9.9 0 0 0 17.5 20l-.1-3.2a8 8 0 0 0 .7-1.2z" />;
export const LogOut = (p) => <Icon {...p} d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />;
export const Menu = (p) => <Icon {...p} d="M3 12h18M3 6h18M3 18h18" />;
export const X = (p) => <Icon {...p} d="M18 6 6 18M6 6l12 12" />;
export const Bell = (p) => <Icon {...p} d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" />;
export const Users = (p) => <Icon {...p} d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6m5 10v-2a4 4 0 0 0-3-3.87" />;
export const Clipboard = (p) => <Icon {...p} d="M9 2H5a1 1 0 0 0-1 1v18a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V3a1 1 0 0 0-1-1h-4M9 2a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M9 2h6" />;
export const PlusCircle = (p) => <Icon {...p} d="M12 22c5.52 0 10-4.48 10-10S17.52 2 12 2 2 6.48 2 12s4.48 10 10 10zm0-14v8m-4-4h8" />;
export const MapPin = (p) => <Icon {...p} d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0zm-9-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />;
export const Clock = (p) => <Icon {...p} d="M12 22c5.52 0 10-4.48 10-10S17.52 2 12 2 2 6.48 2 12s4.48 10 10 10zm0-6V12l4-2" />;
export const TrendingUp = (p) => <Icon {...p} d="m22 7-8.5 8.5-5-5L2 17m15-10h5v5" />;
export const CheckSquare = (p) => <Icon {...p} d="m9 11 3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />;
export const Save = (p) => <Icon {...p} d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8" />;
export const UserPlus = (p) => <Icon {...p} d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M8.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM20 8v6m-3-3h6" />;
export const Wifi = (p) => <Icon {...p} d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01" />;
export const WifiOff = (p) => <Icon {...p} d="M1 1l22 22M16.72 11.06A10.94 10.94 0 0 1 19 12.55M5 12.55a10.94 10.94 0 0 1 5.17-2.39M10.71 5.05A16 16 0 0 1 22.56 9M1.42 9a15.91 15.91 0 0 1 4.7-2.88M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01" />;
export const ChevronRight = (p) => <Icon {...p} d="m9 18 6-6-6-6" />;
export const Ticket = (p) => <Icon {...p} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 0 0-2 2v3a2 2 0 0 1 0 4v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3a2 2 0 0 1 0-4V7a2 2 0 0 0-2-2z" />;
export const Trash2 = (p) => <Icon {...p} d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6" />;
export const SkipForward = (p) => <Icon {...p} d="m5 4 10 8L5 20zm14 0v16" />;
export const CheckCircle = (p) => <Icon {...p} d="M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4 12 14.01l-3-3" />;
