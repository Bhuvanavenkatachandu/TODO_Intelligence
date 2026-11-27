import React, { useState, useMemo, useEffect } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  MiniMap,
  Node,
  Edge,
  MarkerType,
  Handle,
  Position,
  ReactFlowInstance,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Network,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Plus,
  Trash2,
  Clock,
  X,
} from 'lucide-react';
import { useTodo } from '../context/TodoContext';
import { Task } from '../types';
import {
  GraphAlgorithms,
  DependencyEngine,
  DeadlineRiskEngine,
  PriorityEngine,
} from '../intelligence';
import { DifficultyBadge, RiskBadge } from '../components/common/TaskSignals';

interface DependenciesViewProps {
  onSelectTask: (task: Task) => void;
}

const TaskCustomNode: React.FC<{ data: any }> = ({ data }) => {
  const {
    task,
    isCritical,
    riskLevel,
    riskScore,
    dynamicScore,
    effectiveEnergy,
    effectiveFocus,
    isSelected,
  } = data;
  const isCompleted = task.status === 'Completed';
  const isBlocked = task.status === 'Blocked';

  const borderColor = isSelected
    ? 'var(--primary)'
    : isCritical
      ? 'var(--danger)'
      : isBlocked
        ? 'var(--state-difficult-border)'
        : isCompleted
          ? 'var(--state-easy-border)'
          : 'var(--border-strong)';

  const borderWidth = isSelected || isCritical ? '2px' : '1px';
  const leftBorderColor = isCritical
    ? 'var(--danger)'
    : isBlocked
      ? 'var(--state-difficult-text)'
      : isCompleted
        ? 'var(--success)'
        : 'var(--primary)';

  return (
    <div
      style={{
        padding: '11px 13px',
        borderRadius: 'var(--radius-md)',
        background: 'var(--bg-surface)',
        borderTop: `${borderWidth} solid ${borderColor}`,
        borderRight: `${borderWidth} solid ${borderColor}`,
        borderBottom: `${borderWidth} solid ${borderColor}`,
        borderLeft: `3px solid ${leftBorderColor}`,
        minWidth: '220px',
        maxWidth: '255px',
        boxShadow: isSelected ? 'var(--shadow-lg)' : 'var(--shadow)',
        cursor: 'pointer',
        fontSize: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{
          width: '8px',
          height: '8px',
          background: isCritical ? 'var(--danger)' : 'var(--primary)',
          border: '1.5px solid var(--bg-surface)',
        }}
      />

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '4px',
        }}
      >
        <span
          className={`badge badge-${task.status.toLowerCase().replace(' ', '')}`}
          style={{ fontSize: '10px', padding: '1px 6px' }}
        >
          {isCompleted && <CheckCircle2 size={10} aria-hidden="true" />}
          {isBlocked && <Lock size={10} aria-hidden="true" />}
          {task.status}
        </span>

        {isCritical ? (
          <span
            className="badge badge-risk-critical"
            style={{ fontSize: '10px', padding: '1px 6px' }}
          >
            Critical Path
          </span>
        ) : (
          <span
            className="font-mono"
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              color: 'var(--primary)',
              background: 'var(--primary-light)',
              padding: '1px 6px',
              borderRadius: 'var(--radius-full)',
            }}
          >
            {dynamicScore} pts
          </span>
        )}
      </div>

      <div
        style={{
          fontWeight: 700,
          fontSize: '13px',
          color: 'var(--text-primary)',
          lineHeight: 1.3,
          wordBreak: 'break-word',
          textDecoration: isCompleted ? 'line-through' : 'none',
        }}
      >
        {task.title}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '6px',
          color: 'var(--text-secondary)',
          fontSize: '11px',
          marginTop: 2,
          flexWrap: 'wrap',
        }}
      >
        <span
          className="font-mono"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}
        >
          <Clock size={11} aria-hidden="true" /> {task.estimatedDurationMinutes}m
        </span>
        <DifficultyBadge
          energy={effectiveEnergy}
          focus={effectiveFocus}
          compact
        />
        {!isCompleted && riskLevel !== 'Low' && (
          <RiskBadge level={riskLevel} riskScore={riskScore} />
        )}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        style={{
          width: '8px',
          height: '8px',
          background: isCritical ? 'var(--danger)' : 'var(--primary)',
          border: '1.5px solid var(--bg-surface)',
        }}
      />
    </div>
  );
};

const nodeTypes = {
  taskNode: TaskCustomNode,
};

export const DependenciesView: React.FC<DependenciesViewProps> = ({
  onSelectTask,
}) => {
  const {
    tasks,
    criticalPath,
    userContext,
    userSettings,
    addDependency,
    removeDependency,
  } = useTodo();

  const [filterMode, setFilterMode] = useState<
    'all' | 'critical' | 'blocked' | 'pending'
  >('all');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [candidatePrereqId, setCandidatePrereqId] = useState('');
  const [depFormError, setDepFormError] = useState<string | null>(null);
  const [rfInstance, setRfInstance] = useState<ReactFlowInstance | null>(null);

  useEffect(() => {
    if (!rfInstance) return;
    const timer = setTimeout(() => {
      rfInstance.fitView({ padding: 0.18, duration: 220 });
    }, 45);
    return () => clearTimeout(timer);
  }, [rfInstance, selectedTaskId, filterMode, tasks.length]);

  const { nodes, edges } = useMemo(() => {
    const { adj } = GraphAlgorithms.buildAdjacencyList(tasks);
    const topo = GraphAlgorithms.topologicalSort(tasks);
    const criticalTaskIds = criticalPath.criticalPathTaskIds;

    const levels = new Map<string, number>();
    for (const t of tasks) levels.set(t.id, 0);

    for (const id of topo.sortedTaskIds) {
      const currentLevel = levels.get(id) || 0;
      const successors = adj.get(id) || [];
      for (const succ of successors) {
        const nextLevel = Math.max(levels.get(succ) || 0, currentLevel + 1);
        levels.set(succ, nextLevel);
      }
    }

    const levelGroups = new Map<number, Task[]>();
    for (const t of tasks) {
      if (filterMode === 'critical' && !criticalTaskIds.has(t.id)) continue;
      if (filterMode === 'blocked' && t.status !== 'Blocked') continue;
      if (filterMode === 'pending' && t.status === 'Completed') continue;

      const lvl = levels.get(t.id) || 0;
      if (!levelGroups.has(lvl)) levelGroups.set(lvl, []);
      levelGroups.get(lvl)!.push(t);
    }

    const flowNodes: Node[] = [];
    const X_SPACING = 310;
    const Y_SPACING = 145;

    for (const [lvl, group] of levelGroups.entries()) {
      group.forEach((task, index) => {
        const isCritical = criticalTaskIds.has(task.id);
        const incompletePrereqs = DependencyEngine.getIncompletePrerequisites(
          task,
          tasks
        );
        const blockedDownstream = DependencyEngine.getTasksBlockedBy(
          task.id,
          tasks
        );
        const risk = DeadlineRiskEngine.assessRisk(task, {
          hasIncompletePrerequisites: incompletePrereqs.length > 0,
          incompletePrerequisiteCount: incompletePrereqs.length,
          context: userContext,
        });
        const score = PriorityEngine.calculateDynamicPriority(
          task,
          userContext,
          {
            blockedDownstreamCount: blockedDownstream.length,
            delayRiskScore: risk.riskScore,
            weights: userSettings.priorityWeights,
          }
        ).score;
        const fit = PriorityEngine.evaluateContextFit(task, userContext);

        flowNodes.push({
          id: task.id,
          type: 'taskNode',
          position: {
            x: lvl * X_SPACING + 40,
            y: index * Y_SPACING + 40,
          },
          data: {
            task,
            isCritical,
            riskLevel: risk.level,
            riskScore: risk.riskScore,
            dynamicScore: score,
            effectiveEnergy: fit.effectiveEnergy,
            effectiveFocus: fit.effectiveFocus,
            isSelected: selectedTaskId === task.id,
          },
        });
      });
    }

    const flowEdges: Edge[] = [];
    for (const t of tasks) {
      for (const prereqId of t.dependencyIds || []) {
        const isPrereqVisible = flowNodes.some((n) => n.id === prereqId);
        const isTargetVisible = flowNodes.some((n) => n.id === t.id);

        if (isPrereqVisible && isTargetVisible) {
          const isCriticalEdge =
            criticalTaskIds.has(prereqId) && criticalTaskIds.has(t.id);

          flowEdges.push({
            id: `edge_${prereqId}_to_${t.id}`,
            source: prereqId,
            target: t.id,
            animated: isCriticalEdge,
            style: {
              stroke: isCriticalEdge ? '#A34E43' : '#73786F',
              strokeWidth: isCriticalEdge ? 2.5 : 1.5,
            },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: isCriticalEdge ? '#A34E43' : '#73786F',
            },
          });
        }
      }
    }

    return { nodes: flowNodes, edges: flowEdges };
  }, [
    tasks,
    criticalPath,
    filterMode,
    userContext,
    userSettings.priorityWeights,
    selectedTaskId,
  ]);

  const selectedTask = tasks.find((t) => t.id === selectedTaskId);
  const selectedImpact = selectedTaskId
    ? DependencyEngine.analyzeTaskImpact(
        selectedTaskId,
        tasks,
        criticalPath.criticalPathTaskIds
      )
    : null;

  const handleNodeClick = (_: unknown, node: Node) => {
    setSelectedTaskId(node.id);
    setDepFormError(null);
  };

  const handleAddDep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTaskId || !candidatePrereqId) return;

    setDepFormError(null);
    const result = addDependency(candidatePrereqId, selectedTaskId);
    if (!result.success) {
      setDepFormError(result.error || 'Failed to add dependency.');
    } else {
      setCandidatePrereqId('');
    }
  };

  const handleRemoveDep = (prereqId: string) => {
    if (!selectedTaskId) return;
    removeDependency(prereqId, selectedTaskId);
  };

  return (
    <div className="dependencies-shell">
      {/* Charcoal Drafting Header */}
      <header className="dependencies-toolbar">
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontWeight: 700,
              fontSize: '14px',
              color: 'var(--text-on-charcoal)',
              flexWrap: 'wrap',
            }}
          >
            <Network size={15} color="var(--accent-on-dark)" aria-hidden="true" />
            <span>Dependency Blueprint &amp; Critical Path</span>
            {criticalPath.totalProjectDurationMinutes > 0 && (
              <span className="badge badge-risk-critical font-mono">
                {criticalPath.totalProjectDurationMinutes}m critical chain
              </span>
            )}
          </div>
          <p
            style={{
              fontSize: '12px',
              color: 'var(--text-on-charcoal-muted)',
              marginTop: 2,
            }}
          >
            Topological DAG with cycle detection. Click any node to inspect downstream impact.
          </p>
        </div>

        <div className="segmented-tabs on-dark" role="tablist" aria-label="Graph filter">
          <button
            type="button"
            role="tab"
            aria-selected={filterMode === 'all'}
            className={`segmented-tab ${filterMode === 'all' ? 'active' : ''}`}
            onClick={() => setFilterMode('all')}
          >
            All ({tasks.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filterMode === 'critical'}
            className={`segmented-tab ${filterMode === 'critical' ? 'active' : ''}`}
            onClick={() => setFilterMode('critical')}
          >
            Critical ({criticalPath.criticalPath.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filterMode === 'blocked'}
            className={`segmented-tab ${filterMode === 'blocked' ? 'active' : ''}`}
            onClick={() => setFilterMode('blocked')}
          >
            Blocked
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filterMode === 'pending'}
            className={`segmented-tab ${filterMode === 'pending' ? 'active' : ''}`}
            onClick={() => setFilterMode('pending')}
          >
            Incomplete
          </button>
        </div>
      </header>

      {/* Main Flow Canvas & Docked Non-Overlapping Inspector */}
      <div className="dependencies-workspace">
        <div className="dependencies-canvas">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onInit={setRfInstance}
            onNodeClick={handleNodeClick}
            fitView
          >
            <Background color="var(--border-strong)" gap={20} size={1} />
            <Controls />
            <MiniMap
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-strong)',
              }}
              nodeColor={(n: any) => {
                if (n.data?.isCritical) return '#A34E43';
                if (n.data?.task?.status === 'Completed') return '#397451';
                if (n.data?.task?.status === 'Blocked') return '#94641D';
                return '#49634F';
              }}
            />
          </ReactFlow>
        </div>

        {/* Docked Task Impact Inspector */}
        {selectedTask && selectedImpact && (
          <aside
            className="dependencies-inspector"
            aria-label="Task Impact Inspector"
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: '10px',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <h2 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Task Impact Inspector
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setSelectedTaskId(null)}
                aria-label="Close inspector"
                style={{ padding: '4px' }}
              >
                <X size={16} />
              </button>
            </div>

            <div>
              <div style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {selectedTask.title}
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                <span
                  className={`badge badge-${selectedTask.status
                    .toLowerCase()
                    .replace(' ', '')}`}
                >
                  {selectedTask.status}
                </span>
                {selectedImpact.isOnCriticalPath && (
                  <span className="badge badge-risk-critical">Critical Path</span>
                )}
              </div>
            </div>

            <div
              className="surface-tonal"
              style={{
                padding: '12px',
                fontSize: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                Downstream Impact
              </div>
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                {selectedImpact.impactSummary}
              </p>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 6,
                  paddingTop: 4,
                  borderTop: '1px solid var(--border-strong)',
                }}
              >
                <div>
                  Direct:{' '}
                  <strong className="font-mono">
                    {selectedImpact.directDependentCount}
                  </strong>
                </div>
                <div>
                  Downstream:{' '}
                  <strong className="font-mono">
                    {selectedImpact.totalDownstreamCount}
                  </strong>
                </div>
                <div>
                  Chain:{' '}
                  <strong className="font-mono">
                    {selectedImpact.longestDownstreamChainLength}
                  </strong>
                </div>
                <div>
                  Delay Est:{' '}
                  <strong className="font-mono">
                    ~{selectedImpact.potentialDelayImpactDays}d
                  </strong>
                </div>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '12.5px', fontWeight: 700, marginBottom: 6 }}>
                Prerequisites ({selectedTask.dependencyIds?.length || 0})
              </div>
              {!selectedTask.dependencyIds ||
              selectedTask.dependencyIds.length === 0 ? (
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  No prerequisites assigned.
                </span>
              ) : (
                <div className="ledger-list">
                  {selectedTask.dependencyIds.map((pId) => {
                    const prereq = tasks.find((t) => t.id === pId);
                    return (
                      <div
                        key={pId}
                        className="ledger-row"
                        style={{ padding: '7px 10px', fontSize: '12px' }}
                      >
                        <span
                          style={{
                            textDecoration:
                              prereq?.status === 'Completed'
                                ? 'line-through'
                                : 'none',
                          }}
                        >
                          {prereq ? prereq.title : pId}
                        </span>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleRemoveDep(pId)}
                          style={{ padding: '2px 4px', color: 'var(--danger)' }}
                          title="Remove dependency"
                          aria-label="Remove prerequisite"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <form
              onSubmit={handleAddDep}
              style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
            >
              <label
                htmlFor="inspector-prereq-select"
                style={{ fontSize: '12px', fontWeight: 700 }}
              >
                Add Prerequisite Task
              </label>
              <select
                id="inspector-prereq-select"
                className="form-select"
                style={{ fontSize: '12px', padding: '6px 8px' }}
                value={candidatePrereqId}
                onChange={(e) => setCandidatePrereqId(e.target.value)}
              >
                <option value="">Select prerequisite...</option>
                {tasks
                  .filter(
                    (t) =>
                      t.id !== selectedTask.id &&
                      !(selectedTask.dependencyIds || []).includes(t.id)
                  )
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
              </select>

              {depFormError && (
                <div
                  style={{
                    color: 'var(--danger)',
                    fontSize: '11.5px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <AlertTriangle size={12} aria-hidden="true" /> {depFormError}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-charcoal btn-sm"
                disabled={!candidatePrereqId}
              >
                <Plus size={13} aria-hidden="true" /> Add Dependency
              </button>
            </form>

            <button
              type="button"
              className="btn btn-accent btn-sm"
              onClick={() => onSelectTask(selectedTask)}
              style={{ marginTop: 'auto' }}
            >
              Open Full Task Details
            </button>
          </aside>
        )}
      </div>
    </div>
  );
};
