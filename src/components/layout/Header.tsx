import React from 'react';
import {
  Menu,
  Plus,
  Sun,
  Moon,
  BatteryMedium,
  Brain,
  Smile,
  Clock,
} from 'lucide-react';
import { useTodo } from '../../context/TodoContext';
import { ActiveView } from './Sidebar';

interface HeaderProps {
  activeView: ActiveView;
  onOpenMobileMenu: () => void;
  onOpenCreateTask: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onOpenMobileMenu,
  onOpenCreateTask,
}) => {
  const { theme, setTheme, userContext } = useTodo();

  const viewTitles: Record<ActiveView, string> = {
    overview: 'Overview',
    today: "Today's Plan",
    tasks: 'My Tasks',
    dependencies: 'Dependency Graph',
    productivity: 'Productivity',
    settings: 'Settings',
  };

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const renderContextItems = () => (
    <>
      <span
        title={`Current Mood: ${userContext.mood}`}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
      >
        <Smile size={13} color="var(--accent)" aria-hidden="true" />
        <span>{userContext.mood}</span>
      </span>
      <span className="header-context-divider" aria-hidden="true" />
      <span
        title={`Energy Level: ${userContext.energy}`}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
      >
        <BatteryMedium size={13} color="var(--state-easy-text)" aria-hidden="true" />
        <span>{userContext.energy}</span>
      </span>
      <span className="header-context-divider" aria-hidden="true" />
      <span
        title={`Mental Focus: ${userContext.focus}`}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
      >
        <Brain size={13} color="var(--state-moderate-text)" aria-hidden="true" />
        <span>{userContext.focus}</span>
      </span>
      <span className="header-context-divider" aria-hidden="true" />
      <span
        className="font-mono"
        title={`Session Window: ${userContext.availableTimeMinutes} minutes`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          fontWeight: 600,
          color: 'var(--text-primary)',
        }}
      >
        <Clock size={12} color="var(--text-secondary)" aria-hidden="true" />
        <span>Session {userContext.availableTimeMinutes}m</span>
      </span>
    </>
  );

  return (
    <header className="top-header">
      <div className="top-header-row">
        <div className="header-left">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
          >
            <Menu size={18} />
          </button>
          <div className="view-title-group">
            <h1 className="view-title">{viewTitles[activeView]}</h1>
            <span className="view-date">{todayFormatted}</span>
          </div>
        </div>

        <div className="header-actions">
          <div className="header-context-pill" aria-label="Current working context">
            {renderContextItems()}
          </div>

          <button
            type="button"
            className="btn btn-ghost"
            style={{
              padding: '7px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border)',
            }}
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={onOpenCreateTask}
          >
            <Plus size={15} aria-hidden="true" />
            <span className="header-new-task-label">New Task</span>
          </button>
        </div>
      </div>

      {/* Responsive mobile telemetry strip prevents header overflow */}
      <div className="header-context-mobile-strip" aria-label="Current working context">
        {renderContextItems()}
      </div>
    </header>
  );
};
