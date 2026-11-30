// SVG icons used in more than one place. Each keeps its own viewBox and stroke, so `size`
// only changes the rendered box; call sites pass what used to differ between the copies.
import type { CSSProperties } from 'react';

interface IconProps {
  size?: number;
  className?: string;
  style?: CSSProperties;
}

export function Chevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
      <path
        d={dir === 'left' ? 'M7.5 2.5L4 6l3.5 3.5' : 'M4.5 2.5L8 6l-3.5 3.5'}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** × for close / dismiss / remove. */
export function CloseIcon({ size = 12 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="none">
      <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** Small check mark inside completion circles. */
export function CheckIcon({
  size = 8,
  color,
  strokeWidth = 1.5,
  className,
}: IconProps & { color: string; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 8 8" fill="none" className={className}>
      <path
        d="M1.5 4L3.5 6L6.5 2"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** + in front of task inputs. */
export function PlusIcon({ size = 14, strokeWidth, className, style }: IconProps & { strokeWidth: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" className={className} style={style}>
      <path d="M7 2v10M2 7h10" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

/** Clear-all action of the timebox and the matrix. */
export function EraserIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
      <path
        d="M9.2 2.8l4 4a1 1 0 010 1.4L8 13.4H4.6L2.8 11.6a1 1 0 010-1.4l5-5 1.4-2.4z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M6 6.6l4.4 4.4M8 13.4h5.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

/** Circular arrow for refresh / sync. */
export function RefreshIcon({ size = 12, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="none" className={className}>
      <path d="M10.5 6A4.5 4.5 0 1 1 9 2.6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M9.5 1v2.2H7.3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Clock face for time estimates and planning. */
export function ClockIcon({ size = 14 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none">
      <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2" />
      <path d="M7 4v3l2 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

/** Two arrows in a loop for recurring tasks. */
export function RepeatIcon({ size = 10, strokeWidth }: IconProps & { strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 10 10" fill="none">
      <path
        d="M8.5 4A3.6 3.6 0 0 0 2 3M1.5 6A3.6 3.6 0 0 0 8 7"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <path
        d="M2 1v2h2M8 9V7H6"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Priority flag (a pennant). Width and height are given separately: the copies aren't square. */
export function PriorityIcon({
  width,
  height,
  fill,
  stroke,
  strokeWidth,
}: {
  width: number;
  height: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number | string;
}) {
  return (
    <svg width={width} height={height} viewBox="0 0 9 11" fill="none">
      <path
        d="M1 10V1l7 4-7 4z"
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin={stroke ? 'round' : undefined}
      />
    </svg>
  );
}
