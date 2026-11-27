import { 
  Task, 
  CriticalPathNode, 
  CriticalPathAnalysis 
} from '../types';

export interface TopologicalSortOutput {
  sortedTaskIds: string[];
  hasCycle: boolean;
  cycleNodes?: string[];
}

export class GraphAlgorithms {
  /**
   * Builds an adjacency list: predecessorId -> list of successorIds
   * If Task B has dependency Task A, then edge is A -> B (A must complete before B).
   */
  public static buildAdjacencyList(tasks: Task[]): {
    adj: Map<string, string[]>;
    reverseAdj: Map<string, string[]>;
  } {
    const adj = new Map<string, string[]>();
    const reverseAdj = new Map<string, string[]>();

    for (const t of tasks) {
      if (!adj.has(t.id)) adj.set(t.id, []);
      if (!reverseAdj.has(t.id)) reverseAdj.set(t.id, []);
    }

    for (const t of tasks) {
      for (const prereqId of t.dependencyIds || []) {
        if (!adj.has(prereqId)) adj.set(prereqId, []);
        adj.get(prereqId)!.push(t.id);

        if (!reverseAdj.has(t.id)) reverseAdj.set(t.id, []);
        reverseAdj.get(t.id)!.push(prereqId);
      }
    }

    return { adj, reverseAdj };
  }

  /**
   * Detects cycles in the directed graph using Kahn's algorithm or DFS
   */
  public static topologicalSort(tasks: Task[]): TopologicalSortOutput {
    const { adj } = this.buildAdjacencyList(tasks);
    const inDegree = new Map<string, number>();

    for (const t of tasks) {
      inDegree.set(t.id, 0);
    }

    for (const t of tasks) {
      for (const prereqId of t.dependencyIds || []) {
        if (inDegree.has(t.id)) {
          inDegree.set(t.id, inDegree.get(t.id)! + 1);
        }
      }
    }

    const queue: string[] = [];
    for (const [id, deg] of inDegree.entries()) {
      if (deg === 0) queue.push(id);
    }

    const sorted: string[] = [];
    while (queue.length > 0) {
      const u = queue.shift()!;
      sorted.push(u);

      const neighbors = adj.get(u) || [];
      for (const v of neighbors) {
        if (inDegree.has(v)) {
          const newDeg = inDegree.get(v)! - 1;
          inDegree.set(v, newDeg);
          if (newDeg === 0) {
            queue.push(v);
          }
        }
      }
    }

    if (sorted.length !== tasks.length) {
      const cyclicNodes = tasks
        .filter((t) => (inDegree.get(t.id) || 0) > 0)
        .map((t) => t.id);
      return {
        sortedTaskIds: sorted,
        hasCycle: true,
        cycleNodes: cyclicNodes,
      };
    }

    return {
      sortedTaskIds: sorted,
      hasCycle: false,
    };
  }

  /**
   * Checks if adding a dependency (candidatePrereqId -> candidateSuccessorId) would introduce a cycle
   */
  public static wouldCreateCycle(
    tasks: Task[],
    candidatePrereqId: string,
    candidateSuccessorId: string
  ): boolean {
    if (candidatePrereqId === candidateSuccessorId) return true; // Self loop

    // Create a shadow task list with the candidate edge
    const shadowTasks: Task[] = tasks.map((t) => {
      if (t.id === candidateSuccessorId) {
        return {
          ...t,
          dependencyIds: Array.from(new Set([...(t.dependencyIds || []), candidatePrereqId])),
        };
      }
      return t;
    });

    // Check if candidateSuccessorId exists in tasks; if not, add stub
    if (!shadowTasks.some((t) => t.id === candidateSuccessorId)) {
      shadowTasks.push({
        id: candidateSuccessorId,
        dependencyIds: [candidatePrereqId],
      } as Task);
    }

    const result = this.topologicalSort(shadowTasks);
    return result.hasCycle;
  }

  /**
   * Calculates downstream tasks reachable from a given task (transitive closure via BFS)
   */
  public static getTransitiveDownstreamTaskIds(
    taskId: string,
    tasks: Task[]
  ): Set<string> {
    const { adj } = this.buildAdjacencyList(tasks);
    const reachable = new Set<string>();
    const queue: string[] = [taskId];

    while (queue.length > 0) {
      const current = queue.shift()!;
      const successors = adj.get(current) || [];
      for (const succ of successors) {
        if (!reachable.has(succ)) {
          reachable.add(succ);
          queue.push(succ);
        }
      }
    }

    return reachable;
  }

  /**
   * Calculates the longest downstream chain length starting from taskId
   */
  public static getLongestDownstreamChainLength(
    taskId: string,
    tasks: Task[]
  ): number {
    const { adj } = this.buildAdjacencyList(tasks);
    const memo = new Map<string, number>();

    const dfs = (u: string): number => {
      if (memo.has(u)) return memo.get(u)!;
      const neighbors = adj.get(u) || [];
      if (neighbors.length === 0) {
        memo.set(u, 0);
        return 0;
      }
      let maxChain = 0;
      for (const v of neighbors) {
        maxChain = Math.max(maxChain, 1 + dfs(v));
      }
      memo.set(u, maxChain);
      return maxChain;
    };

    return dfs(taskId);
  }

  /**
   * Calculates Critical Path Method (CPM) using Early Start / Early Finish (Forward Pass)
   * and Late Start / Late Finish (Backward Pass) based on estimated duration as weights.
   */
  public static calculateCriticalPath(tasks: Task[]): CriticalPathAnalysis {
    if (!tasks || tasks.length === 0) {
      return {
        criticalPath: [],
        criticalPathTaskIds: new Set(),
        totalProjectDurationMinutes: 0,
        longestChain: [],
        explanation: 'No tasks available to compute critical path.',
      };
    }

    const hasDependencies = tasks.some((t) => (t.dependencyIds || []).length > 0);
    if (!hasDependencies) {
      return {
        criticalPath: [],
        criticalPathTaskIds: new Set(),
        totalProjectDurationMinutes: 0,
        longestChain: [],
        explanation: 'No dependency relationships defined between tasks. Critical path calculation requires explicit dependencies.',
      };
    }

    const topoResult = this.topologicalSort(tasks);
    if (topoResult.hasCycle) {
      return {
        criticalPath: [],
        criticalPathTaskIds: new Set(),
        totalProjectDurationMinutes: 0,
        longestChain: [],
        explanation: 'Dependency cycle detected! Critical path cannot be calculated on cyclic graphs.',
      };
    }

    const taskMap = new Map<string, Task>(tasks.map((t) => [t.id, t]));
    const { adj, reverseAdj } = this.buildAdjacencyList(tasks);
    const sorted = topoResult.sortedTaskIds;

    // Node state maps
    const earlyStart = new Map<string, number>();
    const earlyFinish = new Map<string, number>();
    const lateStart = new Map<string, number>();
    const lateFinish = new Map<string, number>();

    // 1. Forward Pass (Early Start & Early Finish)
    for (const id of sorted) {
      const task = taskMap.get(id);
      const duration = task?.estimatedDurationMinutes || 30;
      const predecessors = reverseAdj.get(id) || [];

      let maxPredEF = 0;
      for (const p of predecessors) {
        const predEF = earlyFinish.get(p) || 0;
        if (predEF > maxPredEF) maxPredEF = predEF;
      }

      const es = maxPredEF;
      const ef = es + duration;
      earlyStart.set(id, es);
      earlyFinish.set(id, ef);
    }

    // Project completion time is max Early Finish of all nodes
    let totalProjectDuration = 0;
    for (const ef of earlyFinish.values()) {
      if (ef > totalProjectDuration) totalProjectDuration = ef;
    }

    // 2. Backward Pass (Late Finish & Late Start)
    for (let i = sorted.length - 1; i >= 0; i--) {
      const id = sorted[i];
      const task = taskMap.get(id);
      const duration = task?.estimatedDurationMinutes || 30;
      const successors = adj.get(id) || [];

      let minSuccLS = totalProjectDuration;
      if (successors.length > 0) {
        minSuccLS = Infinity;
        for (const s of successors) {
          const succLS = lateStart.get(s);
          if (succLS !== undefined && succLS < minSuccLS) {
            minSuccLS = succLS;
          }
        }
      }

      const lf = minSuccLS === Infinity ? totalProjectDuration : minSuccLS;
      const ls = lf - duration;
      lateFinish.set(id, lf);
      lateStart.set(id, ls);
    }

    // 3. Calculate Slack = Late Start - Early Start
    const criticalNodes: CriticalPathNode[] = [];
    const criticalTaskIds = new Set<string>();

    for (const id of sorted) {
      const task = taskMap.get(id)!;
      const es = earlyStart.get(id) || 0;
      const ef = earlyFinish.get(id) || 0;
      const ls = lateStart.get(id) || 0;
      const lf = lateFinish.get(id) || 0;
      const slack = ls - es;
      const isCritical = Math.abs(slack) < 0.001; // zero float

      if (isCritical) {
        criticalTaskIds.add(id);
        criticalNodes.push({
          taskId: id,
          title: task.title,
          durationMinutes: task.estimatedDurationMinutes || 30,
          earlyStart: es,
          earlyFinish: ef,
          lateStart: ls,
          lateFinish: lf,
          slack,
          isCritical: true,
        });
      }
    }

    // Build ordered critical chain
    const longestChain = criticalNodes.map((n) => n.title);

    const explanation = criticalNodes.length > 0
      ? `The critical path contains ${criticalNodes.length} task(s) totaling ${totalProjectDuration} minutes. Tasks on this path have zero scheduling slack—any delay in these tasks will directly delay dependent completion.`
      : 'No zero-slack critical chain found.';

    return {
      criticalPath: criticalNodes,
      criticalPathTaskIds: criticalTaskIds,
      totalProjectDurationMinutes: totalProjectDuration,
      longestChain,
      explanation,
    };
  }
}
