import type { Task, FilterState, ComponentEventHandlers } from '@/types';
import { TaskItem } from './TaskItem';

export interface TaskListOptions {
  tasks: Task[];
  filter?: FilterState;
  eventHandlers?: ComponentEventHandlers;
}

export class TaskList {
  private element: HTMLElement | null = null;
  private tasks: Task[];
  private filter?: FilterState;
  private eventHandlers: ComponentEventHandlers;
  private taskItems: Map<string, TaskItem> = new Map();

  constructor(options: TaskListOptions) {
    this.tasks = options.tasks;
    this.filter = options.filter;
    this.eventHandlers = options.eventHandlers || {};
  }

  render(): HTMLElement {
    this.element = document.createElement('div');
    this.element.className = 'task-list';

    this.renderTasks();
    return this.element;
  }

  private renderTasks(): void {
    if (!this.element) return;

    // Clear existing content
    this.element.innerHTML = '';
    this.taskItems.clear();

    if (this.tasks.length === 0) {
      this.renderEmptyState();
      return;
    }

    // Create container for task items
    const container = document.createElement('div');
    container.className = 'task-list-container';

    this.tasks.forEach((task) => {
      const taskItem = new TaskItem({
        task,
        eventHandlers: this.eventHandlers,
      });

      const taskElement = taskItem.render();
      container.appendChild(taskElement);
      this.taskItems.set(task.id, taskItem);
    });

    this.element.appendChild(container);
  }

  private renderEmptyState(): void {
    if (!this.element) return;

    const emptyState = document.createElement('div');
    emptyState.className = 'task-list-empty';

    const icon = document.createElement('div');
    icon.className = 'task-list-empty-icon';
    icon.innerHTML = '📝';

    const title = document.createElement('h3');
    title.className = 'task-list-empty-title';

    const message = document.createElement('p');
    message.className = 'task-list-empty-message';

    // Customize empty state based on filter
    if (this.filter) {
      if (this.filter.status === 'completed') {
        title.textContent = '完了したタスクがありません';
        message.textContent = 'タスクを完了すると、ここに表示されます';
      } else if (this.filter.status === 'pending') {
        title.textContent = '未完了のタスクがありません';
        message.textContent = 'すべてのタスクが完了しています！';
      } else if (this.filter.priority) {
        const priorityLabels = { high: '高', medium: '中', low: '低' };
        title.textContent = `優先度「${priorityLabels[this.filter.priority]}」のタスクがありません`;
        message.textContent = '他の優先度のタスクを確認してみてください';
      } else {
        title.textContent = 'タスクが見つかりません';
        message.textContent =
          'フィルターを変更するか、新しいタスクを追加してください';
      }
    } else {
      title.textContent = 'タスクがありません';
      message.textContent = '新しいタスクを追加して始めましょう！';
    }

    emptyState.appendChild(icon);
    emptyState.appendChild(title);
    emptyState.appendChild(message);

    this.element.appendChild(emptyState);
  }

  updateTasks(tasks: Task[], filter?: FilterState): void {
    this.tasks = tasks;
    this.filter = filter;
    this.renderTasks();
  }

  updateTask(taskId: string, updatedTask: Task): void {
    const taskIndex = this.tasks.findIndex((task) => task.id === taskId);
    if (taskIndex !== -1) {
      this.tasks[taskIndex] = updatedTask;

      const taskItem = this.taskItems.get(taskId);
      if (taskItem) {
        taskItem.updateTask(updatedTask);
      }
    }
  }

  removeTask(taskId: string): void {
    this.tasks = this.tasks.filter((task) => task.id !== taskId);

    const taskItem = this.taskItems.get(taskId);
    if (taskItem) {
      // Add animation before removal
      const element = taskItem.getElement();
      if (element) {
        element.classList.add('task-deleting');
        setTimeout(() => {
          taskItem.destroy();
          this.taskItems.delete(taskId);

          // If no tasks left, show empty state
          if (this.tasks.length === 0) {
            this.renderTasks();
          }
        }, 300);
      }
    }
  }

  addTask(task: Task): void {
    this.tasks.push(task);

    // If we were showing empty state, re-render
    if (this.tasks.length === 1) {
      this.renderTasks();
      return;
    }

    // Otherwise, add the new task item
    if (!this.element) return;

    const container = this.element.querySelector('.task-list-container');
    if (!container) return;

    const taskItem = new TaskItem({
      task,
      eventHandlers: this.eventHandlers,
    });

    const taskElement = taskItem.render();

    // Add animation for new task
    taskElement.style.opacity = '0';
    taskElement.style.transform = 'translateY(-20px)';

    container.appendChild(taskElement);
    this.taskItems.set(task.id, taskItem);

    // Trigger animation
    setTimeout(() => {
      taskElement.style.transition = 'all 0.3s ease-in-out';
      taskElement.style.opacity = '1';
      taskElement.style.transform = 'translateY(0)';
    }, 10);
  }

  focusTask(taskId: string): void {
    const taskItem = this.taskItems.get(taskId);
    if (taskItem) {
      const element = taskItem.getElement();
      if (element) {
        element.focus();
        element.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }
    }
  }

  getStats(): {
    total: number;
    completed: number;
    pending: number;
    overdue: number;
  } {
    const now = new Date();
    const stats = {
      total: this.tasks.length,
      completed: 0,
      pending: 0,
      overdue: 0,
    };

    this.tasks.forEach((task) => {
      if (task.status === 'completed') {
        stats.completed++;
      } else {
        stats.pending++;
        if (task.dueDate && task.dueDate < now) {
          stats.overdue++;
        }
      }
    });

    return stats;
  }

  highlightTasks(searchTerm: string): void {
    if (!searchTerm.trim()) {
      this.clearHighlights();
      return;
    }

    const searchLower = searchTerm.toLowerCase();

    this.taskItems.forEach((taskItem, taskId) => {
      const task = this.tasks.find((t) => t.id === taskId);
      if (!task) return;

      const element = taskItem.getElement();
      if (!element) return;

      const titleMatches = task.title.toLowerCase().includes(searchLower);
      const descMatches =
        task.description &&
        task.description.toLowerCase().includes(searchLower);

      if (titleMatches || descMatches) {
        element.classList.add('task-item-highlighted');
        this.highlightText(element, searchTerm);
      } else {
        element.classList.remove('task-item-highlighted');
        element.style.opacity = '0.5';
      }
    });
  }

  private highlightText(element: HTMLElement, searchTerm: string): void {
    const titleElement = element.querySelector('.task-item-title');
    const descElement = element.querySelector('.task-item-description');

    if (titleElement) {
      titleElement.innerHTML = this.wrapSearchTerm(
        titleElement.textContent || '',
        searchTerm
      );
    }

    if (descElement) {
      descElement.innerHTML = this.wrapSearchTerm(
        descElement.textContent || '',
        searchTerm
      );
    }
  }

  private wrapSearchTerm(text: string, searchTerm: string): string {
    const regex = new RegExp(`(${searchTerm})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
  }

  clearHighlights(): void {
    this.taskItems.forEach((taskItem) => {
      const element = taskItem.getElement();
      if (!element) return;

      element.classList.remove('task-item-highlighted');
      element.style.opacity = '';

      // Restore original text content
      const titleElement = element.querySelector('.task-item-title');
      const descElement = element.querySelector('.task-item-description');

      if (titleElement) {
        const taskId = element.getAttribute('data-task-id');
        const task = this.tasks.find((t) => t.id === taskId);
        if (task) {
          titleElement.textContent = task.title;
        }
      }

      if (descElement) {
        const taskId = element.getAttribute('data-task-id');
        const task = this.tasks.find((t) => t.id === taskId);
        if (task && task.description) {
          descElement.textContent = task.description;
        }
      }
    });
  }

  destroy(): void {
    this.taskItems.forEach((taskItem) => {
      taskItem.destroy();
    });
    this.taskItems.clear();

    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
  }
}
