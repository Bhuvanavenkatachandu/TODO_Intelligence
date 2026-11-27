import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  ArrowUpDown,
  Plus,
  X,
  CheckCircle2,
  Circle,
  Lock,
  Calendar,
  Clock,
  History,
  Pencil,
  Trash2,
  ListTodo,
  Network,
} from 'lucide-react';
import { useTodo } from '../context/TodoContext';
import { Task, TaskPriority } from '../types';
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

interface MyTasksViewProps {
  onSelectTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDelayTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onOpenCreateTask: () => void;
}

export const MyTasksView: React.FC<MyTasksViewProps> = ({
  onSelectTask,
  onEditTask,
  onDelayTask,
  onDeleteTask,
  onOpenCreateTask,
}) => {
  const {
    tasks,
    categories,
    userContext,
    userSettings,
    toggleTaskStatus,
  } = useTodo();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedPriority, setSelectedPriority] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<
    'dynamicScore' | 'contextFit' | 'dueDate' | 'priority' | 'duration'
  >('dynamicScore');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const statusCounts = useMemo(() => {
    const active = tasks.filter((t) => t.status !== 'Completed').length;
    const pending = tasks.filter((t) => t.status === 'Pending').length;
    const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
    const blocked = tasks.filter((t) => t.status === 'Blocked').length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    return {
      all: tasks.length,
      Active: active,
      Pending: pending,
      'In Progress': inProgress,
      Blocked: blocked,
      Completed: completed,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks
      .filter((t) => {
        if (searchQuery.trim()) {
          const query = searchQuery.toLowerCase();
          const matchTitle = t.title.toLowerCase().includes(query);
          const matchDesc = (t.description || '').toLowerCase().includes(query);
          const matchTags = (t.tags || []).some((tag) =>
            tag.toLowerCase().includes(query)
          );
          if (!matchTitle && !matchDesc && !matchTags) return false;
        }

        if (selectedCategory !== 'all' && t.categoryId !== selectedCategory) {
          return false;
        }

        if (selectedPriority !== 'all' && t.priority !== selectedPriority) {
          return false;
        }

        if (selectedStatus !== 'all') {
          if (selectedStatus === 'Active' && t.status === 'Completed')
            return false;
          if (selectedStatus === 'Completed' && t.status !== 'Completed')
            return false;
          if (
            selectedStatus !== 'Active' &&
            selectedStatus !== 'Completed' &&
            t.status !== selectedStatus
          ) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        let comparison = 0;

        if (sortBy === 'dynamicScore') {
          const scoreA = PriorityEngine.calculateDynamicPriority(a, userContext, {
            weights: userSettings.priorityWeights,
          }).score;
          const scoreB = PriorityEngine.calculateDynamicPriority(b, userContext, {
            weights: userSettings.priorityWeights,
          }).score;
          comparison = scoreA - scoreB;
        } else if (sortBy === 'contextFit') {
          const fitA = PriorityEngine.calculateContextFit(a, userContext);
          const fitB = PriorityEngine.calculateContextFit(b, userContext);
          comparison = fitA - fitB;
        } else if (sortBy === 'dueDate') {
          const dateA = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
          const dateB = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
          comparison = dateA - dateB;
        } else if (sortBy === 'priority') {
          const pOrder: Record<TaskPriority, number> = {
            Urgent: 4,
            High: 3,
            Medium: 2,
            Low: 1,
          };
          comparison = pOrder[a.priority] - pOrder[b.priority];
        } else if (sortBy === 'duration') {
          comparison =
            (a.estimatedDurationMinutes || 0) -
            (b.estimatedDurationMinutes || 0);
        }

        return sortOrder === 'desc' ? -comparison : comparison;
      });
  }, [
    tasks,
    searchQuery,
    selectedCategory,
    selectedPriority,
    selectedStatus,
    sortBy,
    sortOrder,
    userContext,
    userSettings,
  ]);

  const hasActiveFilters =
    searchQuery !== '' ||
    selectedCategory !== 'all' ||
    selectedPriority !== 'all' ||
    selectedStatus !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedPriority('all');
    setSelectedStatus('all');
  };

  const statusOptions = [
    { key: 'all', label: 'All Tasks', count: statusCounts.all },
    { key: 'Active', label: 'Active', count: statusCounts.Active },
    { key: 'Pending', label: 'Pending', count: statusCounts.Pending },
    {
      key: 'In Progress',
      label: 'In Progress',
      count: statusCounts['In Progress'],
    },
    { key: 'Blocked', label: 'Blocked', count: statusCounts.Blocked },
    { key: 'Completed', label: 'Completed', count: statusCounts.Completed },
  ];

  return (
    <div className="tasks-workbench">
      {/* Left Sticky Warm-Stone Facet Rail */}
      <aside className="tasks-facet-rail" aria-label="Task filters and sorting">
        <div style={{ position: 'relative' }}>
          <Search
            size={14}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-secondary)',
            }}
          />
          <input
            type="text"
            className="form-input"
            style={{ paddingLeft: '31px', fontSize: '12.5px' }}
            placeholder="Search tasks or tags..."
            aria-label="Search tasks"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* High-Contrast Charcoal Selected Status Facet */}
        <div>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              color: 'var(--text-secondary)',
              marginBottom: '6px',
            }}
          >
            Status
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            {statusOptions.map((opt) => {
              const active = selectedStatus === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSelectedStatus(opt.key)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6.5px 10px',
                    borderRadius: 'var(--radius-sm)',
                    border: active
                      ? '1px solid var(--bg-charcoal)'
                      : '1px solid transparent',
                    background: active ? 'var(--bg-charcoal)' : 'transparent',
                    color: active
                      ? 'var(--text-on-charcoal)'
                      : 'var(--text-primary)',
                    fontWeight: active ? 700 : 500,
                    fontSize: '12.5px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.14s ease',
                  }}
                >
                  <span>{opt.label}</span>
                  <span
                    className="font-mono"
                    style={{
                      fontSize: '11px',
                      padding: '0 6px',
                      borderRadius: 'var(--radius-full)',
                      background: active
                        ? 'var(--accent)'
                        : 'var(--bg-surface)',
                      color: active ? '#FFFFFF' : 'var(--text-secondary)',
                    }}
                  >
                    {opt.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Category & Priority Selectors */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div className="form-group">
            <label
              htmlFor="tasks-cat-filter"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '10px',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: 'var(--text-secondary)',
              }}
            >
              Category
            </label>
            <select
              id="tasks-cat-filter"
              className="form-select"
              style={{ padding: '6px 9px', fontSize: '12.5px' }}
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label
              htmlFor="tasks-prio-filter"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '10px',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: 'var(--text-secondary)',
              }}
            >
              Priority
            </label>
            <select
              id="tasks-prio-filter"
              className="form-select"
              style={{ padding: '6px 9px', fontSize: '12.5px' }}
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
            >
              <option value="all">All Priorities</option>
              <option value="Urgent">Urgent</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          <div className="form-group">
            <label
              htmlFor="tasks-sort-select"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '10px',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: 'var(--text-secondary)',
              }}
            >
              Sort Order
            </label>
            <div style={{ display: 'flex', gap: '6px' }}>
              <select
                id="tasks-sort-select"
                className="form-select"
                style={{ padding: '6px 9px', fontSize: '12.5px', flex: 1 }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              >
                <option value="dynamicScore">Dynamic Score</option>
                <option value="contextFit">Mood/Energy/Focus Fit</option>
                <option value="dueDate">Due Date</option>
                <option value="priority">Priority</option>
                <option value="duration">Duration</option>
              </select>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')
                }
                title={`Sorting ${sortOrder === 'desc' ? 'Descending' : 'Ascending'}`}
                aria-label={`Toggle sort direction (${sortOrder === 'desc' ? 'Descending' : 'Ascending'})`}
                style={{ padding: '6px 8px' }}
              >
                <ArrowUpDown size={13} />
              </button>
            </div>
          </div>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={clearFilters}
          >
            <X size={13} aria-hidden="true" /> Clear all filters
          </button>
        )}
      </aside>

      {/* Main Columnar Task Ledger */}
      <section aria-label="Task Ledger" style={{ minWidth: 0 }}>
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
            <h2 className="section-title">
              Task Ledger ({filteredTasks.length} of {tasks.length})
            </h2>
            <p className="section-subtitle">
              Sorted by{' '}
              {sortBy === 'dynamicScore'
                ? 'Dynamic Priority Score'
                : sortBy === 'contextFit'
                  ? 'Mood, Energy & Focus Fit'
                  : sortBy}{' '}
              ({sortOrder.toUpperCase()})
            </p>
          </div>

          {/* Secondary button so global + New Task stays the primary green CTA */}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onOpenCreateTask}
          >
            <Plus size={14} aria-hidden="true" />
            <span>Add Task</span>
          </button>
        </div>

        {filteredTasks.length === 0 ? (
          <div
            className="card"
            style={{
              padding: '40px 20px',
              textAlign: 'center',
              color: 'var(--text-secondary)',
            }}
          >
            <Filter
              size={28}
              style={{ margin: '0 auto 10px', opacity: 0.5 }}
              aria-hidden="true"
            />
            <h3
              className="font-serif"
              style={{
                fontSize: '19px',
                fontWeight: 600,
                color: 'var(--text-primary)',
              }}
            >
              No matching tasks found
            </h3>
            <p style={{ fontSize: '13px', marginTop: 4 }}>
              {hasActiveFilters
                ? 'Adjust your filters or search query.'
                : 'Create your first task to start organizing.'}
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={hasActiveFilters ? clearFilters : onOpenCreateTask}
              style={{ marginTop: 14 }}
            >
              {hasActiveFilters ? 'Reset Filters' : 'Create Task'}
            </button>
          </div>
        ) : (
          <div className="ledger-list">
            <div className="tasks-ledger-header" aria-hidden="true">
              <span>Task</span>
              <span>Category</span>
              <span>Priority</span>
              <span>Difficulty</span>
              <span>Deadline</span>
              <span>Time</span>
              <span style={{ textAlign: 'right' }}>Score</span>
            </div>

            {filteredTasks.map((t) => {
              const isCompleted = t.status === 'Completed';
              const isBlocked = t.status === 'Blocked';
              const isInProgress = t.status === 'In Progress';
              const category = categories.find(
                (c) => c.id === t.categoryId
              ) || { name: 'General', color: '#73786F' };

              const blockedDownstream = DependencyEngine.getTasksBlockedBy(
                t.id,
                tasks
              );
              const incompletePrereqs =
                DependencyEngine.getIncompletePrerequisites(t, tasks);
              const risk = DeadlineRiskEngine.assessRisk(t, {
                hasIncompletePrerequisites: incompletePrereqs.length > 0,
                incompletePrerequisiteCount: incompletePrereqs.length,
                context: userContext,
              });
              const priorityBreakdown =
                PriorityEngine.calculateDynamicPriority(t, userContext, {
                  blockedDownstreamCount: blockedDownstream.length,
                  delayRiskScore: risk.riskScore,
                  weights: userSettings.priorityWeights,
                });
              const contextFit = PriorityEngine.evaluateContextFit(
                t,
                userContext
              );

              const totalSubtasks = t.subtasks?.length || 0;
              const completedSubtasks =
                t.subtasks?.filter((s) => s.completed).length || 0;
              const isOverdue = risk.isOverdue && !isCompleted;
              const formattedDue = t.dueDate
                ? new Date(t.dueDate).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })
                : 'None';

              return (
                <div
                  key={t.id}
                  className="tasks-ledger-row"
                  style={{
                    opacity: isCompleted ? 0.68 : 1,
                    borderLeft: `3px solid ${
                      isBlocked || isOverdue
                        ? 'var(--state-difficult-text)'
                        : isInProgress
                          ? 'var(--primary)'
                          : 'transparent'
                    }`,
                  }}
                >
                  {/* Column 1: Toggle, Title, Subtasks/Deps */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px',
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
                        marginTop: 1,
                        color: isCompleted
                          ? 'var(--success)'
                          : isBlocked
                            ? 'var(--danger)'
                            : 'var(--text-secondary)',
                        flexShrink: 0,
                      }}
                    >
                      {isCompleted ? (
                        <CheckCircle2 size={18} color="var(--success)" />
                      ) : isBlocked ? (
                        <Lock size={16} color="var(--danger)" />
                      ) : (
                        <Circle size={18} />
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
                          wordBreak: 'break-word',
                        }}
                      >
                        {t.title}
                      </button>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          flexWrap: 'wrap',
                          marginTop: '2px',
                          fontSize: '11px',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {isInProgress && (
                          <span className="badge badge-inprogress">
                            In Progress
                          </span>
                        )}
                        {isBlocked && (
                          <span className="badge badge-blocked">Blocked</span>
                        )}
                        {totalSubtasks > 0 && (
                          <span
                            className="font-mono"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                            }}
                          >
                            <ListTodo size={11} aria-hidden="true" />{' '}
                            {completedSubtasks}/{totalSubtasks}
                          </span>
                        )}
                        {incompletePrereqs.length > 0 && (
                          <span
                            style={{
                              color: 'var(--danger)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                            }}
                          >
                            <Network size={11} aria-hidden="true" />{' '}
                            {incompletePrereqs.length} blocker(s)
                          </span>
                        )}
                        {blockedDownstream.length > 0 && (
                          <span
                            style={{
                              color: 'var(--warning)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                            }}
                          >
                            <Network size={11} aria-hidden="true" /> blocks{' '}
                            {blockedDownstream.length}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Column 2: Category */}
                  <div>
                    <CategoryChip name={category.name} color={category.color} />
                  </div>

                  {/* Column 3: Priority */}
                  <div>
                    <PriorityBadge priority={t.priority} />
                  </div>

                  {/* Column 4: Difficulty */}
                  <div>
                    <DifficultyBadge
                      energy={contextFit.effectiveEnergy}
                      focus={contextFit.effectiveFocus}
                      compact
                    />
                  </div>

                  {/* Column 5: Deadline & Risk */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '3px',
                      alignItems: 'flex-start',
                    }}
                  >
                    <span
                      className="font-mono"
                      style={{
                        fontSize: '11.5px',
                        color: isOverdue
                          ? 'var(--danger)'
                          : 'var(--text-primary)',
                        fontWeight: isOverdue ? 600 : 500,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <Calendar size={11} aria-hidden="true" /> {formattedDue}
                    </span>
                    {!isCompleted &&
                      userSettings.showRiskScores &&
                      risk.level !== 'Low' && (
                        <RiskBadge
                          level={risk.level}
                          riskScore={risk.riskScore}
                          isOverdue={isOverdue}
                        />
                      )}
                  </div>

                  {/* Column 6: Duration */}
                  <div
                    className="font-mono"
                    style={{
                      fontSize: '11.5px',
                      color: 'var(--text-secondary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                    }}
                  >
                    <Clock size={11} aria-hidden="true" />{' '}
                    {t.estimatedDurationMinutes || 30}m
                  </div>

                  {/* Column 7: Score & Row Actions */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      gap: '3px',
                    }}
                  >
                    {!isCompleted && (
                      <span
                        className="font-mono"
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: 'var(--radius-full)',
                          background: 'var(--primary-light)',
                          color: 'var(--primary)',
                          marginRight: '2px',
                        }}
                        title={`Dynamic Score: ${priorityBreakdown.score}/100`}
                      >
                        {priorityBreakdown.score}
                      </span>
                    )}
                    {!isCompleted && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onDelayTask(t)}
                        title="Postpone task"
                        aria-label={`Postpone "${t.title}"`}
                        style={{ padding: '4px' }}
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
                      style={{ padding: '4px' }}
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
                      style={{ padding: '4px', color: 'var(--danger)' }}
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
    </div>
  );
};
