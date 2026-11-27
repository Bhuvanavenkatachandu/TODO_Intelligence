import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Compass,
  Play,
  Circle,
  Lock,
  History,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useTodo } from '../context/TodoContext';
import { UserContextPanel } from '../components/context/UserContextPanel';
import { TaskSuggestionsPanel } from '../components/context/TaskSuggestionsPanel';
import { TaskCard } from '../components/tasks/TaskCard';
import { Task } from '../types';
import {
  DeadlineRiskEngine,
  DependencyEngine,
  PriorityEngine,
} from '../intelligence';
import {
  CategoryChip,
  DifficultyBadge,
  PriorityBadge,
  RiskBadge,
} from '../components/common/TaskSignals';

interface TodayViewProps {
  onSelectTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDelayTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  onSelectTask,
  onEditTask,
  onDelayTask,
  onDeleteTask,
}) => {
  const {
    tasks,
    categories,
    recommendations,
    userContext,
    userSettings,
    updateTask,
    toggleTaskStatus,
  } = useTodo();

  const [activeTab, setActiveTab] = useState<
    'all' | 'ready' | 'blocked' | 'completed'
  >('all');

  const todayStr = new Date().toISOString().split('T')[0];

  const overdueTasks = tasks.filter((t) => {
    if (t.status === 'Completed' || !t.dueDate) return false;
    const due = new Date(t.dueDate);
    if (t.dueDate.length === 10) due.setHours(23, 59, 59, 999);
    return due.getTime() < Date.now();
  });

  const todayDueTasks = tasks.filter(
    (t) => t.dueDate === todayStr && t.status !== 'Completed'
  );
  const inProgressTasks = tasks.filter((t) => t.status === 'In Progress');
  const blockedTasks = tasks.filter((t) => t.status === 'Blocked');

  const completedTodayTasks = tasks.filter((t) => {
    if (t.status !== 'Completed') return false;
    const compDate = t.completedAt
      ? t.completedAt.split('T')[0]
      : t.updatedAt.split('T')[0];
    return compDate === todayStr;
  });

  const recommended = recommendations.recommendedTask;

  const getCategoryMeta = (categoryId: string) =>
    categories.find((c) => c.id === categoryId) || {
      name: 'General',
      color: '#73786F',
    };

  const renderTimelineRows = (list: Task[], emptyMessage: string) => {
    if (list.length === 0) {
      return (
        <div
          className="card"
          style={{
            padding: '24px',
            textAlign: 'center',
            color: 'var(--text-secondary)',
            fontSize: '13px',
          }}
        >
          {emptyMessage}
        </div>
      );
    }

    let runningMinutes = 0;

    return (
      <div className="ledger-list">
        {list.map((t) => {
          const isCompleted = t.status === 'Completed';
          const isBlocked = t.status === 'Blocked';
          const isInProgress = t.status === 'In Progress';
          const duration = t.estimatedDurationMinutes || 30;
          const cat = getCategoryMeta(t.categoryId);

          if (!isCompleted && !isBlocked) {
            runningMinutes += duration;
          }

          const fitsSession = duration <= userContext.availableTimeMinutes;
          const withinCumulativeSession =
            !isCompleted &&
            !isBlocked &&
            runningMinutes <= userContext.availableTimeMinutes;

          const incompletePrereqs = DependencyEngine.getIncompletePrerequisites(
            t,
            tasks
          );
          const blockedDownstream = DependencyEngine.getTasksBlockedBy(
            t.id,
            tasks
          );
          const risk = DeadlineRiskEngine.assessRisk(t, {
            hasIncompletePrerequisites: incompletePrereqs.length > 0,
            incompletePrerequisiteCount: incompletePrereqs.length,
            context: userContext,
          });
          const fit = PriorityEngine.evaluateContextFit(t, userContext);
          const score = PriorityEngine.calculateDynamicPriority(t, userContext, {
            blockedDownstreamCount: blockedDownstream.length,
            delayRiskScore: risk.riskScore,
            weights: userSettings.priorityWeights,
          }).score;

          return (
            <div
              key={t.id}
              className="today-timeline-row"
              style={{
                opacity: isCompleted ? 0.68 : 1,
                borderLeft: `3px solid ${
                  isBlocked
                    ? 'var(--state-difficult-text)'
                    : isInProgress
                      ? 'var(--primary)'
                      : 'transparent'
                }`,
              }}
            >
              {/* Left Time-Slot & Feasibility Column (contrasting tonal well) */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '3px',
                  padding: '6px 9px',
                  borderRadius: 'var(--radius-sm)',
                  background: isCompleted
                    ? 'var(--state-easy-bg)'
                    : isBlocked
                      ? 'var(--state-difficult-bg)'
                      : withinCumulativeSession
                        ? 'var(--primary-light)'
                        : 'var(--bg-page)',
                  border: '1px solid var(--border)',
                }}
              >
                <span
                  className="font-mono"
                  style={{
                    fontSize: '13.5px',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                  }}
                >
                  {duration}m
                </span>
                {isCompleted ? (
                  <span
                    style={{
                      fontSize: '10.5px',
                      color: 'var(--success)',
                      fontWeight: 700,
                    }}
                  >
                    Completed
                  </span>
                ) : isBlocked ? (
                  <span
                    style={{
                      fontSize: '10.5px',
                      color: 'var(--danger)',
                      fontWeight: 700,
                    }}
                  >
                    Blocked
                  </span>
                ) : (
                  <span
                    style={{
                      fontSize: '10.5px',
                      fontWeight: 700,
                      color: withinCumulativeSession
                        ? 'var(--state-easy-text)'
                        : fitsSession
                          ? 'var(--state-moderate-text)'
                          : 'var(--state-hard-text)',
                    }}
                  >
                    {withinCumulativeSession
                      ? 'In Window'
                      : fitsSession
                        ? 'Queued'
                        : 'Over Window'}
                  </span>
                )}
              </div>

              {/* Center Task & Intelligence Signals */}
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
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
                      padding: 1,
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

                  <button
                    type="button"
                    onClick={() => onSelectTask(t)}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      textAlign: 'left',
                      fontSize: '14px',
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      textDecoration: isCompleted ? 'line-through' : 'none',
                      cursor: 'pointer',
                    }}
                  >
                    {t.title}
                  </button>

                  {isInProgress && (
                    <span className="badge badge-inprogress">In Progress</span>
                  )}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    flexWrap: 'wrap',
                    marginTop: '5px',
                    paddingLeft: '25px',
                  }}
                >
                  <CategoryChip name={cat.name} color={cat.color} />
                  <PriorityBadge priority={t.priority} />
                  <DifficultyBadge
                    energy={fit.effectiveEnergy}
                    focus={fit.effectiveFocus}
                    compact
                  />
                  {!isCompleted &&
                    userSettings.showRiskScores &&
                    risk.level !== 'Low' && (
                      <RiskBadge
                        level={risk.level}
                        riskScore={risk.riskScore}
                        isOverdue={risk.isOverdue}
                      />
                    )}
                  {!isCompleted && (
                    <span
                      className="font-mono"
                      style={{
                        fontSize: '11px',
                        color: 'var(--primary)',
                        fontWeight: 600,
                      }}
                    >
                      Score {score}
                    </span>
                  )}
                </div>
              </div>

              {/* Right Controls */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  justifyContent: 'flex-end',
                }}
              >
                {t.status === 'Pending' && (
                  <button
                    type="button"
                    className="btn btn-charcoal btn-sm"
                    onClick={() => updateTask(t.id, { status: 'In Progress' })}
                  >
                    <Play size={11} aria-hidden="true" /> Start
                  </button>
                )}
                {!isCompleted && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onDelayTask(t)}
                    title="Postpone task"
                    aria-label={`Postpone "${t.title}"`}
                    style={{ padding: '4px 6px' }}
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
                  style={{ padding: '4px 6px' }}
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
                  style={{ padding: '4px 6px', color: 'var(--danger)' }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const combinedToday = [
    ...inProgressTasks,
    ...todayDueTasks.filter((t) => t.status !== 'In Progress'),
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 1. Time Budget & Cognitive Allocation Console */}
      <UserContextPanel />

      {/* 2. Overdue Urgent Triage (when overdue items exist) */}
      {overdueTasks.length > 0 && (
        <section
          className="card"
          aria-label="Overdue Tasks"
          style={{
            background: 'var(--danger-light)',
            borderTopColor: 'var(--state-difficult-border)',
            borderRightColor: 'var(--state-difficult-border)',
            borderBottomColor: 'var(--state-difficult-border)',
            borderLeft: '3px solid var(--danger)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: 'var(--danger)',
              fontWeight: 700,
              fontSize: '14px',
            }}
          >
            <AlertTriangle size={16} aria-hidden="true" />
            <span>Overdue Triage ({overdueTasks.length})</span>
          </div>
          <div className="tasks-grid">
            {overdueTasks.map((t) => (
              <TaskCard
                key={t.id}
                task={t}
                onSelect={onSelectTask}
                onEdit={onEditTask}
                onDelay={onDelayTask}
                onDelete={onDeleteTask}
              />
            ))}
          </div>
        </section>
      )}

      {/* 3. Split Scheduling Studio */}
      <div className="today-studio-grid">
        {/* Left: Time-Allocated Execution Timeline */}
        <section aria-label="Daily Schedule Timeline" style={{ minWidth: 0 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              marginBottom: '12px',
            }}
          >
            <div>
              <h2 className="section-title">Execution Timeline</h2>
              <p className="section-subtitle">
                Cumulative duration checked against your{' '}
                <span className="font-mono">
                  {userContext.availableTimeMinutes}m
                </span>{' '}
                session window.
              </p>
            </div>

            <div
              className="segmented-tabs"
              role="tablist"
              aria-label="Today's queue filter"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'all'}
                className={`segmented-tab ${activeTab === 'all' ? 'active' : ''}`}
                onClick={() => setActiveTab('all')}
              >
                Today ({combinedToday.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'ready'}
                className={`segmented-tab ${activeTab === 'ready' ? 'active' : ''}`}
                onClick={() => setActiveTab('ready')}
              >
                Ready ({recommendations.rankedCandidates.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'blocked'}
                className={`segmented-tab ${activeTab === 'blocked' ? 'active' : ''}`}
                onClick={() => setActiveTab('blocked')}
              >
                Blocked ({blockedTasks.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'completed'}
                className={`segmented-tab ${activeTab === 'completed' ? 'active' : ''}`}
                onClick={() => setActiveTab('completed')}
              >
                Done ({completedTodayTasks.length})
              </button>
            </div>
          </div>

          {activeTab === 'all' &&
            renderTimelineRows(
              combinedToday,
              'No active or scheduled tasks for today.'
            )}

          {activeTab === 'ready' &&
            renderTimelineRows(
              recommendations.rankedCandidates.map((c) => c.task),
              'No ready tasks available right now.'
            )}

          {activeTab === 'blocked' &&
            renderTimelineRows(
              blockedTasks,
              'No tasks are currently blocked.'
            )}

          {activeTab === 'completed' &&
            renderTimelineRows(
              completedTodayTasks,
              'No tasks completed yet today.'
            )}
        </section>

        {/* Right: Charcoal Scheduler Verdict + Warm Stone Deferrals + Capacity Fill */}
        <aside
          aria-label="Scheduler Verdict and Suggestions"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            minWidth: 0,
          }}
        >
          {recommended ? (
            <div
              className="surface-charcoal"
              style={{
                padding: '18px 20px',
                borderLeft: '4px solid var(--accent)',
                display: 'flex',
                flexDirection: 'column',
                gap: '11px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '6px',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '10.5px',
                    fontWeight: 600,
                    color: 'var(--accent-on-dark)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                  }}
                >
                  <Compass size={12} aria-hidden="true" /> Scheduler Verdict
                </span>
                <span
                  className="badge font-mono"
                  style={{
                    background: 'var(--bg-charcoal-soft)',
                    color: 'var(--text-on-charcoal)',
                    border: '1px solid var(--border-charcoal)',
                  }}
                >
                  {recommended.dynamicPriorityScore}/100
                </span>
              </div>

              <div
                className="font-serif"
                style={{
                  fontSize: '18px',
                  fontWeight: 600,
                  color: 'var(--text-on-charcoal)',
                  lineHeight: 1.25,
                }}
              >
                {recommended.task.title}
              </div>

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <DifficultyBadge
                  energy={recommended.contextFitBreakdown.effectiveEnergy}
                  focus={recommended.contextFitBreakdown.effectiveFocus}
                  compact
                />
                <RiskBadge
                  level={recommended.deadlineRisk.level}
                  riskScore={recommended.deadlineRisk.riskScore}
                  isOverdue={recommended.deadlineRisk.isOverdue}
                />
              </div>

              <ul
                style={{
                  paddingLeft: '16px',
                  fontSize: '12px',
                  color: 'var(--text-on-charcoal-muted)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '3px',
                }}
              >
                {recommended.reasons.slice(0, 3).map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: 2 }}>
                <button
                  type="button"
                  className="btn btn-on-dark btn-sm"
                  onClick={() => onSelectTask(recommended.task)}
                >
                  Formula
                </button>
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  onClick={() =>
                    updateTask(recommended.task.id, { status: 'In Progress' })
                  }
                >
                  <Play size={11} aria-hidden="true" /> Accept &amp; Start
                </button>
              </div>
            </div>
          ) : (
            <div
              className="surface-sage"
              style={{
                padding: '18px',
                textAlign: 'center',
                color: 'var(--text-primary)',
                fontSize: '13px',
              }}
            >
              <CheckCircle2
                size={22}
                color="var(--success)"
                style={{ margin: '0 auto 6px' }}
                aria-hidden="true"
              />
              {recommendations.overallSummary}
            </div>
          )}

          {recommendations.nonEligibleCandidates.length > 0 && (
            <div
              className="surface-tonal"
              style={{ padding: '13px 15px', fontSize: '12px' }}
            >
              <div
                style={{
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <HelpCircle size={13} aria-hidden="true" />
                <span>Why Other Tasks Wait</span>
              </div>
              <ul
                style={{
                  paddingLeft: '15px',
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}
              >
                {recommendations.nonEligibleCandidates
                  .slice(0, 3)
                  .map((item, i) => (
                    <li key={i}>
                      <strong style={{ color: 'var(--text-primary)' }}>
                        {item.task.title}:
                      </strong>{' '}
                      {item.reason}
                    </li>
                  ))}
              </ul>
            </div>
          )}

          <TaskSuggestionsPanel
            onSelectTask={onSelectTask}
            variant="compact-list"
            defaultShowIdeas={false}
            maxIdeas={4}
            title="Fill Remaining Capacity"
          />
        </aside>
      </div>
    </div>
  );
};
