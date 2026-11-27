import React, { useState } from 'react';
import { TodoProvider, useTodo } from './context/TodoContext';
import { Sidebar, ActiveView } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { OverviewView } from './views/OverviewView';
import { TodayView } from './views/TodayView';
import { MyTasksView } from './views/MyTasksView';
import { DependenciesView } from './views/DependenciesView';
import { ProductivityView } from './views/ProductivityView';
import { SettingsView } from './views/SettingsView';
import { TaskFormModal } from './components/tasks/TaskFormModal';
import { TaskDetailModal } from './components/tasks/TaskDetailModal';
import { DelayModal } from './components/tasks/DelayModal';
import { Task } from './types';

const AppContent: React.FC = () => {
  const { deleteTask } = useTodo();

  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);

  const [selectedTaskDetail, setSelectedTaskDetail] = useState<Task | null>(null);
  const [taskToDelay, setTaskToDelay] = useState<Task | null>(null);

  // Modal openers
  const handleOpenCreateTask = () => {
    setTaskToEdit(null);
    setIsFormModalOpen(true);
  };

  const handleEditTask = (task: Task) => {
    setTaskToEdit(task);
    setIsFormModalOpen(true);
  };

  const handleDelayTask = (task: Task) => {
    setTaskToDelay(task);
  };

  const handleSelectTask = (task: Task) => {
    setSelectedTaskDetail(task);
  };

  return (
    <div className="app-layout">
      {/* Sidebar Navigation */}
      <Sidebar
        activeView={activeView}
        setActiveView={setActiveView}
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />

      <div className="main-wrapper">
        {/* Header Bar */}
        <Header
          activeView={activeView}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onOpenCreateTask={handleOpenCreateTask}
        />

        {/* Dynamic Page Views */}
        <main className="page-container">
          {activeView === 'overview' && (
            <OverviewView
              onSelectTask={handleSelectTask}
              onEditTask={handleEditTask}
              onDelayTask={handleDelayTask}
              onDeleteTask={deleteTask}
              setActiveView={setActiveView}
            />
          )}

          {activeView === 'today' && (
            <TodayView
              onSelectTask={handleSelectTask}
              onEditTask={handleEditTask}
              onDelayTask={handleDelayTask}
              onDeleteTask={deleteTask}
            />
          )}

          {activeView === 'tasks' && (
            <MyTasksView
              onSelectTask={handleSelectTask}
              onEditTask={handleEditTask}
              onDelayTask={handleDelayTask}
              onDeleteTask={deleteTask}
              onOpenCreateTask={handleOpenCreateTask}
            />
          )}

          {activeView === 'dependencies' && (
            <DependenciesView onSelectTask={handleSelectTask} />
          )}

          {activeView === 'productivity' && <ProductivityView />}

          {activeView === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Task Creation & Edit Modal */}
      <TaskFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setTaskToEdit(null);
        }}
        taskToEdit={taskToEdit}
      />

      {/* Task Detail & Impact Modal */}
      <TaskDetailModal
        isOpen={Boolean(selectedTaskDetail)}
        onClose={() => setSelectedTaskDetail(null)}
        task={selectedTaskDetail}
        onEdit={(task) => {
          setSelectedTaskDetail(null);
          handleEditTask(task);
        }}
        onDelay={(task) => {
          setSelectedTaskDetail(null);
          handleDelayTask(task);
        }}
      />

      {/* Delay / Postponement Modal */}
      <DelayModal
        isOpen={Boolean(taskToDelay)}
        onClose={() => setTaskToDelay(null)}
        task={taskToDelay}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <TodoProvider>
      <AppContent />
    </TodoProvider>
  );
};

export default App;
