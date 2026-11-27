import React, { useState } from 'react';
import {
  X,
  Calendar,
  Clock,
  Network,
  ListTodo,
  Plus,
  Trash2,
  Compass,
  History,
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

interface TaskDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: Task | null;
  onEdit: (task: Task) => void;
  onDelay: (task: Task) => void;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  isOpen,
  onClose,
  task,
  onEdit,
  onDelay,
}) => {
  const {
    tasks,
    categories,
    userContext,
    userSettings,
    criticalPath,
    toggleTaskStatus,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
  } = useTodo();

  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  if (!isOpen || !task) return null;

  const isCompleted = task.status === 'Completed';
  const category = categories.find((c) => c.id === task.categoryId) || {
    name: 'General',
    color: '#73786F',
  };

  const blockedDownstream = DependencyEngine.getTasksBlockedBy(task.id, tasks);
  const incompletePrereqs = DependencyEngine.getIncompletePrerequisites(
    task,
    tasks
  );
  const impact = DependencyEngine.analyzeTaskImpact(
    task.id,
    tasks,
    criticalPath.criticalPathTaskIds
  );

  const risk = DeadlineRiskEngine.assessRisk(task, {
    hasIncompletePrerequisites: incompletePrereqs.length > 0,
    incompletePrerequisiteCount: incompletePrereqs.length,
    context: userContext,
  });

  const contextFitBreakdown = PriorityEngine.evaluateContextFit(
    task,
    userContext
  );
  const weights = userSettings.priorityWeights;

  const priorityBreakdown = PriorityEngine.calculateDynamicPriority(
    task,
    userContext,
    {
      blockedDownstreamCount: blockedDownstream.length,
      delayRiskScore: risk.riskScore,
      weights,
    }
  );

  const handleAddSub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;
    addSubtask(task.id, newSubtaskTitle.trim());
    setNewSubtaskTitle('');
  };

  const factorRows = [
    {
      label: `Importance (I = ${priorityBreakdown.importance})`,
      desc: 'Base task priority',
      value: priorityBreakdown.importance,
      pts: Math.round(priorityBreakdown.importance * weights.importance),
      color: 'var(--primary)',
    },
    {
      label: `Urgency (U = ${priorityBreakdown.urgency})`,
      desc: 'Deadline proximity',
      value: priorityBreakdown.urgency,
      pts: Math.round(priorityBreakdown.urgency * weights.urgency),
      color: 'var(--state-hard-text)',
    },
    {
      label: `Dependency Impact (D = ${priorityBreakdown.dependencyImpact})`,
      desc: 'Blocks downstream tasks',
      value: priorityBreakdown.dependencyImpact,
      pts: Math.round(priorityBreakdown.dependencyImpact * weights.dependency),
      color: 'var(--state-moderate-text)',
    },
    {
      label: `Delay Risk (R = ${priorityBreakdown.delayRisk})`,
      desc: 'Postponement & overrun risk',
      value: priorityBreakdown.delayRisk,
      pts: Math.round(priorityBreakdown.delayRisk * weights.risk),
      color: 'var(--state-difficult-text)',
    },
    {
      label: `Context Fit (F = ${priorityBreakdown.contextFit})`,
      desc: `${contextFitBreakdown.matchLabel} (Mood ${contextFitBreakdown.moodScore}%, Energy ${contextFitBreakdown.energyScore}%, Focus ${contextFitBreakdown.focusScore}%)`,
      value: priorityBreakdown.contextFit,
      pts: Math.round(priorityBreakdown.contextFit * weights.context),
      color: 'var(--state-easy-text)',
    },
  ];

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="task-detail-title">
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '700px' }}
      >
        <div className="modal-header">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <CategoryChip name={category.name} color={category.color} />
            <PriorityBadge priority={task.priority} showSuffix />
            <DifficultyBadge
              energy={contextFitBreakdown.effectiveEnergy}
              focus={contextFitBreakdown.effectiveFocus}
            />
            <span
              className={`badge badge-${task.status.toLowerCase().replace(' ', '')}`}
            >
              {task.status}
            </span>
            {impact.isOnCriticalPath && (
              <span
                className="badge badge-risk-critical"
                title="Zero slack; on critical path"
              >
                Critical Path
              </span>
            )}
          </div>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            aria-label="Close dialog"
            style={{ padding: '6px' }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Title & Description */}
          <div>
            <h2
              id="task-detail-title"
              style={{
                fontSize: '19px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                lineHeight: 1.3,
              }}
            >
              {task.title}
            </h2>
            {task.description && (
              <p
                style={{
                  fontSize: '13.5px',
                  color: 'var(--text-secondary)',
                  marginTop: '6px',
                }}
              >
                {task.description}
              </p>
            )}
          </div>

          {/* Quick Telemetry Bar */}
          <div
            className="telemetry-strip cols-4"
            style={{ boxShadow: 'none' }}
          >
            <div className="telemetry-cell" style={{ padding: '10px 12px' }}>
              <span className="telemetry-label">Due Date</span>
              <div
                className="font-mono"
                style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Calendar size={12} aria-hidden="true" />
                {task.dueDate || 'None'}
              </div>
            </div>

            <div className="telemetry-cell" style={{ padding: '10px 12px' }}>
              <span className="telemetry-label">Estimated</span>
              <div
                className="font-mono"
                style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Clock size={12} aria-hidden="true" />
                {task.estimatedDurationMinutes}m
              </div>
            </div>

            <div className="telemetry-cell" style={{ padding: '10px 12px' }}>
              <span className="telemetry-label">Dynamic Score</span>
              <div
                className="font-mono"
                style={{
                  fontSize: '14px',
                  fontWeight: 600,
                  color: 'var(--primary)',
                }}
              >
                {priorityBreakdown.score}/100
              </div>
            </div>

            <div className="telemetry-cell" style={{ padding: '10px 12px' }}>
              <span className="telemetry-label">Deadline Risk</span>
              <div style={{ marginTop: '2px' }}>
                <RiskBadge
                  level={risk.level}
                  riskScore={risk.riskScore}
                  isOverdue={risk.isOverdue && !isCompleted}
                />
              </div>
            </div>
          </div>

          {/* Dynamic Score Breakdown Panel */}
          <div
            style={{
              padding: '15px',
              background: 'var(--bg-page)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '6px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontWeight: 700,
                  fontSize: '13.5px',
                  color: 'var(--primary)',
                }}
              >
                <Compass size={15} aria-hidden="true" /> Dynamic Priority Breakdown
              </div>
              <span
                className="font-mono"
                style={{ fontSize: '11px', color: 'var(--text-secondary)' }}
              >
                P = {weights.importance.toFixed(2)}I + {weights.urgency.toFixed(2)}U +{' '}
                {weights.dependency.toFixed(2)}D + {weights.risk.toFixed(2)}R +{' '}
                {weights.context.toFixed(2)}F
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
              {factorRows.map((row) => (
                <div key={row.label} style={{ fontSize: '12px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '8px',
                      marginBottom: '3px',
                    }}
                  >
                    <span>
                      <strong style={{ color: 'var(--text-primary)' }}>
                        {row.label}
                      </strong>{' '}
                      <span style={{ color: 'var(--text-secondary)' }}>
                        · {row.desc}
                      </span>
                    </span>
                    <span className="font-mono" style={{ fontWeight: 600 }}>
                      +{row.pts} pts
                    </span>
                  </div>
                  <div
                    style={{
                      height: '5px',
                      background: 'var(--bg-surface-elevated)',
                      borderRadius: 'var(--radius-full)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${row.value}%`,
                        height: '100%',
                        background: row.color,
                        borderRadius: 'var(--radius-full)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                fontSize: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                State Profile: {contextFitBreakdown.effectiveEnergy} Energy ·{' '}
                {contextFitBreakdown.effectiveFocus} Focus ·{' '}
                {contextFitBreakdown.effectiveMood} Mood
              </div>
              {contextFitBreakdown.reasons.map((r, idx) => (
                <div key={`cf-r-${idx}`} style={{ color: 'var(--state-easy-text)' }}>
                  ✓ {r}
                </div>
              ))}
              {contextFitBreakdown.mismatches.map((m, idx) => (
                <div key={`cf-m-${idx}`} style={{ color: 'var(--state-hard-text)' }}>
                  ! {m}
                </div>
              ))}
            </div>

            {priorityBreakdown.explanation.length > 0 && (
              <ul
                style={{
                  paddingLeft: '18px',
                  fontSize: '12px',
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                }}
              >
                {priorityBreakdown.explanation.map((exp, idx) => (
                  <li key={idx}>{exp}</li>
                ))}
              </ul>
            )}
          </div>

          {/* Dependency & Impact Analysis */}
          <div
            style={{
              padding: '14px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border)',
              fontSize: '12.5px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 700,
                marginBottom: 6,
                color: 'var(--text-primary)',
              }}
            >
              <Network size={15} aria-hidden="true" /> Dependency &amp; Impact Analysis
            </div>
            <div style={{ color: 'var(--text-secondary)', marginBottom: 8 }}>
              {impact.impactSummary}
            </div>
            <div
              style={{
                display: 'flex',
                gap: 16,
                fontSize: '12px',
                flexWrap: 'wrap',
              }}
            >
              <span>
                Direct Dependents:{' '}
                <strong className="font-mono">{impact.directDependentCount}</strong>
              </span>
              <span>
                Total Downstream:{' '}
                <strong className="font-mono">{impact.totalDownstreamCount}</strong>
              </span>
              <span>
                Longest Chain:{' '}
                <strong className="font-mono">
                  {impact.longestDownstreamChainLength} step(s)
                </strong>
              </span>
            </div>
            {impact.affectedTaskTitles.length > 0 && (
              <div style={{ marginTop: 8, fontSize: '12px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>
                  Affected downstream:{' '}
                </span>
                {impact.affectedTaskTitles.join(', ')}
              </div>
            )}
          </div>

          {/* Subtasks Checklist */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
              }}
            >
              <span
                style={{
                  fontSize: '13.5px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <ListTodo size={15} aria-hidden="true" /> Subtasks Checklist
              </span>
              <span className="font-mono" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                {task.subtasks?.filter((s) => s.completed).length || 0} /{' '}
                {task.subtasks?.length || 0}
              </span>
            </div>

            <form
              onSubmit={handleAddSub}
              style={{ display: 'flex', gap: 8, marginBottom: 10 }}
            >
              <input
                type="text"
                className="form-input"
                placeholder="Add subtask..."
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
              />
              <button type="submit" className="btn btn-secondary btn-sm">
                <Plus size={14} aria-hidden="true" /> Add
              </button>
            </form>

            {(task.subtasks || []).length > 0 && (
              <div
                className="ledger-list"
                style={{ maxHeight: '160px', overflowY: 'auto' }}
              >
                {(task.subtasks || []).map((sub) => (
                  <div
                    key={sub.id}
                    className="ledger-row"
                    style={{ padding: '8px 12px' }}
                  >
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        cursor: 'pointer',
                        flex: 1,
                        fontSize: '13px',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={sub.completed}
                        onChange={() => toggleSubtask(task.id, sub.id)}
                      />
                      <span
                        style={{
                          textDecoration: sub.completed ? 'line-through' : 'none',
                          color: sub.completed
                            ? 'var(--text-secondary)'
                            : 'var(--text-primary)',
                        }}
                      >
                        {sub.title}
                      </span>
                    </label>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => deleteSubtask(task.id, sub.id)}
                      style={{ padding: '3px 6px', color: 'var(--danger)' }}
                      title="Remove subtask"
                      aria-label={`Remove subtask "${sub.title}"`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onDelay(task)}
          >
            <History size={14} aria-hidden="true" /> Postpone
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onEdit(task)}
          >
            Edit Task
          </button>
          <button
            type="button"
            className={`btn ${isCompleted ? 'btn-secondary' : 'btn-primary'}`}
            onClick={() => toggleTaskStatus(task.id)}
          >
            {isCompleted ? 'Reopen Task' : 'Mark Completed'}
          </button>
        </div>
      </div>
    </div>
  );
};
