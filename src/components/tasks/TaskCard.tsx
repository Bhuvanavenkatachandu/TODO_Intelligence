import React from 'react';
import {
  Clock,
  Calendar,
  CheckCircle2,
  Circle,
  Network,
  ListTodo,
  Repeat,
  History,
  Lock,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Task } from '../../types';
import { useTodo } from '../../context/TodoContext';
import {
  PriorityEngine,
  DeadlineRiskEngine,
  DependencyEngine,
} from '../../intelligence';
import {
  CategoryChip,
  DifficultyBadge,
  PriorityBadge,
  RiskBadge,
} from '../common/TaskSignals';

interface TaskCardProps {
  task: Task;
  onSelect: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelay: (task: Task) => void;
  onDelete: (id: string) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onSelect,
  onEdit,
  onDelay,
  onDelete,
}) => {
  const { tasks, categories, userContext, userSettings, toggleTaskStatus } =
    useTodo();

  const isCompleted = task.status === 'Completed';
  const isBlocked = task.status === 'Blocked';
  const isInProgress = task.status === 'In Progress';

  const category = categories.find((c) => c.id === task.categoryId) || {
    name: 'General',
    color: '#73786F',
  };

  const blockedDownstream = DependencyEngine.getTasksBlockedBy(task.id, tasks);
  const incompletePrereqs = DependencyEngine.getIncompletePrerequisites(
    task,
    tasks
  );

  const risk = DeadlineRiskEngine.assessRisk(task, {
    hasIncompletePrerequisites: incompletePrereqs.length > 0,
    incompletePrerequisiteCount: incompletePrereqs.length,
    context: userContext,
  });

  const priorityBreakdown = PriorityEngine.calculateDynamicPriority(
    task,
    userContext,
    {
      blockedDownstreamCount: blockedDownstream.length,
      delayRiskScore: risk.riskScore,
      weights: userSettings.priorityWeights,
    }
  );

  const contextFit = PriorityEngine.evaluateContextFit(task, userContext);

  const totalSubtasks = task.subtasks?.length || 0;
  const completedSubtasks =
    task.subtasks?.filter((s) => s.completed).length || 0;

  const isOverdue = risk.isOverdue && !isCompleted;
  const formattedDueDate = task.dueDate
    ? new Date(task.dueDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    : 'No deadline';

  const leftBorderColor = isBlocked || isOverdue
    ? 'var(--state-difficult-text)'
    : isInProgress
      ? 'var(--primary)'
      : 'var(--border)';

  return (
    <article
      className="task-card"
      style={{
        opacity: isCompleted ? 0.74 : 1,
        borderLeft: `3px solid ${leftBorderColor}`,
      }}
    >
      {/* Top Signal Row: Category, Priority, Difficulty, Dynamic Score */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            flexWrap: 'wrap',
            flex: '1 1 auto',
            minWidth: 0,
          }}
        >
          <CategoryChip name={category.name} color={category.color} />
          <PriorityBadge priority={task.priority} />
          <DifficultyBadge
            energy={contextFit.effectiveEnergy}
            focus={contextFit.effectiveFocus}
            compact
          />
          {task.recurrence && (
            <span
              className="badge"
              style={{
                background: 'var(--bg-surface-elevated)',
                color: 'var(--text-secondary)',
              }}
              title={`Repeats: ${task.recurrence.frequency}`}
            >
              <Repeat size={10} aria-hidden="true" /> {task.recurrence.frequency}
            </span>
          )}
          {isBlocked && (
            <span className="badge badge-blocked" title="Waiting on prerequisites">
              <Lock size={10} aria-hidden="true" /> Blocked
            </span>
          )}
        </div>

        {!isCompleted ? (
          <span
            className="font-mono"
            style={{
              fontSize: '11.5px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: 'var(--radius-full)',
              background: 'var(--primary-light)',
              color: 'var(--primary)',
              flexShrink: 0,
              whiteSpace: 'nowrap',
            }}
            title={`Dynamic Score: ${priorityBreakdown.score}/100`}
          >
            Score {priorityBreakdown.score}
          </span>
        ) : (
          <span className="badge badge-completed" style={{ flexShrink: 0 }}>
            Completed
          </span>
        )}
      </div>

      {/* Main Title, Toggle & Description */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
        <button
          type="button"
          onClick={() => toggleTaskStatus(task.id)}
          aria-label={isCompleted ? `Reopen "${task.title}"` : `Complete "${task.title}"`}
          style={{
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            padding: '2px',
            color: isCompleted
              ? 'var(--success)'
              : isBlocked
                ? 'var(--danger)'
                : 'var(--text-secondary)',
            marginTop: '1px',
            flexShrink: 0,
            borderRadius: '50%',
          }}
        >
          {isCompleted ? (
            <CheckCircle2 size={19} color="var(--success)" />
          ) : isBlocked ? (
            <Lock size={17} color="var(--danger)" />
          ) : (
            <Circle size={19} />
          )}
        </button>

        <div style={{ flex: 1, minWidth: 0 }}>
          <button
            type="button"
            onClick={() => onSelect(task)}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              textAlign: 'left',
              fontSize: '14.5px',
              fontWeight: 600,
              color: 'var(--text-primary)',
              textDecoration: isCompleted ? 'line-through' : 'none',
              cursor: 'pointer',
              lineHeight: 1.35,
              wordBreak: 'break-word',
              width: '100%',
            }}
          >
            {task.title}
          </button>

          {task.description && (
            <p
              style={{
                fontSize: '12.5px',
                color: 'var(--text-secondary)',
                marginTop: '3px',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                lineHeight: 1.45,
              }}
            >
              {task.description}
            </p>
          )}
        </div>
      </div>

      {/* Subtasks Micro Progress */}
      {totalSubtasks > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '11px',
              color: 'var(--text-secondary)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <ListTodo size={11} aria-hidden="true" /> Subtasks
            </span>
            <span className="font-mono">
              {completedSubtasks}/{totalSubtasks}
            </span>
          </div>
          <div
            style={{
              height: '4px',
              background: 'var(--bg-surface-elevated)',
              borderRadius: 'var(--radius-full)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${(completedSubtasks / totalSubtasks) * 100}%`,
                background:
                  completedSubtasks === totalSubtasks
                    ? 'var(--success)'
                    : 'var(--primary)',
                transition: 'width 0.2s ease',
              }}
            />
          </div>
        </div>
      )}

      {/* Bottom Telemetry & Actions Footer */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
          paddingTop: '8px',
          marginTop: 'auto',
          borderTop: '1px solid var(--border)',
          fontSize: '11.5px',
          color: 'var(--text-secondary)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <span
            className="font-mono"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              color: isOverdue ? 'var(--danger)' : 'var(--text-secondary)',
              fontWeight: isOverdue ? 600 : 500,
            }}
            title={isOverdue ? 'Overdue!' : `Due ${task.dueDate}`}
          >
            <Calendar size={12} aria-hidden="true" />
            {formattedDueDate}
          </span>

          <span
            className="font-mono"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}
            title="Estimated duration"
          >
            <Clock size={12} aria-hidden="true" />
            {task.estimatedDurationMinutes || 30}m
          </span>

          {!isCompleted && (
            <span
              className="font-mono"
              style={{
                color:
                  contextFit.score >= 75
                    ? 'var(--state-easy-text)'
                    : 'var(--text-secondary)',
                fontWeight: 600,
              }}
              title={`${contextFit.matchLabel} for current state`}
            >
              Fit {contextFit.score}%
            </span>
          )}

          {!isCompleted &&
            userSettings.showRiskScores &&
            risk.level !== 'Low' && (
              <RiskBadge
                level={risk.level}
                riskScore={risk.riskScore}
                isOverdue={isOverdue}
                factors={risk.factors}
              />
            )}

          {incompletePrereqs.length > 0 && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
                color: 'var(--danger)',
                fontWeight: 500,
              }}
              title={`Waiting on: ${incompletePrereqs.map((p) => p.title).join(', ')}`}
            >
              <Network size={12} aria-hidden="true" />
              {incompletePrereqs.length} blocked
            </span>
          )}

          {blockedDownstream.length > 0 && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
                color: 'var(--warning)',
                fontWeight: 500,
              }}
              title={`Blocks ${blockedDownstream.length} downstream task(s)`}
            >
              <Network size={12} aria-hidden="true" />
              blocks {blockedDownstream.length}
            </span>
          )}
        </div>

        <div className="task-card-actions">
          {!isCompleted && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onDelay(task)}
              title="Postpone / record delay"
              aria-label={`Postpone "${task.title}"`}
              style={{ padding: '4px 6px' }}
            >
              <History size={13} />
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onEdit(task)}
            title="Edit task"
            aria-label={`Edit "${task.title}"`}
            style={{ padding: '4px 6px' }}
          >
            <Pencil size={13} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              if (confirm(`Delete task "${task.title}"?`)) {
                onDelete(task.id);
              }
            }}
            title="Delete task"
            aria-label={`Delete "${task.title}"`}
            style={{ padding: '4px 6px', color: 'var(--danger)' }}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </article>
  );
};
