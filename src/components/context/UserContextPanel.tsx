import React from 'react';
import {
  Smile,
  Meh,
  Frown,
  BatteryLow,
  BatteryMedium,
  BatteryCharging,
  Brain,
  Clock,
  ShieldAlert,
  Zap,
  Coffee,
} from 'lucide-react';
import { useTodo } from '../../context/TodoContext';
import { MoodLevel, EnergyLevel, FocusLevel } from '../../types';

interface UserContextPanelProps {
  compact?: boolean;
  variant?: 'default' | 'rail' | 'studio';
}

export const UserContextPanel: React.FC<UserContextPanelProps> = ({
  compact = false,
  variant = 'default',
}) => {
  const { userContext, updateUserContext, workload } = useTodo();

  const moods: {
    level: MoodLevel;
    label: string;
    icon: typeof Smile;
    dotColor: string;
  }[] = [
    { level: 'Low', label: 'Low', icon: Frown, dotColor: '#E28E83' },
    { level: 'Neutral', label: 'Neutral', icon: Meh, dotColor: '#DFB26A' },
    { level: 'Good', label: 'Good', icon: Smile, dotColor: '#7DC497' },
  ];

  const energies: {
    level: EnergyLevel;
    label: string;
    icon: typeof BatteryLow;
    dotColor: string;
  }[] = [
    { level: 'Low', label: 'Low', icon: BatteryLow, dotColor: '#E28E83' },
    { level: 'Medium', label: 'Medium', icon: BatteryMedium, dotColor: '#DFB26A' },
    { level: 'High', label: 'High', icon: BatteryCharging, dotColor: '#7DC497' },
  ];

  const focuses: {
    level: FocusLevel;
    label: string;
    icon: typeof Brain;
    dotColor: string;
  }[] = [
    { level: 'Low', label: 'Low', icon: Brain, dotColor: '#B6BBB2' },
    { level: 'Medium', label: 'Medium', icon: Brain, dotColor: '#89B6D4' },
    { level: 'High', label: 'High', icon: Zap, dotColor: '#7DC497' },
  ];

  const effectiveCapacity = Math.max(
    1,
    workload.dailyCapacityMinutes - userContext.bufferTimeMinutes
  );
  const totalDayScale = Math.max(
    workload.dailyCapacityMinutes,
    workload.totalPlannedMinutes + userContext.bufferTimeMinutes,
    1
  );
  const plannedPct = Math.min(
    100,
    Math.round((workload.totalPlannedMinutes / totalDayScale) * 100)
  );
  const bufferPct = Math.min(
    100 - plannedPct,
    Math.round((userContext.bufferTimeMinutes / totalDayScale) * 100)
  );

  const renderSegmentedGroup = <T extends string>(
    label: string,
    LabelIcon: typeof Smile,
    options: { level: T; label: string; icon: typeof Smile; dotColor: string }[],
    current: T,
    onSelect: (val: T) => void
  ) => (
    <div className="form-group">
      <label
        className="form-label"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 5,
          fontSize: '11.5px',
          color: 'var(--text-secondary)',
        }}
      >
        <LabelIcon size={12} aria-hidden="true" /> {label}
      </label>
      <div
        role="group"
        aria-label={label}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '3px',
          padding: '3px',
          borderRadius: 'var(--radius-sm)',
          background:
            variant === 'rail' ? 'var(--bg-surface)' : 'var(--bg-stone)',
          border: '1px solid var(--border-strong)',
        }}
      >
        {options.map((opt) => {
          const Icon = opt.icon;
          const isSelected = current === opt.level;
          return (
            <button
              key={opt.level}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(opt.level)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                padding: '6px 6px',
                fontSize: '11.5px',
                fontWeight: isSelected ? 700 : 500,
                borderRadius: '4px',
                border: isSelected
                  ? '1px solid var(--bg-charcoal)'
                  : '1px solid transparent',
                background: isSelected ? 'var(--bg-charcoal)' : 'transparent',
                color: isSelected
                  ? 'var(--text-on-charcoal)'
                  : 'var(--text-secondary)',
                boxShadow: isSelected ? 'var(--shadow-sm)' : 'none',
                cursor: 'pointer',
                transition: 'all 0.14s ease',
              }}
            >
              <Icon
                size={12}
                color={isSelected ? opt.dotColor : 'var(--text-secondary)'}
                aria-hidden="true"
              />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  const isCompact = compact || variant === 'rail';
  const useCharcoalFeasibility =
    !workload.isOverloaded && workload.utilizationPercentage < 85;

  return (
    <section
      className={variant === 'rail' ? '' : 'card user-context-panel'}
      aria-label="Working Context and Capacity"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: variant === 'rail' ? '12px' : '16px',
        padding: variant === 'rail' ? '0' : undefined,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <div>
          <h2
            className="section-title"
            style={{ fontSize: variant === 'rail' ? '13.5px' : '15px' }}
          >
            {isCompact
              ? 'Current State Check-In'
              : 'Time Budget & Cognitive Allocation'}
          </h2>
          <p className="section-subtitle" style={{ marginTop: 2 }}>
            {isCompact
              ? 'Adjust your state to recalibrate recommendations.'
              : 'Configure your session window, daily limits, and buffer reserve.'}
          </p>
        </div>
        <span
          className="font-mono"
          style={{
            fontSize: '10.5px',
            color: 'var(--text-primary)',
            fontWeight: 600,
            padding: '2px 8px',
            borderRadius: 'var(--radius-full)',
            background: 'var(--bg-page)',
            border: '1px solid var(--border-strong)',
          }}
        >
          {new Date(userContext.updatedAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>

      {/* Mood, Energy, Focus Controls */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns:
            variant === 'rail'
              ? '1fr'
              : 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
          gap: '10px',
        }}
      >
        {renderSegmentedGroup('Mood', Smile, moods, userContext.mood, (mood) =>
          updateUserContext({ mood })
        )}
        {renderSegmentedGroup(
          'Energy',
          BatteryMedium,
          energies,
          userContext.energy,
          (energy) => updateUserContext({ energy })
        )}
        {renderSegmentedGroup('Focus', Brain, focuses, userContext.focus, (focus) =>
          updateUserContext({ focus })
        )}
      </div>

      {!isCompact && (
        <>
          {/* Time Window & Capacity Sliders */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
              gap: '14px',
              paddingTop: '12px',
              borderTop: '1px solid var(--border)',
            }}
          >
            <div className="form-group">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '12px',
                }}
              >
                <label
                  htmlFor="ctx-session-window"
                  style={{
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    color: 'var(--text-primary)',
                  }}
                >
                  <Clock size={12} aria-hidden="true" /> Session Window
                </label>
                <span
                  className="font-mono"
                  style={{ fontWeight: 600, color: 'var(--primary)' }}
                >
                  {userContext.availableTimeMinutes}m (
                  {Number((userContext.availableTimeMinutes / 60).toFixed(1))}h)
                </span>
              </div>
              <input
                id="ctx-session-window"
                type="range"
                min="15"
                max="480"
                step="15"
                value={userContext.availableTimeMinutes}
                onChange={(e) =>
                  updateUserContext({
                    availableTimeMinutes: Number(e.target.value),
                  })
                }
                style={{ width: '100%' }}
              />
            </div>

            <div className="form-group">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '12px',
                }}
              >
                <label
                  htmlFor="ctx-daily-cap"
                  style={{
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    color: 'var(--text-primary)',
                  }}
                >
                  <Zap size={12} aria-hidden="true" /> Daily Max Capacity
                </label>
                <span className="font-mono" style={{ fontWeight: 600 }}>
                  {userContext.dailyCapacityMinutes}m (
                  {Number((userContext.dailyCapacityMinutes / 60).toFixed(1))}h)
                </span>
              </div>
              <input
                id="ctx-daily-cap"
                type="range"
                min="60"
                max="600"
                step="30"
                value={userContext.dailyCapacityMinutes}
                onChange={(e) =>
                  updateUserContext({
                    dailyCapacityMinutes: Number(e.target.value),
                  })
                }
                style={{ width: '100%' }}
              />
            </div>

            <div className="form-group">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '12px',
                }}
              >
                <label
                  htmlFor="ctx-buffer"
                  style={{
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    color: 'var(--text-primary)',
                  }}
                >
                  <Coffee size={12} aria-hidden="true" /> Buffer Reserve
                </label>
                <span
                  className="font-mono"
                  style={{ fontWeight: 600, color: 'var(--text-secondary)' }}
                >
                  {userContext.bufferTimeMinutes}m
                </span>
              </div>
              <input
                id="ctx-buffer"
                type="range"
                min="0"
                max="120"
                step="10"
                value={userContext.bufferTimeMinutes}
                onChange={(e) =>
                  updateUserContext({
                    bufferTimeMinutes: Number(e.target.value),
                  })
                }
                style={{ width: '100%' }}
              />
            </div>
          </div>

          {/* High-Contrast Time-Budget Feasibility Strip */}
          <div
            style={{
              padding: '13px 15px',
              borderRadius: 'var(--radius-sm)',
              background: workload.isOverloaded
                ? 'var(--danger-light)'
                : workload.utilizationPercentage >= 85
                  ? 'var(--warning-light)'
                  : 'var(--bg-charcoal)',
              color: useCharcoalFeasibility
                ? 'var(--text-on-charcoal)'
                : 'var(--text-primary)',
              border: `1px solid ${
                workload.isOverloaded
                  ? 'var(--state-difficult-border)'
                  : workload.utilizationPercentage >= 85
                    ? 'var(--state-hard-border)'
                    : 'var(--border-charcoal)'
              }`,
              display: 'flex',
              flexDirection: 'column',
              gap: '9px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px',
                fontSize: '12.5px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontWeight: 700 }}>Schedule Feasibility</span>
                <span
                  className={`badge ${
                    workload.isOverloaded
                      ? 'badge-difficulty-difficult'
                      : workload.utilizationPercentage >= 85
                        ? 'badge-difficulty-hard'
                        : 'badge-difficulty-easy'
                  }`}
                >
                  {workload.isOverloaded
                    ? 'Overloaded'
                    : workload.utilizationPercentage >= 85
                      ? 'Tight Capacity'
                      : 'Feasible Budget'}
                </span>
              </div>
              <span
                className="font-mono"
                style={{
                  fontWeight: 600,
                  color: workload.isOverloaded
                    ? 'var(--danger)'
                    : useCharcoalFeasibility
                      ? 'var(--text-on-charcoal)'
                      : 'var(--text-primary)',
                }}
              >
                {workload.totalPlannedMinutes}m planned / {effectiveCapacity}m usable (
                {workload.utilizationPercentage}%)
              </span>
            </div>

            <div
              role="progressbar"
              aria-valuenow={Math.min(100, workload.utilizationPercentage)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Daily workload utilization"
              style={{
                height: '9px',
                background: useCharcoalFeasibility
                  ? 'var(--bg-charcoal-soft)'
                  : 'var(--bg-stone)',
                borderRadius: 'var(--radius-full)',
                overflow: 'hidden',
                display: 'flex',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${plannedPct}%`,
                  background: workload.isOverloaded
                    ? 'var(--danger)'
                    : workload.utilizationPercentage >= 85
                      ? 'var(--warning)'
                      : '#6D9075',
                  transition: 'width 0.25s ease',
                }}
                title={`Planned: ${workload.totalPlannedMinutes}m`}
              />
              {bufferPct > 0 && (
                <div
                  style={{
                    height: '100%',
                    width: `${bufferPct}%`,
                    background: 'var(--accent)',
                    opacity: 0.78,
                  }}
                  title={`Buffer reserve: ${userContext.bufferTimeMinutes}m`}
                />
              )}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
                fontSize: '11px',
                color: useCharcoalFeasibility
                  ? 'var(--text-on-charcoal-muted)'
                  : 'var(--text-secondary)',
              }}
            >
              <span>
                Session Limit:{' '}
                <strong
                  className="font-mono"
                  style={{
                    color: useCharcoalFeasibility
                      ? 'var(--text-on-charcoal)'
                      : 'var(--text-primary)',
                  }}
                >
                  {userContext.availableTimeMinutes}m
                </strong>
              </span>
              <span>
                Buffer:{' '}
                <strong
                  className="font-mono"
                  style={{
                    color: useCharcoalFeasibility
                      ? 'var(--accent-on-dark)'
                      : 'var(--accent-text)',
                  }}
                >
                  {userContext.bufferTimeMinutes}m
                </strong>
              </span>
              <span>
                Remaining Headroom:{' '}
                <strong
                  className="font-mono"
                  style={{
                    color: useCharcoalFeasibility
                      ? 'var(--text-on-charcoal)'
                      : 'var(--text-primary)',
                  }}
                >
                  {workload.remainingCapacityMinutes}m
                </strong>
              </span>
            </div>

            {workload.warningMessage && (
              <div
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: workload.isOverloaded ? 'var(--danger)' : 'var(--warning)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <ShieldAlert size={14} aria-hidden="true" />
                <span>{workload.warningMessage}</span>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
};
