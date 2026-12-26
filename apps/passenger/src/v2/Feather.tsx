import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type FeatherName =
  | 'arrow-left'
  | 'book-open'
  | 'briefcase'
  | 'calendar'
  | 'check'
  | 'check-circle'
  | 'chevron-down'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-up'
  | 'credit-card'
  | 'crosshair'
  | 'edit-2'
  | 'flag'
  | 'help-circle'
  | 'lock'
  | 'mail'
  | 'map-pin'
  | 'monitor'
  | 'navigation'
  | 'plus'
  | 'search'
  | 'settings'
  | 'shield'
  | 'smartphone'
  | 'star'
  | 'tag'
  | 'user'
  | 'users'
  | 'x';

/**
 * Slim, minimal line-style icons (Lucide proportions, 1.35px stroke)
 * designed to pair cleanly with DROP's lightweight typography.
 */
export function Feather({
  name,
  size = 18,
  color = '#101010',
  strokeWidth = 1.35,
}: {
  name: FeatherName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const common = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {name === 'arrow-left' ? <Path d="M19 12H5M12 19l-7-7 7-7" {...common} /> : null}
      {name === 'book-open' ? (
        <Path
          d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"
          {...common}
        />
      ) : null}
      {name === 'briefcase' ? (
        <>
          <Rect x={2} y={7} width={20} height={14} rx={2} {...common} />
          <Path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" {...common} />
        </>
      ) : null}
      {name === 'calendar' ? (
        <>
          <Rect x={3} y={4} width={18} height={18} rx={2} {...common} />
          <Path d="M16 2v4M8 2v4M3 10h18" {...common} />
        </>
      ) : null}
      {name === 'check' ? <Path d="M20 6L9 17l-5-5" {...common} /> : null}
      {name === 'check-circle' ? (
        <>
          <Path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" {...common} />
          <Path d="M22 4L12 14.01l-3-3" {...common} />
        </>
      ) : null}
      {name === 'chevron-down' ? <Path d="M6 9l6 6 6-6" {...common} /> : null}
      {name === 'chevron-left' ? <Path d="M15 18l-6-6 6-6" {...common} /> : null}
      {name === 'chevron-right' ? <Path d="M9 18l6-6-6-6" {...common} /> : null}
      {name === 'chevron-up' ? <Path d="M18 15l-6-6-6 6" {...common} /> : null}
      {name === 'credit-card' ? (
        <>
          <Rect x={2} y={5} width={20} height={14} rx={2} {...common} />
          <Path d="M2 10h20" {...common} />
        </>
      ) : null}
      {name === 'crosshair' ? (
        <>
          <Circle cx={12} cy={12} r={8} {...common} />
          <Path d="M22 12h-4M6 12H2M12 6V2M12 22v-4" {...common} />
        </>
      ) : null}
      {name === 'edit-2' ? (
        <Path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" {...common} />
      ) : null}
      {name === 'flag' ? (
        <Path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7" {...common} />
      ) : null}
      {name === 'help-circle' ? (
        <>
          <Circle cx={12} cy={12} r={10} {...common} />
          <Path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01" {...common} />
        </>
      ) : null}
      {name === 'lock' ? (
        <>
          <Rect x={3} y={11} width={18} height={11} rx={2} {...common} />
          <Path d="M7 11V7a5 5 0 0 1 10 0v4" {...common} />
        </>
      ) : null}
      {name === 'mail' ? (
        <>
          <Rect x={2} y={4} width={20} height={16} rx={2} {...common} />
          <Path d="M22 7l-10 7L2 7" {...common} />
        </>
      ) : null}
      {name === 'map-pin' ? (
        <>
          <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" {...common} />
          <Circle cx={12} cy={10} r={3} {...common} />
        </>
      ) : null}
      {name === 'monitor' ? (
        <>
          <Rect x={2} y={3} width={20} height={14} rx={2} {...common} />
          <Path d="M8 21h8M12 17v4" {...common} />
        </>
      ) : null}
      {name === 'navigation' ? (
        <Path d="M3 11l19-9-9 19-2-8-8-2z" {...common} />
      ) : null}
      {name === 'plus' ? <Path d="M12 5v14M5 12h14" {...common} /> : null}
      {name === 'search' ? (
        <>
          <Circle cx={11} cy={11} r={8} {...common} />
          <Path d="M21 21l-4.35-4.35" {...common} />
        </>
      ) : null}
      {name === 'settings' ? (
        <>
          <Circle cx={12} cy={12} r={3} {...common} />
          <Path
            d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
            {...common}
          />
        </>
      ) : null}
      {name === 'shield' ? (
        <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" {...common} />
      ) : null}
      {name === 'smartphone' ? (
        <>
          <Rect x={5} y={2} width={14} height={20} rx={2} {...common} />
          <Path d="M12 18h.01" {...common} />
        </>
      ) : null}
      {name === 'star' ? (
        <Path
          d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
          {...common}
        />
      ) : null}
      {name === 'tag' ? (
        <>
          <Path
            d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"
            {...common}
          />
          <Path d="M7 7h.01" {...common} />
        </>
      ) : null}
      {name === 'user' ? (
        <>
          <Path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" {...common} />
          <Circle cx={12} cy={7} r={4} {...common} />
        </>
      ) : null}
      {name === 'users' ? (
        <>
          <Path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" {...common} />
          <Circle cx={9} cy={7} r={4} {...common} />
          <Path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" {...common} />
        </>
      ) : null}
      {name === 'x' ? <Path d="M18 6L6 18M6 6l12 12" {...common} /> : null}
    </Svg>
  );
}

/**
 * Slim, minimal account-add icon matching the user's reference:
 * circular head, open left shoulder arc, and clean bottom-right plus.
 */
export function AddAccountIcon({
  size = 34,
  color = '#101010',
  strokeWidth = 1.45,
}: {
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={7.2} r={4.2} stroke={color} strokeWidth={strokeWidth} />
      <Path
        d="M3.5 20.5C3.5 16.4 7.3 13.6 12 13.6C13.3 13.6 14.5 13.85 15.6 14.3"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <Path
        d="M18 15.2V21M15.1 18.1H20.9"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </Svg>
  );
}
