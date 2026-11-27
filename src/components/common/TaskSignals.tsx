import React from 'react';
import {
  AlertTriangle,
  CircleDot,
  Flag,
  Flame,
  Gauge,
  Leaf,
  Mountain,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { EnergyLevel, FocusLevel, RiskLevel, TaskPriority } from '../../types';

export type TaskDifficultyLevel = 'Easy' | 'Moderate' | 'Hard' | 'Difficult';

/**
 * Derives readable task difficulty from existing Energy & Focus requirements
 * without altering any underlying priority or scheduling logic.
 */
export function getTaskDifficulty(
  energy: EnergyLevel,
  focus: FocusLevel
): TaskDifficultyLevel {
  const rank = (lvl: EnergyLevel | FocusLevel) =>
    lvl === 'Low' ? 1 : lvl === 'Medium' ? 2 : 3;
  const total = rank(energy) + rank(focus);
  if (total <= 2) return 'Easy';
  if (total <= 4) return 'Moderate';
  if (total === 5) return 'Hard';
  return 'Difficult';
}

const DIFFICULTY_META: Record<
  TaskDifficultyLevel,
  {
    className: string;
    bars: number;
    icon: typeof Leaf;
    description: string;
  }
> = {
  Easy: {
    className: 'badge-difficulty-easy',
    bars: 1,
    icon: Leaf,
    description: 'Low energy & low focus demand',
  },
  Moderate: {
    className: 'badge-difficulty-moderate',
    bars: 2,
    icon: Gauge,
    description: 'Balanced effort & steady focus',
  },
  Hard: {
    className: 'badge-difficulty-hard',
    bars: 3,
    icon: TrendingUp,
    description: 'Elevated cognitive or energy load',
  },
  Difficult: {
    className: 'badge-difficulty-difficult',
    bars: 4,
    icon: Mountain,
    description: 'High energy & deep focus required',
  },
};

export const DifficultyBadge: React.FC<{
  energy: EnergyLevel;
  focus: FocusLevel;
  compact?: boolean;
}> = ({ energy, focus, compact = false }) => {
  const level = getTaskDifficulty(energy, focus);
  const meta = DIFFICULTY_META[level];
  const Icon = meta.icon;

  return (
    <span
      className={`badge ${meta.className}`}
      title={`Difficulty: ${level} (${energy} Energy, ${focus} Focus) — ${meta.description}`}
    >
      <Icon size={11} aria-hidden="true" />
      <span>{level}</span>
      {!compact && (
        <span
          aria-hidden="true"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '2px',
            marginLeft: '1px',
          }}
        >
          {[1, 2, 3, 4].map((step) => (
            <span
              key={step}
              style={{
                width: '3px',
                height: `${5 + step * 1.5}px`,
                borderRadius: '1px',
                background: 'currentColor',
                opacity: step <= meta.bars ? 0.95 : 0.25,
              }}
            />
          ))}
        </span>
      )}
    </span>
  );
};

export const PriorityBadge: React.FC<{
  priority: TaskPriority;
  showSuffix?: boolean;
}> = ({ priority, showSuffix = false }) => {
  const lower = priority.toLowerCase();
  const Icon = priority === 'Urgent' ? Flame : Flag;

  return (
    <span
      className={`badge badge-priority badge-priority-${lower}`}
      title={`Original Priority: ${priority}`}
    >
      <Icon size={11} aria-hidden="true" />
      <span>
        {priority}
        {showSuffix ? ' Priority' : ''}
      </span>
    </span>
  );
};

export const RiskBadge: React.FC<{
  level: RiskLevel;
  riskScore: number;
  isOverdue?: boolean;
  factors?: string[];
}> = ({ level, riskScore, isOverdue = false, factors = [] }) => {
  const Icon =
    level === 'Critical' || isOverdue
      ? ShieldAlert
      : level === 'High'
        ? AlertTriangle
        : CircleDot;

  return (
    <span
      className={`badge badge-risk-${level.toLowerCase()}`}
      title={`Deadline Risk: ${level} (${riskScore}/100)${factors.length ? ` — ${factors.join('; ')}` : ''}`}
    >
      <Icon size={11} aria-hidden="true" />
      <span>{isOverdue ? 'Overdue · Critical' : `${level} Risk`}</span>
    </span>
  );
};

export const CategoryChip: React.FC<{
  name: string;
  color: string;
}> = ({ name, color }) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      fontSize: '11.5px',
      fontWeight: 600,
      color: 'var(--text-primary)',
    }}
  >
    <span
      aria-hidden="true"
      style={{
        width: '8px',
        height: '8px',
        borderRadius: '50%',
        backgroundColor: color,
        flexShrink: 0,
      }}
    />
    <span>{name}</span>
  </span>
);
