import { 
  Task, 
  UserContext, 
  WorkloadStatus 
} from '../types';

export class WorkloadEngine {
  /**
   * Calculates workload status for a given set of planned tasks and user context
   */
  public static calculateDailyWorkload(
    plannedTasks: Task[],
    context: UserContext
  ): WorkloadStatus {
    const totalPlannedMinutes = plannedTasks.reduce((acc, t) => {
      // Exclude completed tasks from active workload calculation
      if (t.status === 'Completed') return acc;
      return acc + (t.estimatedDurationMinutes || 30);
    }, 0);

    const availableTimeMinutes = context.availableTimeMinutes || 240;
    const dailyCapacityMinutes = context.dailyCapacityMinutes || 360;
    const bufferTimeMinutes = context.bufferTimeMinutes || 30;

    // Effective capacity accounts for reserved buffer time
    const effectiveCapacity = Math.max(0, dailyCapacityMinutes - bufferTimeMinutes);
    const remainingCapacityMinutes = Math.max(0, effectiveCapacity - totalPlannedMinutes);

    const utilizationPercentage = effectiveCapacity > 0
      ? Math.round((totalPlannedMinutes / effectiveCapacity) * 100)
      : 100;

    const isOverloaded = totalPlannedMinutes > effectiveCapacity;

    let warningMessage: string | undefined;
    if (isOverloaded) {
      const overBy = totalPlannedMinutes - effectiveCapacity;
      warningMessage = `⚠️ Capacity Exceeded: Planned work (${totalPlannedMinutes}m) exceeds daily limit (${effectiveCapacity}m including ${bufferTimeMinutes}m buffer) by ${overBy} minutes.`;
    } else if (utilizationPercentage >= 85) {
      warningMessage = `High workload: You are at ${utilizationPercentage}% of your daily capacity. Consider saving space for unexpected tasks.`;
    }

    return {
      totalPlannedMinutes,
      availableTimeMinutes,
      dailyCapacityMinutes,
      remainingCapacityMinutes,
      utilizationPercentage,
      isOverloaded,
      warningMessage,
    };
  }

  /**
   * Checks if a new task can fit into remaining available time without overload
   */
  public static canFitTask(
    task: Task,
    currentPlannedTasks: Task[],
    context: UserContext
  ): { canFit: boolean; remainingAfterMinutes: number; warning?: string } {
    const status = this.calculateDailyWorkload(currentPlannedTasks, context);
    const taskDuration = task.estimatedDurationMinutes || 30;
    const remainingAfter = status.remainingCapacityMinutes - taskDuration;

    if (remainingAfter < 0) {
      return {
        canFit: false,
        remainingAfterMinutes: remainingAfter,
        warning: `Adding "${task.title}" (${taskDuration}m) would exceed your daily capacity by ${Math.abs(remainingAfter)}m.`,
      };
    }

    return {
      canFit: true,
      remainingAfterMinutes: remainingAfter,
    };
  }
}
