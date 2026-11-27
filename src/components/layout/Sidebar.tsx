import React from 'react';
import {
  LayoutDashboard,
  CheckSquare,
  CalendarDays,
  Network,
  TrendingUp,
  Settings,
  Compass,
  X,
} from 'lucide-react';
import { useTodo } from '../../context/TodoContext';

export type ActiveView =
  | 'overview'
  | 'today'
  | 'tasks'
  | 'dependencies'
  | 'productivity'
  | 'settings';

interface SidebarProps {
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  setActiveView,
  isOpen,
  onClose,
}) => {
  const { tasks, recommendations } = useTodo();

  const pendingCount = tasks.filter((t) => t.status !== 'Completed').length;
  const todayCount = tasks.filter((t) => {
    const today = new Date().toISOString().split('T')[0];
    return t.dueDate === today && t.status !== 'Completed';
  }).length;

  const planningItems = [
    { id: 'overview' as ActiveView, label: 'Overview', icon: LayoutDashboard },
    {
      id: 'today' as ActiveView,
      label: 'Today',
      icon: CalendarDays,
      badge: todayCount > 0 ? todayCount : undefined,
    },
    {
      id: 'tasks' as ActiveView,
      label: 'My Tasks',
      icon: CheckSquare,
      badge: pendingCount,
    },
  ];

  const intelligenceItems = [
    { id: 'dependencies' as ActiveView, label: 'Dependencies', icon: Network },
    { id: 'productivity' as ActiveView, label: 'Productivity', icon: TrendingUp },
    { id: 'settings' as ActiveView, label: 'Settings', icon: Settings },
  ];

  const renderNavGroup = (
    title: string,
    items: {
      id: ActiveView;
      label: string;
      icon: typeof LayoutDashboard;
      badge?: number;
    }[]
  ) => (
    <div className="nav-section">
      <div className="nav-section-label">{title}</div>
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={`nav-item ${isActive ? 'active' : ''}`}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => {
              setActiveView(item.id);
              onClose();
            }}
          >
            <Icon size={16} aria-hidden="true" />
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span className="nav-badge">{item.badge}</span>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(21, 24, 21, 0.45)',
            zIndex: 35,
          }}
          onClick={onClose}
        />
      )}

      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-header">
          <div className="brand-icon" aria-hidden="true">
            <Compass size={16} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="brand-title">TODO Intelligence</div>
            <div className="brand-subtitle">RULE ENGINE v2</div>
          </div>
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
            style={{ display: isOpen ? 'inline-flex' : 'none' }}
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {renderNavGroup('Workspace', planningItems)}
          {renderNavGroup('Analysis', intelligenceItems)}
        </nav>

        <div className="sidebar-footer">
          {recommendations.recommendedTask && (
            <div className="sidebar-nextup">
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10px',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: 'var(--accent-on-dark)',
                  marginBottom: '4px',
                }}
              >
                Next Focus Target
              </div>
              <div
                style={{
                  fontSize: '12.5px',
                  fontWeight: 600,
                  color: 'var(--text-on-charcoal)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
                title={recommendations.recommendedTask.task.title}
              >
                {recommendations.recommendedTask.task.title}
              </div>
              <div
                className="font-mono"
                style={{
                  fontSize: '10.5px',
                  color: 'var(--text-on-charcoal-muted)',
                  marginTop: '3px',
                }}
              >
                Score {recommendations.recommendedTask.dynamicPriorityScore}/100 ·{' '}
                {recommendations.recommendedTask.estimatedDurationMinutes}m
              </div>
            </div>
          )}

          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              color: 'var(--text-secondary)',
              textAlign: 'center',
            }}
          >
            Local Deterministic Engine
          </div>
        </div>
      </aside>
    </>
  );
};
