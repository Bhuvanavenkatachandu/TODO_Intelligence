import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { HelpCircle } from 'lucide-react';
import { useTodo } from '../context/TodoContext';

export const ProductivityView: React.FC = () => {
  const { tasks, productivity, workload } = useTodo();

  const completedTasks = useMemo(
    () => tasks.filter((t) => t.status === 'Completed'),
    [tasks]
  );

  const dailyData = useMemo(
    () => productivity.dailyCompletionHistory.slice(-14),
    [productivity]
  );

  const weeklyData = useMemo(
    () => productivity.weeklyCompletionTrend.slice(-8),
    [productivity]
  );

  const durationComparisonData = useMemo(
    () =>
      completedTasks.slice(0, 10).map((t) => ({
        name: t.title.length > 14 ? `${t.title.substring(0, 14)}…` : t.title,
        planned: t.estimatedDurationMinutes || 30,
        actual: t.actualDurationMinutes || t.estimatedDurationMinutes || 30,
      })),
    [completedTasks]
  );

  const completionPunctualityData = useMemo(
    () =>
      [
        { name: 'On-Time', value: productivity.onTimeCount, color: '#397451' },
        { name: 'Early', value: productivity.earlyCount, color: '#496D86' },
        { name: 'Delayed', value: productivity.delayedCount, color: '#A34E43' },
      ].filter((item) => item.value > 0),
    [productivity]
  );

  const priorityDistributionData = useMemo(() => {
    const counts = { Urgent: 0, High: 0, Medium: 0, Low: 0 };
    for (const t of tasks) {
      if (counts[t.priority] !== undefined) {
        counts[t.priority]++;
      }
    }
    return [
      { name: 'Urgent', count: counts.Urgent, color: '#A34E43' },
      { name: 'High', count: counts.High, color: '#B86F58' },
      { name: 'Medium', count: counts.Medium, color: '#496D86' },
      { name: 'Low', count: counts.Low, color: '#73786F' },
    ];
  }, [tasks]);

  const delayReasonData = useMemo(
    () =>
      Object.entries(productivity.delayReasonStats).map(([reason, count]) => ({
        reason,
        count,
      })),
    [productivity]
  );

  const categoryCompletionData = useMemo(
    () =>
      Object.entries(productivity.categoryStats).map(([cat, stats]) => ({
        category: cat,
        completed: stats.completed,
        delayed: stats.delayed,
        onTime: stats.onTime,
      })),
    [productivity]
  );

  const workloadGaugeData = useMemo(
    () => [
      { name: 'Planned', value: workload.totalPlannedMinutes },
      { name: 'Remaining', value: workload.remainingCapacityMinutes },
    ],
    [workload]
  );

  const tooltipStyle = {
    background: 'var(--bg-surface)',
    border: '1px solid var(--border-strong)',
    borderRadius: '8px',
    fontSize: '12px',
    color: 'var(--text-primary)',
    boxShadow: 'var(--shadow)',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Editorial Summary & High-Contrast Charcoal KPI Strip */}
      <section aria-label="Productivity summary">
        <div style={{ marginBottom: '12px' }}>
          <h2
            className="font-serif"
            style={{
              fontSize: '21px',
              fontWeight: 600,
              color: 'var(--text-primary)',
              lineHeight: 1.25,
            }}
          >
            {productivity.totalTasksCompleted > 0
              ? `${productivity.totalTasksCompleted} task(s) completed — averaging ${productivity.avgActualDurationMinutes}m actual vs. ${productivity.avgEstimatedDurationMinutes}m planned.`
              : 'Complete tasks to calibrate velocity, estimation accuracy, and punctuality.'}
          </h2>
        </div>

        <div className="telemetry-strip charcoal">
          <div className="telemetry-cell">
            <span className="telemetry-label">Completed</span>
            <span className="telemetry-value" style={{ color: '#7DC497' }}>
              {productivity.totalTasksCompleted}
            </span>
            <span className="telemetry-note">Personal completions</span>
          </div>

          <div className="telemetry-cell">
            <span className="telemetry-label">On-Time Rate</span>
            <span className="telemetry-value">
              {productivity.totalTasksCompleted > 0
                ? `${productivity.onTimePct}%`
                : 'N/A'}
            </span>
            <span className="telemetry-note">
              {productivity.onTimeCount} on-time · {productivity.earlyCount} early
            </span>
          </div>

          <div className="telemetry-cell">
            <span className="telemetry-label">Delayed Rate</span>
            <span
              className="telemetry-value"
              style={{
                color:
                  productivity.delayedCount > 0
                    ? '#E28E83'
                    : 'var(--text-on-charcoal)',
              }}
            >
              {productivity.totalTasksCompleted > 0
                ? `${productivity.delayedPct}%`
                : 'N/A'}
            </span>
            <span className="telemetry-note">
              {productivity.delayedCount} completed w/ delay
            </span>
          </div>

          <div className="telemetry-cell">
            <span className="telemetry-label">Duration Avg</span>
            <span
              className="telemetry-value"
              style={{ color: 'var(--accent-on-dark)' }}
            >
              {productivity.avgActualDurationMinutes > 0
                ? `${productivity.avgActualDurationMinutes}m`
                : 'N/A'}
            </span>
            <span className="telemetry-note">
              Est. avg: {productivity.avgEstimatedDurationMinutes}m
            </span>
          </div>
        </div>
      </section>

      {!productivity.hasSufficientData && (
        <div
          className="surface-tonal"
          style={{
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            fontSize: '12.5px',
            color: 'var(--text-primary)',
          }}
        >
          <HelpCircle size={15} color="var(--primary)" style={{ flexShrink: 0 }} />
          <span>
            <strong>Calibration Period:</strong> Charts refine automatically as
            additional tasks are completed.
          </span>
        </div>
      )}

      {/* Band 1: Pure White Daily Cadence + Subtle Sage Weekly Velocity */}
      {(dailyData.length > 0 || weeklyData.length > 0) && (
        <div className="observatory-band-primary">
          <div
            className="card chart-panel"
            style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
          >
            <div className="section-header">
              <h3 className="section-title">Daily Completion Cadence</h3>
              <span className="section-subtitle">Past 14 active days</span>
            </div>
            <div style={{ height: '220px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" fontSize={11} stroke="var(--text-secondary)" />
                  <YAxis
                    allowDecimals={false}
                    fontSize={11}
                    stroke="var(--text-secondary)"
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey="count"
                    name="Tasks Completed"
                    fill="#49634F"
                    maxBarSize={42}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div
            className="surface-sage chart-panel"
            style={{
              padding: '18px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div className="section-header">
              <h3 className="section-title">Weekly Velocity</h3>
              <span className="section-subtitle">Tasks / week</span>
            </div>
            <div style={{ height: '220px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--state-easy-border)" />
                  <XAxis dataKey="week" fontSize={11} stroke="var(--text-primary)" />
                  <YAxis
                    allowDecimals={false}
                    fontSize={11}
                    stroke="var(--text-primary)"
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line
                    type="monotone"
                    dataKey="count"
                    name="Completed Tasks"
                    stroke="#397451"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#B86F58', stroke: '#397451', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Band 2: White Planned-vs-Actual (Slate Blue vs Terracotta) + Warm Stone Punctuality & Load */}
      <div className="observatory-band-secondary">
        <div
          className="card chart-panel"
          style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
        >
          <div className="section-header">
            <h3 className="section-title">Planned vs. Actual Duration</h3>
            <span className="section-subtitle">Estimation accuracy (min)</span>
          </div>
          {durationComparisonData.length === 0 ? (
            <div
              style={{
                padding: '28px 12px',
                textAlign: 'center',
                color: 'var(--text-secondary)',
                fontSize: '13px',
              }}
            >
              Complete tasks to compare estimated vs. actual durations.
            </div>
          ) : (
            <div style={{ height: '220px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={durationComparisonData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" fontSize={11} stroke="var(--text-secondary)" />
                  <YAxis fontSize={11} stroke="var(--text-secondary)" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="planned"
                    name="Planned (m)"
                    fill="#496D86"
                    maxBarSize={36}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="actual"
                    name="Actual (m)"
                    fill="#B86F58"
                    maxBarSize={36}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div
          className="surface-tonal chart-panel"
          style={{
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div className="section-header">
            <h3 className="section-title">Punctuality &amp; Today&apos;s Load</h3>
            <span className="font-mono section-subtitle" style={{ fontWeight: 600 }}>
              {workload.utilizationPercentage}% today
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                completionPunctualityData.length > 0 ? '1fr 1fr' : '1fr',
              gap: '12px',
              alignItems: 'center',
            }}
          >
            {completionPunctualityData.length > 0 && (
              <div style={{ height: '175px', width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={completionPunctualityData}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={62}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {completionPunctualityData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
              }}
            >
              <div style={{ height: '130px', width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={workloadGaugeData}
                      cx="50%"
                      cy="82%"
                      startAngle={180}
                      endAngle={0}
                      innerRadius={48}
                      outerRadius={68}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      <Cell
                        fill={workload.isOverloaded ? '#A34E43' : '#49634F'}
                      />
                      <Cell fill="var(--bg-surface)" />
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ textAlign: 'center', marginTop: '-8px' }}>
                <div
                  className="font-mono"
                  style={{
                    fontSize: '17px',
                    fontWeight: 700,
                    color: workload.isOverloaded
                      ? 'var(--danger)'
                      : 'var(--primary)',
                  }}
                >
                  {workload.utilizationPercentage}%
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                  {workload.totalPlannedMinutes}m / {workload.dailyCapacityMinutes}m
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Band 3: Priority Mix, Category Health & Friction Diagnostics */}
      <div className="observatory-band-diagnostics">
        <div
          className="card chart-panel"
          style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
        >
          <div className="section-header">
            <h3 className="section-title">Priority Mix</h3>
            <span className="section-subtitle">{tasks.length} total tasks</span>
          </div>
          <div style={{ height: '180px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityDistributionData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  fontSize={11}
                  stroke="var(--text-secondary)"
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={62}
                  fontSize={11}
                  stroke="var(--text-secondary)"
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar
                  dataKey="count"
                  name="Tasks"
                  maxBarSize={22}
                  radius={[0, 4, 4, 0]}
                >
                  {priorityDistributionData.map((entry, idx) => (
                    <Cell key={`prio-${idx}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div
          className="card chart-panel"
          style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
        >
          <div className="section-header">
            <h3 className="section-title">Category Reliability</h3>
            <span className="section-subtitle">On-time vs. delayed</span>
          </div>
          {categoryCompletionData.length === 0 ? (
            <div
              style={{
                padding: '18px 0',
                fontSize: '12.5px',
                color: 'var(--text-secondary)',
              }}
            >
              Complete tasks across categories to compare on-time vs. delayed execution.
            </div>
          ) : (
            <div style={{ height: '180px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryCompletionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="category"
                    fontSize={11}
                    stroke="var(--text-secondary)"
                  />
                  <YAxis
                    allowDecimals={false}
                    fontSize={11}
                    stroke="var(--text-secondary)"
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar
                    dataKey="onTime"
                    name="On Time"
                    fill="#397451"
                    stackId="a"
                    maxBarSize={32}
                  />
                  <Bar
                    dataKey="delayed"
                    name="Delayed"
                    fill="#A34E43"
                    stackId="a"
                    maxBarSize={32}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div
          className="card chart-panel"
          style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
        >
          <div className="section-header">
            <h3 className="section-title">Postponement Root Causes</h3>
            <span className="section-subtitle">Completed tasks</span>
          </div>
          {delayReasonData.length === 0 ? (
            <div
              style={{
                padding: '18px 0',
                fontSize: '12.5px',
                color: 'var(--text-secondary)',
                lineHeight: 1.5,
              }}
            >
              Zero completed-task delays recorded yet. Postponements appear here once postponed tasks finish.
            </div>
          ) : (
            <div style={{ height: '180px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={delayReasonData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    stroke="var(--text-secondary)"
                    fontSize={11}
                  />
                  <YAxis
                    type="category"
                    dataKey="reason"
                    stroke="var(--text-secondary)"
                    fontSize={11}
                    width={118}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey="count"
                    name="Occurrences"
                    fill="#94641D"
                    maxBarSize={22}
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
