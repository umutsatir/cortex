import { PriorityIcon } from '../../ui/icons';
import { PRIORITY_COLOR } from '../../../lib/colors';
import type { Priority } from '../../../types';

interface Props {
  priority: Priority | null;
  strokeWidth: string;
}

/** The small priority flag on a task card; an empty outline when it has none. */
export function PriorityFlag({ priority, strokeWidth }: Props) {
  const color = priority ? PRIORITY_COLOR[priority] : null;
  return (
    <PriorityIcon
      width={9}
      height={11}
      fill={color ?? 'none'}
      stroke={color ?? 'var(--border-strong)'}
      strokeWidth={strokeWidth}
    />
  );
}
