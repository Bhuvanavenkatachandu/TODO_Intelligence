import React from 'react';
import {
  CheckCircle2,
  ArrowRight,
  Calendar,
  Zap,
  Circle,
  Lock,
  Clock,
  History,
  Pencil,
  Trash2,
  Compass,
} from 'lucide-react';
import { useTodo } from '../context/TodoContext';
import { UserContextPanel } from '../components/context/UserContextPanel';
import { TaskSuggestionsPanel } from '../components/context/TaskSuggestionsPanel';
import { Task } from '../types';
import { ActiveView } from '../components/layout/Sidebar';
import { PriorityEngine } from '../intelligence';
import {
  CategoryChip,
  DifficultyBadge,
  PriorityBadge,
  RiskBadge,
} from '../components/common/TaskSignals';

interface OverviewViewProps {
  onSelectTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDelayTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  setActiveView: (view: ActiveView) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  onSelectTask,
  onEditTask,
  onDelayTask,
  onDeleteTask,
  setActiveView,
}) => {
  const {
    tasks,
    categories,
    recommendations,
    workload,
    criticalPath,
    userContext,
    toggleTaskStatus,
  } = useTodo();

  const todayStr = new Date().toISOString().split('T')[0];

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const pendingTasks = tasks.filter((t) => t.status !== 'Completed').length;

  const overdueTasks = tasks.filter((t) => {
    if (t.status === 'Completed' || !t.dueDate) return false;
    const due = new Date(t.dueDate);
    if (t.dueDate.length === 10) due.setHours(23, 59, 59, 999);
    return due.getTime() < Date.now();
  });

  const todayTasks = tasks.filter(
    (t) => t.dueDate === todayStr || t.status === 'In Progress'
  );
  const openTodayCount = todayTasks.filter(
    (t) => t.status !== 'Completed'
  ).length;
  const blockedTasks = tasks.filter((t) => t.status === 'Blocked');
  const completionPct =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const currentHour = new Date().getHours();
  const greeting =
    currentHour < 12
      ? 'Good morning'
      : currentHour < 17
        ? 'Good afternoon'
        : 'Good evening';

  const recommended = recommendations.recommendedTask;

  const getCategoryMeta = (categoryId: string) =>
    categories.find((c) => c.id === categoryId) || {
      name: 'General',
      color: '#73786F',
    };

  return (
    <div className="overview-broadsheet">
      {/* Left Primary Broadsheet Column */}
      <div className="overview-main-column">
        {/* Editorial Briefing & Horizon Line */}
        <section aria-label="Daily Briefing">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '12px',
            }}
          >
            <div>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10.5px',
                  fontWeight: 600,
                  color: 'var(--primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                }}
              >
                Daily Briefing
              </span>
              <h2
                className="font-serif"
                style={{
                  fontSize: '23px',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  marginTop: '2px',
                  lineHeight: 1.2,
                }}
              >
                {greeting}. Focus where leverage is highest.
              </h2>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setActiveView('today')}
            >
              <span>Plan Today&apos;s Time</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>

          <div
            style={{
              height: '5px',
              width: '100%',
              background: 'var(--bg-stone)',
              borderRadius: 'var(--radius-full)',
              overflow: 'hidden',
              marginBottom: '10px',
            }}
            aria-label={`Overall completion ${completionPct}%`}
          >
            <div
              style={{
                height: '100%',
                width: `${completionPct}%`,
                background: 'var(--primary)',
                transition: 'width 0.3s ease',
              }}
            />
          </div>

          <div className="overview-horizon-line">
            <span>
              <strong className="font-mono" style={{ color: 'var(--text-primary)' }}>
                {completionPct}%
              </strong>{' '}
              complete ({completedTasks}/{totalTasks})
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-mono" style={{ color: 'var(--primary)' }}>
                {pendingTasks}
              </strong>{' '}
              active ({openTodayCount} due today)
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong
                className="font-mono"
                style={{
                  color:
                    overdueTasks.length > 0 ? 'var(--danger)' : 'var(--success)',
                }}
              >
                {overdueTasks.length}
              </strong>{' '}
              overdue
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong
                className="font-mono"
                style={{
                  color: workload.isOverloaded
                    ? 'var(--danger)'
                    : 'var(--text-primary)',
                }}
              >
                {workload.remainingCapacityMinutes}m
              </strong>{' '}
              cap. left ({workload.utilizationPercentage}%)
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong
                className="font-mono"
                style={{
                  color:
                    blockedTasks.length > 0
                      ? 'var(--warning)'
                      : 'var(--text-secondary)',
                }}
              >
                {blockedTasks.length}
              </strong>{' '}
              blocked
            </span>
          </div>
        </section>

        {/* High-Contrast Charcoal Hero Recommendation Spotlight */}
        {recommended ? (
          <section
            className="surface-charcoal"
            aria-label="Priority Recommendation"
            style={{
              borderLeft: '4px solid var(--accent)',
              padding: '22px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '10.5px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: 'var(--accent-on-dark)',
                  }}
                >
                  <Compass size={13} aria-hidden="true" />
                  <span>Recommended Next Action</span>
                </div>
                <h3
                  className="font-serif"
                  style={{
                    fontSize: '22px',
                    fontWeight: 600,
                    color: 'var(--text-on-charcoal)',
                    marginTop: '4px',
                    lineHeight: 1.25,
                  }}
                >
                  {recommended.task.title}
                </h3>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  padding: '7px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-charcoal-soft)',
                  border: '1px solid var(--border-charcoal)',
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'var(--accent-on-dark)',
                  }}
                >
                  Dynamic Score
                </span>
                <span
                  className="font-mono"
                  style={{
                    fontSize: '21px',
                    fontWeight: 600,
                    color: 'var(--text-on-charcoal)',
                    lineHeight: 1.15,
                  }}
                >
                  {recommended.dynamicPriorityScore}
                  <span style={{ fontSize: '12px', opacity: 0.7 }}>/100</span>
                </span>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <PriorityBadge priority={recommended.task.priority} showSuffix />
              <DifficultyBadge
                energy={recommended.contextFitBreakdown.effectiveEnergy}
                focus={recommended.contextFitBreakdown.effectiveFocus}
              />
              <RiskBadge
                level={recommended.deadlineRisk.level}
                riskScore={recommended.deadlineRisk.riskScore}
                isOverdue={recommended.deadlineRisk.isOverdue}
              />
              <span
                className="font-mono"
                style={{
                  fontSize: '11.5px',
                  color: 'var(--text-on-charcoal-muted)',
                }}
              >
                {recommended.estimatedDurationMinutes}m · Fit{' '}
                {recommended.contextSuitabilityScore}%
              </span>
            </div>

            {recommended.task.description && (
              <p
                style={{
                  fontSize: '13px',
                  color: 'var(--text-on-charcoal-muted)',
                }}
              >
                {recommended.task.description}
              </p>
            )}

            <div
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-charcoal-soft)',
                border: '1px solid var(--border-charcoal)',
                fontSize: '12.5px',
              }}
            >
              <div
                style={{
                  fontWeight: 700,
                  color: 'var(--text-on-charcoal)',
                  marginBottom: '5px',
                  fontSize: '12px',
                }}
              >
                Why this ranks #1 right now
              </div>
              <ul
                style={{
                  paddingLeft: '16px',
                  color: 'var(--text-on-charcoal-muted)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                }}
              >
                {recommended.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                justifyContent: 'flex-end',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                className="btn btn-on-dark btn-sm"
                onClick={() => onSelectTask(recommended.task)}
              >
                Examine Breakdown
              </button>
              <button
                type="button"
                className="btn btn-accent btn-sm"
                onClick={() => setActiveView('today')}
              >
                Schedule in Today <ArrowRight size={13} aria-hidden="true" />
              </button>
            </div>
          </section>
        ) : (
          <section
            className="surface-sage"
            style={{
              textAlign: 'center',
              color: 'var(--text-secondary)',
              padding: '26px 20px',
            }}
          >
            <CheckCircle2
              size={26}
              color="var(--success)"
              style={{ margin: '0 auto 8px' }}
              aria-hidden="true"
            />
            <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
              No pending tasks ready for execution
            </div>
            <p style={{ fontSize: '12.5px', marginTop: 4 }}>
              All tasks are either completed or waiting on prerequisites.
            </p>
          </section>
        )}

        {/* Today's Agenda Ledger (Pure White surface) */}
        <section aria-label="Today's Scheduled Tasks">
          <div className="section-header" style={{ marginBottom: '9px' }}>
            <div>
              <h3 className="section-title">
                Today&apos;s Horizon ({todayTasks.length})
              </h3>
              <p className="section-subtitle">
                Tasks scheduled for today or currently in progress.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setActiveView('tasks')}
            >
              <span>All Tasks ({tasks.length})</span>
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          </div>

          {todayTasks.length === 0 ? (
            <div
              className="card"
              style={{
                padding: '24px 18px',
                textAlign: 'center',
                color: 'var(--text-secondary)',
              }}
            >
              <Calendar
                size={22}
                style={{ margin: '0 auto 6px', opacity: 0.6 }}
                aria-hidden="true"
              />
              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                No tasks scheduled for today
              </div>
              <p style={{ fontSize: '12px', marginTop: 3 }}>
                Add a quick-fit idea from the right panel or open My Tasks.
              </p>
            </div>
          ) : (
            <div className="ledger-list">
              {todayTasks.map((t) => {
                const isCompleted = t.status === 'Completed';
                const isBlocked = t.status === 'Blocked';
                const cat = getCategoryMeta(t.categoryId);
                const fit = PriorityEngine.evaluateContextFit(t, userContext);

                return (
                  <div
                    key={t.id}
                    className="ledger-row"
                    style={{
                      flexWrap: 'wrap',
                      opacity: isCompleted ? 0.66 : 1,
                      borderLeft: `3px solid ${
                        isBlocked
                          ? 'var(--state-difficult-text)'
                          : t.status === 'In Progress'
                            ? 'var(--primary)'
                            : 'transparent'
                      }`,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        flex: '1 1 240px',
                        minWidth: 0,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => toggleTaskStatus(t.id)}
                        aria-label={
                          isCompleted
                            ? `Reopen "${t.title}"`
                            : `Complete "${t.title}"`
                        }
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: 2,
                          color: isCompleted
                            ? 'var(--success)'
                            : isBlocked
                              ? 'var(--danger)'
                              : 'var(--text-secondary)',
                          flexShrink: 0,
                        }}
                      >
                        {isCompleted ? (
                          <CheckCircle2 size={17} color="var(--success)" />
                        ) : isBlocked ? (
                          <Lock size={15} color="var(--danger)" />
                        ) : (
                          <Circle size={17} />
                        )}
                      </button>

                      <div style={{ minWidth: 0, flex: 1 }}>
                        <button
                          type="button"
                          onClick={() => onSelectTask(t)}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            textAlign: 'left',
                            fontSize: '13.5px',
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                            textDecoration: isCompleted ? 'line-through' : 'none',
                            cursor: 'pointer',
                          }}
                        >
                          {t.title}
                        </button>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '7px',
                            flexWrap: 'wrap',
                            marginTop: '3px',
                          }}
                        >
                          <CategoryChip name={cat.name} color={cat.color} />
                          <PriorityBadge priority={t.priority} />
                          <DifficultyBadge
                            energy={fit.effectiveEnergy}
                            focus={fit.effectiveFocus}
                            compact
                          />
                          <span
                            className="font-mono"
                            style={{
                              fontSize: '11px',
                              color: 'var(--text-secondary)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                            }}
                          >
                            <Clock size={11} aria-hidden="true" />{' '}
                            {t.estimatedDurationMinutes || 30}m
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        flexShrink: 0,
                      }}
                    >
                      <span
                        className={`badge badge-${t.status
                          .toLowerCase()
                          .replace(' ', '')}`}
                      >
                        {t.status}
                      </span>
                      {!isCompleted && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => onDelayTask(t)}
                          title="Postpone task"
                          aria-label={`Postpone "${t.title}"`}
                          style={{ padding: '4px 5px' }}
                        >
                          <History size={13} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onEditTask(t)}
                        title="Edit task"
                        aria-label={`Edit "${t.title}"`}
                        style={{ padding: '4px 5px' }}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          if (confirm(`Delete task "${t.title}"?`)) {
                            onDeleteTask(t.id);
                          }
                        }}
                        title="Delete task"
                        aria-label={`Delete "${t.title}"`}
                        style={{ padding: '4px 5px', color: 'var(--danger)' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Critical Path Bottleneck Conduit */}
        {criticalPath.criticalPath.length > 0 && (
          <section
            style={{
              padding: '13px 16px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--danger-light)',
              borderTop: '1px solid var(--state-difficult-border)',
              borderRight: '1px solid var(--state-difficult-border)',
              borderBottom: '1px solid var(--state-difficult-border)',
              borderLeft: '3px solid var(--danger)',
              display: 'flex',
              flexDirection: 'column',
              gap: '7px',
            }}
            aria-label="Critical Path Alert"
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontWeight: 700,
                  fontSize: '13px',
                  color: 'var(--danger)',
                }}
              >
                <Zap size={14} aria-hidden="true" />
                <span>
                  Critical Chain ({criticalPath.criticalPath.length} tasks ·{' '}
                  <span className="font-mono">
                    {criticalPath.totalProjectDurationMinutes}m
                  </span>
                  )
                </span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setActiveView('dependencies')}
              >
                Open Graph <ArrowRight size={12} aria-hidden="true" />
              </button>
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                flexWrap: 'wrap',
              }}
            >
              {criticalPath.criticalPath.map((node, i) => (
                <React.Fragment key={node.taskId}>
                  <span className="badge badge-risk-critical font-mono">
                    {i + 1}. {node.title} ({node.durationMinutes}m)
                  </span>
                  {i < criticalPath.criticalPath.length - 1 && (
                    <span
                      style={{ color: 'var(--danger)', fontSize: '12px' }}
                    >
                      →
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Right Warm Stone Rail: Live State Check-In & Suggestions */}
      <aside className="overview-rail-column" aria-label="State and Suggestions">
        <UserContextPanel variant="rail" />
        <TaskSuggestionsPanel
          onSelectTask={onSelectTask}
          variant="rail"
          maxIdeas={4}
        />
      </aside>
    </div>
  );
};
