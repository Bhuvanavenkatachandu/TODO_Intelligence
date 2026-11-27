import { 
  Task, 
  TaskImpactAnalysis 
} from '../types';
import { GraphAlgorithms } from './graphAlgorithms';

export class DependencyEngine {
  /**
   * Checks if all prerequisites of a task are completed
   */
  public static isTaskReady(task: Task, allTasks: Task[]): boolean {
    if (!task.dependencyIds || task.dependencyIds.length === 0) {
      return true;
    }
    const taskMap = new Map(allTasks.map((t) => [t.id, t]));
    for (const prereqId of task.dependencyIds) {
      const prereq = taskMap.get(prereqId);
      if (!prereq || prereq.status !== 'Completed') {
        return false;
      }
    }
    return true;
  }

  /**
   * Returns list of incomplete prerequisite tasks for a given task
   */
  public static getIncompletePrerequisites(task: Task, allTasks: Task[]): Task[] {
    if (!task.dependencyIds || task.dependencyIds.length === 0) {
      return [];
    }
    const taskMap = new Map(allTasks.map((t) => [t.id, t]));
    const incomplete: Task[] = [];
    for (const prereqId of task.dependencyIds) {
      const prereq = taskMap.get(prereqId);
      if (prereq && prereq.status !== 'Completed') {
        incomplete.push(prereq);
      }
    }
    return incomplete;
  }

  /**
   * Returns direct successors (tasks that have this task as prerequisite)
   */
  public static getDirectDependents(taskId: string, allTasks: Task[]): Task[] {
    return allTasks.filter((t) => (t.dependencyIds || []).includes(taskId));
  }

  /**
   * Returns all incomplete tasks directly blocked by this incomplete task
   */
  public static getTasksBlockedBy(taskId: string, allTasks: Task[]): Task[] {
    const source = allTasks.find((t) => t.id === taskId);
    if (!source || source.status === 'Completed') return [];

    return allTasks.filter((t) => 
      t.status !== 'Completed' && 
      (t.dependencyIds || []).includes(taskId)
    );
  }

  /**
   * Evaluates complete task impact analysis for a selected task
   */
  public static analyzeTaskImpact(
    taskId: string,
    allTasks: Task[],
    criticalPathTaskIds: Set<string>
  ): TaskImpactAnalysis {
    const task = allTasks.find((t) => t.id === taskId);
    const taskTitle = task ? task.title : taskId;

    const directDependents = this.getDirectDependents(taskId, allTasks);
    const downstreamIds = GraphAlgorithms.getTransitiveDownstreamTaskIds(taskId, allTasks);
    const taskMap = new Map(allTasks.map((t) => [t.id, t]));

    const totalDownstreamTasks: Task[] = [];
    for (const id of downstreamIds) {
      const downTask = taskMap.get(id);
      if (downTask) totalDownstreamTasks.push(downTask);
    }

    const longestChainLength = GraphAlgorithms.getLongestDownstreamChainLength(taskId, allTasks);
    const isOnCriticalPath = criticalPathTaskIds.has(taskId);

    const affectedTitles = totalDownstreamTasks.map((t) => t.title);
    const potentialDelayImpactDays = Math.ceil(
      (task?.estimatedDurationMinutes || 60) / (8 * 60)
    );

    let impactSummary = `Blocks ${directDependents.length} direct dependent(s) and affects ${totalDownstreamTasks.length} downstream task(s) total.`;
    if (isOnCriticalPath) {
      impactSummary += ' ⚠️ This task is on the CRITICAL PATH; delaying it will directly delay project completion.';
    } else if (totalDownstreamTasks.length > 0) {
      impactSummary += ' Not currently on the critical path, but delay may consume slack.';
    } else {
      impactSummary = 'Independent leaf task: No downstream tasks depend on this.';
    }

    return {
      taskId,
      taskTitle,
      directDependentCount: directDependents.length,
      directDependents,
      totalDownstreamCount: totalDownstreamTasks.length,
      totalDownstreamTasks,
      longestDownstreamChainLength: longestChainLength,
      isOnCriticalPath,
      potentialDelayImpactDays,
      affectedTaskTitles: affectedTitles,
      impactSummary,
    };
  }

  /**
   * Validates if a new dependency can be added without cycles or self-references
   */
  public static validateNewDependency(
    allTasks: Task[],
    prereqId: string,
    successorId: string
  ): { isValid: boolean; error?: string } {
    if (prereqId === successorId) {
      return { isValid: false, error: 'A task cannot depend on itself.' };
    }

    const successor = allTasks.find((t) => t.id === successorId);
    if (successor && (successor.dependencyIds || []).includes(prereqId)) {
      return { isValid: false, error: 'Dependency relationship already exists.' };
    }

    if (GraphAlgorithms.wouldCreateCycle(allTasks, prereqId, successorId)) {
      return { 
        isValid: false, 
        error: 'Cannot add dependency: circular dependency detected (would create a cycle).' 
      };
    }

    return { isValid: true };
  }
}
