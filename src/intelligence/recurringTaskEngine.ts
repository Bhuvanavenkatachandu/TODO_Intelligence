import { 
  Task, 
  RecurrenceConfig, 
  RecurrenceFrequency 
} from '../types';

export class RecurringTaskEngine {
  /**
   * Calculates the next due date based on current due date and recurrence frequency
   */
  public static calculateNextDueDate(
    currentDueDateStr: string,
    frequency: RecurrenceFrequency,
    intervalDays?: number
  ): string {
    const d = new Date(currentDueDateStr);
    if (isNaN(d.getTime())) {
      const fallback = new Date();
      return fallback.toISOString().split('T')[0];
    }

    switch (frequency) {
      case 'Daily':
        d.setDate(d.getDate() + 1);
        break;
      case 'Weekly':
        d.setDate(d.getDate() + 7);
        break;
      case 'Bi-weekly':
        d.setDate(d.getDate() + 14);
        break;
      case 'Monthly':
        d.setMonth(d.getMonth() + 1);
        break;
      case 'Custom':
        d.setDate(d.getDate() + (intervalDays && intervalDays > 0 ? intervalDays : 1));
        break;
      default:
        d.setDate(d.getDate() + 1);
    }

    return d.toISOString().split('T')[0];
  }

  /**
   * Handles completion of a recurring task:
   * 1. Preserves completed task as historical record.
   * 2. Checks if recurrence is paused or max occurrences reached.
   * 3. Prevents duplicate generation if an active occurrence already exists.
   * 4. Spawns next pending occurrence with reset subtasks and clear history.
   */
  public static handleTaskCompletion(
    completedTask: Task,
    existingTasks: Task[]
  ): { nextOccurrence: Task | null; message?: string } {
    const config = completedTask.recurrence;
    if (!config) {
      return { nextOccurrence: null };
    }

    if (config.isPaused) {
      return { 
        nextOccurrence: null, 
        message: 'Recurrence is currently paused. No next occurrence generated.' 
      };
    }

    const nextCount = (config.occurrencesGenerated || 1) + 1;
    if (config.stopAfterOccurrences && nextCount > config.stopAfterOccurrences) {
      return { 
        nextOccurrence: null, 
        message: `Reached maximum recurrence occurrences (${config.stopAfterOccurrences}). Recurrence completed.` 
      };
    }

    const nextDue = this.calculateNextDueDate(
      completedTask.dueDate,
      config.frequency,
      config.intervalDays
    );

    // Rule: Prevent duplicate occurrence creation
    // Check if an incomplete task with same base title and due date already exists
    const duplicateExists = existingTasks.some((t) => 
      t.id !== completedTask.id &&
      t.title.trim().toLowerCase() === completedTask.title.trim().toLowerCase() &&
      t.dueDate === nextDue &&
      t.status !== 'Completed'
    );

    if (duplicateExists) {
      return { 
        nextOccurrence: null, 
        message: `An active occurrence for "${completedTask.title}" due on ${nextDue} already exists.` 
      };
    }

    const nextConfig: RecurrenceConfig = {
      ...config,
      occurrencesGenerated: nextCount,
      nextDueDate: this.calculateNextDueDate(nextDue, config.frequency, config.intervalDays),
    };

    // Subtasks reset for next occurrence
    const resetSubtasks = (completedTask.subtasks || []).map((s) => ({
      ...s,
      id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      completed: false,
    }));

    const nextTask: Task = {
      ...completedTask,
      id: `task_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      status: 'Pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      dueDate: nextDue,
      completedAt: null,
      actualDurationMinutes: 0,
      delayHistory: [],
      subtasks: resetSubtasks,
      recurrence: nextConfig,
    };

    return {
      nextOccurrence: nextTask,
      message: `Next ${config.frequency.toLowerCase()} occurrence scheduled for ${nextDue}.`,
    };
  }

  /**
   * Skips current occurrence and advances due date to next period
   */
  public static skipOccurrence(task: Task): Task {
    if (!task.recurrence) return task;

    const nextDue = this.calculateNextDueDate(
      task.dueDate,
      task.recurrence.frequency,
      task.recurrence.intervalDays
    );

    return {
      ...task,
      dueDate: nextDue,
      updatedAt: new Date().toISOString(),
      recurrence: {
        ...task.recurrence,
        nextDueDate: this.calculateNextDueDate(
          nextDue,
          task.recurrence.frequency,
          task.recurrence.intervalDays
        ),
      },
    };
  }
}
