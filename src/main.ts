// Import styles
import './styles/global.css';
import './styles/components/Modal.css';
import './styles/components/TaskForm.css';
import './styles/components/TaskItem.css';
import './styles/components/TaskList.css';
import './styles/components/FilterBar.css';

// Import services and components
import { TaskService } from './services/TaskService';
import { TaskForm } from './components/TaskForm';
import { TaskList } from './components/TaskList';
import { FilterBar } from './components/FilterBar';
import { showAlertModal } from './components/Modal';

// Import types
import type { Task, FilterState, TaskFormData } from './types';

class TodoApp {
  private taskService: TaskService;
  private taskForm!: TaskForm;
  private taskList!: TaskList;
  private filterBar!: FilterBar;
  private currentFilter: FilterState;
  private isEditMode = false;
  private editingTaskId: string | null = null;

  constructor() {
    this.taskService = new TaskService();
    this.currentFilter = {
      status: 'all',
      sortBy: 'createdAt',
      sortOrder: 'desc',
    };

    // Initialize components
    this.initializeComponents();
    this.setupEventListeners();
    this.setupErrorHandling();
  }

  private initializeComponents(): void {
    const taskStats = this.taskService.getTaskStats();

    // Initialize TaskForm
    this.taskForm = new TaskForm({
      onSubmit: this.handleTaskSubmit.bind(this),
      onCancel: this.handleFormCancel.bind(this),
    });

    // Initialize FilterBar
    this.filterBar = new FilterBar({
      initialFilter: this.currentFilter,
      taskStats,
      eventHandlers: {
        onFilterChange: this.handleFilterChange.bind(this),
      },
    });

    // Initialize TaskList
    this.taskList = new TaskList({
      tasks: this.getFilteredTasks(),
      filter: this.currentFilter,
      eventHandlers: {
        onTaskToggle: this.handleTaskToggle.bind(this),
        onTaskUpdate: this.handleTaskEditWrapper.bind(this),
        onTaskDelete: this.handleTaskDelete.bind(this),
      },
    });
  }

  private setupEventListeners(): void {
    // Global keyboard shortcuts
    document.addEventListener(
      'keydown',
      this.handleKeyboardShortcuts.bind(this)
    );

    // Error retry button
    const errorRetryBtn = document.getElementById('error-retry');
    if (errorRetryBtn) {
      errorRetryBtn.addEventListener('click', () => {
        window.location.reload();
      });
    }

    // Window beforeunload for unsaved changes
    window.addEventListener('beforeunload', (e) => {
      if (this.isEditMode) {
        e.preventDefault();
        e.returnValue = '編集中の内容が失われますがよろしいですか？';
      }
    });
  }

  private setupErrorHandling(): void {
    // Global error handler
    window.addEventListener('error', (e) => {
      console.error('Global error:', e.error);
      this.showError('予期しないエラーが発生しました。');
    });

    // Unhandled promise rejection handler
    window.addEventListener('unhandledrejection', (e) => {
      console.error('Unhandled promise rejection:', e.reason);
      this.showError('データの処理中にエラーが発生しました。');
    });
  }

  private handleKeyboardShortcuts(e: KeyboardEvent): void {
    // Don't handle shortcuts when typing in input fields
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement
    ) {
      return;
    }

    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case 'n':
          e.preventDefault();
          this.focusTaskForm();
          break;
        case '/':
          e.preventDefault();
          // Future: Focus search input
          break;
        case 'Escape':
          if (this.isEditMode) {
            this.handleFormCancel();
          }
          break;
      }
    }
  }

  private handleTaskSubmit(data: TaskFormData): void {
    try {
      if (this.isEditMode && this.editingTaskId) {
        // Update existing task
        const updatedTask = this.taskService.updateTask(this.editingTaskId, {
          title: data.title,
          description: data.description,
          priority: data.priority,
          dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
        });

        this.taskList.updateTask(this.editingTaskId, updatedTask);
        this.showSuccessMessage('タスクを更新しました');
        this.exitEditMode();
      } else {
        // Create new task
        const newTask = this.taskService.createTask({
          title: data.title,
          description: data.description,
          priority: data.priority,
          status: 'pending',
          dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
        });

        this.taskList.addTask(newTask);
        this.showSuccessMessage('タスクを追加しました');
      }

      this.updateStats();
      this.refreshTaskList();
    } catch (error) {
      console.error('Error saving task:', error);
      this.showError('タスクの保存に失敗しました。');
    }
  }

  private handleFormCancel(): void {
    if (this.isEditMode) {
      this.exitEditMode();
    }
    this.taskForm.reset();
  }

  private handleTaskToggle(taskId: string): void {
    try {
      const updatedTask = this.taskService.toggleTaskStatus(taskId);
      this.taskList.updateTask(taskId, updatedTask);
      this.updateStats();

      const action = updatedTask.status === 'completed' ? '完了' : '未完了';
      this.showSuccessMessage(`タスクを${action}にしました`);
    } catch (error) {
      console.error('Error toggling task:', error);
      this.showError('タスクの状態変更に失敗しました。');
    }
  }

  private handleTaskEditWrapper(taskId: string): void {
    const task = this.taskService.getTaskById(taskId);
    if (task) {
      this.handleTaskEdit(taskId, task);
    }
  }

  private handleTaskEdit(taskId: string, task: Task): void {
    this.isEditMode = true;
    this.editingTaskId = taskId;
    this.taskForm.updateTask(task);
    this.focusTaskForm();
  }

  private handleTaskDelete(taskId: string): void {
    try {
      const success = this.taskService.deleteTask(taskId);
      if (success) {
        this.taskList.removeTask(taskId);
        this.updateStats();
        this.refreshTaskList();
        this.showSuccessMessage('タスクを削除しました');

        // If we were editing this task, exit edit mode
        if (this.editingTaskId === taskId) {
          this.exitEditMode();
        }
      }
    } catch (error) {
      console.error('Error deleting task:', error);
      this.showError('タスクの削除に失敗しました。');
    }
  }

  private handleFilterChange(filter: FilterState): void {
    this.currentFilter = filter;
    this.refreshTaskList();
  }

  private getFilteredTasks(): Task[] {
    return this.taskService.getTasks(this.currentFilter);
  }

  private refreshTaskList(): void {
    const filteredTasks = this.getFilteredTasks();
    this.taskList.updateTasks(filteredTasks, this.currentFilter);
  }

  private updateStats(): void {
    const stats = this.taskService.getTaskStats();
    this.filterBar.updateTaskStats(stats);
  }

  private exitEditMode(): void {
    this.isEditMode = false;
    this.editingTaskId = null;
    this.taskForm.reset();
  }

  private focusTaskForm(): void {
    const titleInput = document.querySelector(
      '#task-title'
    ) as HTMLInputElement;
    if (titleInput) {
      titleInput.focus();
    }
  }

  private showSuccessMessage(message: string): void {
    // Simple toast notification - could be enhanced with a proper toast component
    const toast = document.createElement('div');
    toast.className = 'toast toast-success';
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-show');
    }, 10);

    setTimeout(() => {
      toast.classList.remove('toast-show');
      setTimeout(() => {
        if (toast.parentNode) {
          document.body.removeChild(toast);
        }
      }, 300);
    }, 3000);
  }

  private showError(message: string): void {
    const errorBoundary = document.getElementById('error-boundary');
    const errorMessage = document.getElementById('error-message');

    if (errorBoundary && errorMessage) {
      errorMessage.textContent = message;
      errorBoundary.style.display = 'flex';

      // Hide main content
      const header = document.querySelector('.header') as HTMLElement;
      const main = document.querySelector('.main-content') as HTMLElement;
      if (header) header.style.display = 'none';
      if (main) main.style.display = 'none';
    } else {
      // Fallback to alert
      showAlertModal('エラー', message);
    }
  }

  async render(): Promise<void> {
    try {
      // Hide loading screen
      const loadingScreen = document.getElementById('loading');
      if (loadingScreen) {
        loadingScreen.style.display = 'none';
      }

      // Show main content
      const header = document.querySelector('.header') as HTMLElement;
      const main = document.querySelector('.main-content') as HTMLElement;

      if (header) header.style.display = 'block';
      if (main) main.style.display = 'block';

      // Render components
      const taskFormContainer = document.getElementById('task-form-container');
      const filterBarContainer = document.getElementById(
        'filter-bar-container'
      );
      const taskListContainer = document.getElementById('task-list-container');

      if (taskFormContainer) {
        taskFormContainer.appendChild(this.taskForm.render());
      }

      if (filterBarContainer) {
        filterBarContainer.appendChild(this.filterBar.render());
      }

      if (taskListContainer) {
        taskListContainer.appendChild(this.taskList.render());
      }

      // Update initial stats
      this.updateStats();

      console.log('TodoApp initialized successfully');
    } catch (error) {
      console.error('Error initializing app:', error);
      this.showError('アプリケーションの初期化に失敗しました。');
    }
  }
}

// Initialize application
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const app = new TodoApp();
    await app.render();
  } catch (error) {
    console.error('Failed to start application:', error);

    // Show error in loading screen
    const loadingText = document.querySelector('.loading-text');
    if (loadingText) {
      loadingText.textContent = 'アプリケーションの起動に失敗しました。';
    }
  }
});

// Add toast styles
const toastStyles = `
.toast {
  position: fixed;
  top: 20px;
  right: 20px;
  background-color: #4caf50;
  color: white;
  padding: 12px 20px;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transform: translateX(100%);
  transition: transform 0.3s ease-in-out;
  z-index: 10000;
  font-size: 14px;
  max-width: 300px;
}

.toast.toast-show {
  transform: translateX(0);
}

.toast.toast-success {
  background-color: #4caf50;
}

.toast.toast-error {
  background-color: #f44336;
}

@media (max-width: 767px) {
  .toast {
    top: 10px;
    right: 10px;
    left: 10px;
    max-width: none;
  }
}
`;

// Inject toast styles
const style = document.createElement('style');
style.textContent = toastStyles;
document.head.appendChild(style);
