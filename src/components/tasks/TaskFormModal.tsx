import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  AlertCircle,
  Repeat,
  Network,
  ListPlus,
  HelpCircle,
} from 'lucide-react';
import {
  Task,
  TaskPriority,
  TaskStatus,
  RecurrenceFrequency,
  Subtask,
  EnergyLevel,
  FocusLevel,
  MoodLevel,
} from '../../types';
import { useTodo } from '../../context/TodoContext';
import { DependencyEngine, DelayAnalysisEngine } from '../../intelligence';

interface TaskFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  taskToEdit?: Task | null;
}

export const TaskFormModal: React.FC<TaskFormModalProps> = ({
  isOpen,
  onClose,
  taskToEdit,
}) => {
  const { tasks, categories, userSettings, createTask, updateTask, addCategory } =
    useTodo();

  const isEditing = Boolean(taskToEdit);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [status, setStatus] = useState<TaskStatus>('Pending');
  const [dueDate, setDueDate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [estimatedDurationMinutes, setEstimatedDurationMinutes] = useState(45);
  const [actualDurationMinutes, setActualDurationMinutes] = useState(0);
  const [energyRequired, setEnergyRequired] = useState<EnergyLevel | ''>('');
  const [focusRequired, setFocusRequired] = useState<FocusLevel | ''>('');
  const [idealMood, setIdealMood] = useState<MoodLevel | 'Any' | ''>('');
  const [tagsInput, setTagsInput] = useState('');
  const [notes, setNotes] = useState('');

  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceFreq, setRecurrenceFreq] =
    useState<RecurrenceFrequency>('Daily');
  const [recurrenceInterval, setRecurrenceInterval] = useState(1);
  const [recurrencePaused, setRecurrencePaused] = useState(false);

  const [selectedDependencies, setSelectedDependencies] = useState<string[]>([]);
  const [dependencyError, setDependencyError] = useState<string | null>(null);

  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState('#49634F');

  const [durationSuggestion, setDurationSuggestion] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (taskToEdit) {
      setTitle(taskToEdit.title);
      setDescription(taskToEdit.description || '');
      setCategoryId(taskToEdit.categoryId || categories[0]?.id || '');
      setPriority(taskToEdit.priority);
      setStatus(taskToEdit.status);
      setDueDate(taskToEdit.dueDate || '');
      setStartDate(taskToEdit.startDate || '');
      setEstimatedDurationMinutes(taskToEdit.estimatedDurationMinutes || 45);
      setActualDurationMinutes(taskToEdit.actualDurationMinutes || 0);
      setEnergyRequired(taskToEdit.energyRequired || '');
      setFocusRequired(taskToEdit.focusRequired || '');
      setIdealMood(taskToEdit.idealMood || '');
      setTagsInput((taskToEdit.tags || []).join(', '));
      setNotes(taskToEdit.notes || '');
      setSubtasks(taskToEdit.subtasks || []);
      setSelectedDependencies(taskToEdit.dependencyIds || []);

      if (taskToEdit.recurrence) {
        setIsRecurring(true);
        setRecurrenceFreq(taskToEdit.recurrence.frequency);
        setRecurrenceInterval(taskToEdit.recurrence.intervalDays || 1);
        setRecurrencePaused(taskToEdit.recurrence.isPaused || false);
      } else {
        setIsRecurring(false);
      }
    } else {
      const today = new Date().toISOString().split('T')[0];
      setTitle('');
      setDescription('');
      setCategoryId(categories[0]?.id || '');
      setPriority('Medium');
      setStatus('Pending');
      setDueDate(today);
      setStartDate('');
      setEstimatedDurationMinutes(
        userSettings.defaultEstimatedDurationMinutes || 45
      );
      setActualDurationMinutes(0);
      setEnergyRequired('');
      setFocusRequired('');
      setIdealMood('');
      setTagsInput('');
      setNotes('');
      setSubtasks([]);
      setSelectedDependencies([]);
      setIsRecurring(false);
      setRecurrenceFreq('Daily');
      setRecurrenceInterval(1);
      setRecurrencePaused(false);
    }
    setDependencyError(null);
  }, [taskToEdit, isOpen, categories, userSettings]);

  useEffect(() => {
    if (title.trim().length > 3) {
      const completedTasks = tasks.filter((t) => t.status === 'Completed');
      const benchmark = DelayAnalysisEngine.suggestRealisticDuration(
        title,
        estimatedDurationMinutes,
        completedTasks
      );
      setDurationSuggestion(
        benchmark.hasBenchmark ? benchmark.benchmarkExplanation : null
      );
    } else {
      setDurationSuggestion(null);
    }
  }, [title, estimatedDurationMinutes, tasks]);

  if (!isOpen) return null;

  const handleAddSubtask = () => {
    if (!newSubtaskTitle.trim()) return;
    const newSub: Subtask = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: newSubtaskTitle.trim(),
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setSubtasks([...subtasks, newSub]);
    setNewSubtaskTitle('');
  };

  const handleRemoveSubtask = (id: string) => {
    setSubtasks(subtasks.filter((s) => s.id !== id));
  };

  const handleToggleDependency = (prereqId: string) => {
    setDependencyError(null);
    if (selectedDependencies.includes(prereqId)) {
      setSelectedDependencies(
        selectedDependencies.filter((id) => id !== prereqId)
      );
    } else {
      const currentTaskId = taskToEdit ? taskToEdit.id : 'temp_new_task';
      const validation = DependencyEngine.validateNewDependency(
        tasks,
        prereqId,
        currentTaskId
      );
      if (!validation.isValid) {
        setDependencyError(validation.error || 'Cycle detected.');
        return;
      }
      setSelectedDependencies([...selectedDependencies, prereqId]);
    }
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    const cat = addCategory(newCategoryName.trim(), newCategoryColor);
    setCategoryId(cat.id);
    setNewCategoryName('');
    setIsAddingCategory(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const recurrenceConfig = isRecurring
      ? {
          frequency: recurrenceFreq,
          intervalDays: recurrenceInterval,
          isPaused: recurrencePaused,
          nextDueDate: null,
          stopAfterOccurrences: null,
          occurrencesGenerated: taskToEdit?.recurrence?.occurrencesGenerated || 1,
        }
      : null;

    if (isEditing && taskToEdit) {
      updateTask(taskToEdit.id, {
        title: title.trim(),
        description: description.trim(),
        categoryId,
        priority,
        status,
        dueDate,
        startDate: startDate || undefined,
        estimatedDurationMinutes: Number(estimatedDurationMinutes) || 30,
        actualDurationMinutes: Number(actualDurationMinutes) || 0,
        energyRequired: energyRequired || undefined,
        focusRequired: focusRequired || undefined,
        idealMood: idealMood || undefined,
        tags,
        subtasks,
        recurrence: recurrenceConfig,
        dependencyIds: selectedDependencies,
        notes: notes.trim(),
      });
    } else {
      createTask({
        title: title.trim(),
        description: description.trim(),
        categoryId: categoryId || categories[0]?.id || 'cat_other',
        priority,
        status,
        dueDate,
        startDate: startDate || undefined,
        estimatedDurationMinutes: Number(estimatedDurationMinutes) || 30,
        actualDurationMinutes: 0,
        energyRequired: energyRequired || undefined,
        focusRequired: focusRequired || undefined,
        idealMood: idealMood || undefined,
        tags,
        subtasks,
        recurrence: recurrenceConfig,
        dependencyIds: selectedDependencies,
        notes: notes.trim(),
      });
    }

    onClose();
  };

  const candidatePrerequisites = tasks.filter(
    (t) => !taskToEdit || t.id !== taskToEdit.id
  );

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-form-title"
    >
      <form
        onSubmit={handleSubmit}
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="task-form-title" style={{ fontSize: '17px', fontWeight: 700 }}>
            {isEditing ? 'Edit Task' : 'Create New Task'}
          </h2>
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
          {/* Title */}
          <div className="form-group">
            <label className="form-label" htmlFor="task-title">
              Task Title <span style={{ color: 'var(--danger)' }}>*</span>
            </label>
            <input
              id="task-title"
              type="text"
              required
              className="form-input"
              placeholder="e.g. Implement OAuth authentication flow"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </div>

          {/* Category & Priority Row */}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="task-category">
                Category
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <select
                  id="task-category"
                  className="form-select"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setIsAddingCategory(!isAddingCategory)}
                  title="Add new custom category"
                  aria-label="Add new custom category"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="task-priority">
                Original Priority
              </label>
              <select
                id="task-priority"
                className="form-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
              >
                <option value="Low">Low (30 pts)</option>
                <option value="Medium">Medium (55 pts)</option>
                <option value="High">High (80 pts)</option>
                <option value="Urgent">Urgent (100 pts)</option>
              </select>
            </div>
          </div>

          {isAddingCategory && (
            <div
              className="surface-tonal"
              style={{
                padding: '10px 12px',
                display: 'flex',
                gap: '8px',
                alignItems: 'center',
                flexWrap: 'wrap',
              }}
            >
              <input
                type="text"
                className="form-input"
                placeholder="New Category Name"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                style={{ flex: '1 1 160px' }}
              />
              <input
                type="color"
                value={newCategoryColor}
                onChange={(e) => setNewCategoryColor(e.target.value)}
                style={{
                  width: '34px',
                  height: '34px',
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                  borderRadius: 'var(--radius-sm)',
                }}
                title="Category Color"
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleCreateCategory}
              >
                Add
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setIsAddingCategory(false)}
              >
                Cancel
              </button>
            </div>
          )}

          {/* Dates & Duration Row */}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="task-due-date">
                Due Date <span style={{ color: 'var(--danger)' }}>*</span>
              </label>
              <input
                id="task-due-date"
                type="date"
                required
                className="form-input"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="task-duration">
                Estimated Duration (Minutes)
              </label>
              <input
                id="task-duration"
                type="number"
                min="5"
                max="1440"
                step="5"
                className="form-input"
                value={estimatedDurationMinutes}
                onChange={(e) =>
                  setEstimatedDurationMinutes(Number(e.target.value))
                }
              />
            </div>
          </div>

          {durationSuggestion && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--info-light)',
                border: '1px solid var(--state-moderate-border)',
                fontSize: '12px',
                color: 'var(--state-moderate-text)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
              }}
            >
              <HelpCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>{durationSuggestion}</div>
            </div>
          )}

          {/* Cognitive / Difficulty Requirements */}
          <div
            className="surface-tonal"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '12px',
              padding: '12px',
            }}
          >
            <div className="form-group">
              <label
                className="form-label"
                htmlFor="task-energy"
                style={{ fontSize: '12px' }}
              >
                Required Energy
              </label>
              <select
                id="task-energy"
                className="form-select"
                value={energyRequired}
                onChange={(e) =>
                  setEnergyRequired(e.target.value as EnergyLevel | '')
                }
              >
                <option value="">Auto-detect</option>
                <option value="Low">Low Energy</option>
                <option value="Medium">Medium Energy</option>
                <option value="High">High Energy</option>
              </select>
            </div>

            <div className="form-group">
              <label
                className="form-label"
                htmlFor="task-focus"
                style={{ fontSize: '12px' }}
              >
                Required Focus
              </label>
              <select
                id="task-focus"
                className="form-select"
                value={focusRequired}
                onChange={(e) =>
                  setFocusRequired(e.target.value as FocusLevel | '')
                }
              >
                <option value="">Auto-detect</option>
                <option value="Low">Low Focus</option>
                <option value="Medium">Medium Focus</option>
                <option value="High">High Focus</option>
              </select>
            </div>

            <div className="form-group">
              <label
                className="form-label"
                htmlFor="task-mood"
                style={{ fontSize: '12px' }}
              >
                Best Mood Fit
              </label>
              <select
                id="task-mood"
                className="form-select"
                value={idealMood}
                onChange={(e) =>
                  setIdealMood(e.target.value as MoodLevel | 'Any' | '')
                }
              >
                <option value="">Auto-detect</option>
                <option value="Any">Any Mood</option>
                <option value="Low">Low Mood (Quick Win)</option>
                <option value="Neutral">Neutral Mood</option>
                <option value="Good">Good Mood (Deep / Creative)</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div className="form-group">
            <label className="form-label" htmlFor="task-description">
              Description
            </label>
            <textarea
              id="task-description"
              className="form-textarea"
              rows={2}
              placeholder="Context, requirements, and acceptance criteria..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Subtasks */}
          <div className="form-group">
            <label
              className="form-label"
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <ListPlus size={15} aria-hidden="true" /> Subtasks &amp; Checklist (
              {subtasks.filter((s) => s.completed).length}/{subtasks.length})
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Add subtask item..."
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleAddSubtask}
              >
                Add
              </button>
            </div>

            {subtasks.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '5px',
                  marginTop: '6px',
                  maxHeight: '120px',
                  overflowY: 'auto',
                }}
              >
                {subtasks.map((sub) => (
                  <div
                    key={sub.id}
                    className="surface-tonal"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '6px 10px',
                      fontSize: '12.5px',
                    }}
                  >
                    <span
                      style={{
                        textDecoration: sub.completed ? 'line-through' : 'none',
                      }}
                    >
                      {sub.title}
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleRemoveSubtask(sub.id)}
                      style={{ padding: '2px 5px', color: 'var(--danger)' }}
                      title="Remove subtask"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Prerequisites */}
          <div className="form-group">
            <label
              className="form-label"
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Network size={15} aria-hidden="true" /> Prerequisites (Tasks that must
              complete first)
            </label>
            {candidatePrerequisites.length === 0 ? (
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                No other tasks available to depend on.
              </span>
            ) : (
              <div
                style={{
                  maxHeight: '115px',
                  overflowY: 'auto',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '6px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '3px',
                  background: 'var(--bg-page)',
                }}
              >
                {candidatePrerequisites.map((cand) => {
                  const isChecked = selectedDependencies.includes(cand.id);
                  return (
                    <label
                      key={cand.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '5px 8px',
                        borderRadius: '4px',
                        fontSize: '12.5px',
                        cursor: 'pointer',
                        background: isChecked
                          ? 'var(--primary-light)'
                          : 'transparent',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleToggleDependency(cand.id)}
                      />
                      <span style={{ fontWeight: isChecked ? 600 : 400 }}>
                        {cand.title}{' '}
                        <span style={{ color: 'var(--text-secondary)' }}>
                          ({cand.status})
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
            {dependencyError && (
              <div
                style={{
                  color: 'var(--danger)',
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  marginTop: 4,
                }}
              >
                <AlertCircle size={14} aria-hidden="true" /> {dependencyError}
              </div>
            )}
          </div>

          {/* Recurrence */}
          <div
            className="surface-tonal"
            style={{
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                cursor: 'pointer',
                fontSize: '13.5px',
                fontWeight: 600,
              }}
            >
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
              />
              <Repeat size={15} aria-hidden="true" /> Recurring Schedule
            </label>

            {isRecurring && (
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="recurrence-freq">
                    Frequency
                  </label>
                  <select
                    id="recurrence-freq"
                    className="form-select"
                    value={recurrenceFreq}
                    onChange={(e) =>
                      setRecurrenceFreq(e.target.value as RecurrenceFrequency)
                    }
                  >
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Bi-weekly">Bi-weekly (14 days)</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Custom">Custom Interval</option>
                  </select>
                </div>

                {recurrenceFreq === 'Custom' && (
                  <div className="form-group">
                    <label className="form-label" htmlFor="recurrence-interval">
                      Interval (Days)
                    </label>
                    <input
                      id="recurrence-interval"
                      type="number"
                      min="1"
                      max="365"
                      className="form-input"
                      value={recurrenceInterval}
                      onChange={(e) =>
                        setRecurrenceInterval(Number(e.target.value))
                      }
                    />
                  </div>
                )}

                <div className="form-group" style={{ justifyContent: 'center' }}>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '13px',
                      cursor: 'pointer',
                      marginTop: '20px',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={recurrencePaused}
                      onChange={(e) => setRecurrencePaused(e.target.checked)}
                    />
                    Pause Recurrence
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Tags */}
          <div className="form-group">
            <label className="form-label" htmlFor="task-tags">
              Tags (comma separated)
            </label>
            <input
              id="task-tags"
              type="text"
              className="form-input"
              placeholder="e.g. frontend, react, sprint-4"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
            />
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {isEditing ? 'Save Changes' : 'Create Task'}
          </button>
        </div>
      </form>
    </div>
  );
};
