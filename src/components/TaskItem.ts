import type { Task, ComponentEventHandlers } from '@/types';
import {
  formatDate,
  getRelativeDateString,
  isOverdue,
  isDueToday,
  isDueSoon,
} from '@/utils/dateUtils';
import { showConfirmModal } from './Modal';

export interface TaskItemOptions {
  task: Task;
  eventHandlers?: ComponentEventHandlers;
}

export class TaskItem {
  private element: HTMLElement | null = null;
  private task: Task;
  private eventHandlers: ComponentEventHandlers;

  constructor(options: TaskItemOptions) {
    this.task = options.task;
    this.eventHandlers = options.eventHandlers || {};
  }

  render(): HTMLElement {
    this.element = document.createElement('div');
    this.element.className = this.getTaskItemClasses();
    this.element.setAttribute('data-task-id', this.task.id);

    // Main container
    const container = document.createElement('div');
    container.className = 'task-item-container';

    // Checkbox area
    const checkboxArea = this.createCheckboxArea();
    container.appendChild(checkboxArea);

    // Content area
    const contentArea = this.createContentArea();
    container.appendChild(contentArea);

    // Actions area
    const actionsArea = this.createActionsArea();
    container.appendChild(actionsArea);

    this.element.appendChild(container);
    this.attachEventListeners();

    return this.element;
  }

  private getTaskItemClasses(): string {
    const classes = ['task-item'];

    if (this.task.status === 'completed') {
      classes.push('task-item-completed');
    }

    if (this.task.dueDate) {
      if (isOverdue(this.task.dueDate) && this.task.status === 'pending') {
        classes.push('task-item-overdue');
      } else if (isDueToday(this.task.dueDate)) {
        classes.push('task-item-due-today');
      } else if (isDueSoon(this.task.dueDate)) {
        classes.push('task-item-due-soon');
      }
    }

    classes.push(`task-item-priority-${this.task.priority}`);

    return classes.join(' ');
  }

  private createCheckboxArea(): HTMLElement {
    const area = document.createElement('div');
    area.className = 'task-item-checkbox-area';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = `task-checkbox-${this.task.id}`;
    checkbox.className = 'task-item-checkbox';
    checkbox.checked = this.task.status === 'completed';
    checkbox.setAttribute(
      'aria-label',
      `タスク「${this.task.title}」を${this.task.status === 'completed' ? '未完了' : '完了'}にする`
    );

    const label = document.createElement('label');
    label.setAttribute('for', `task-checkbox-${this.task.id}`);
    label.className = 'task-item-checkbox-label';

    area.appendChild(checkbox);
    area.appendChild(label);

    return area;
  }

  private createContentArea(): HTMLElement {
    const area = document.createElement('div');
    area.className = 'task-item-content';

    // Title
    const title = document.createElement('h3');
    title.className = 'task-item-title';
    title.textContent = this.task.title;
    area.appendChild(title);

    // Description (if exists)
    if (this.task.description) {
      const description = document.createElement('p');
      description.className = 'task-item-description';
      description.textContent = this.task.description;
      area.appendChild(description);
    }

    // Metadata row
    const metaRow = document.createElement('div');
    metaRow.className = 'task-item-meta';

    // Priority badge
    const priorityBadge = this.createPriorityBadge();
    metaRow.appendChild(priorityBadge);

    // Due date (if exists)
    if (this.task.dueDate) {
      const dueDateElement = this.createDueDateElement();
      metaRow.appendChild(dueDateElement);
    }

    // Created date
    const createdElement = this.createCreatedElement();
    metaRow.appendChild(createdElement);

    area.appendChild(metaRow);

    return area;
  }

  private createPriorityBadge(): HTMLElement {
    const badge = document.createElement('span');
    badge.className = `priority-badge priority-${this.task.priority}`;

    const priorityLabels = {
      high: '高',
      medium: '中',
      low: '低',
    };

    badge.textContent = priorityLabels[this.task.priority];

    return badge;
  }

  private createDueDateElement(): HTMLElement {
    const element = document.createElement('span');
    element.className = 'task-item-due-date';

    const icon = document.createElement('span');
    icon.className = 'task-item-icon';
    icon.innerHTML = '📅';

    const text = document.createElement('span');
    text.textContent = getRelativeDateString(this.task.dueDate!);

    element.appendChild(icon);
    element.appendChild(text);

    return element;
  }

  private createCreatedElement(): HTMLElement {
    const element = document.createElement('span');
    element.className = 'task-item-created';

    const text = document.createElement('span');
    text.textContent = `作成: ${formatDate(this.task.createdAt)}`;

    element.appendChild(text);

    return element;
  }

  private createActionsArea(): HTMLElement {
    const area = document.createElement('div');
    area.className = 'task-item-actions';

    // Edit button
    const editBtn = document.createElement('button');
    editBtn.className = 'btn btn-sm btn-secondary task-item-edit';
    editBtn.innerHTML = '✏️';
    editBtn.setAttribute('aria-label', `タスク「${this.task.title}」を編集`);
    editBtn.title = '編集';

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn btn-sm btn-danger task-item-delete';
    deleteBtn.innerHTML = '🗑️';
    deleteBtn.setAttribute('aria-label', `タスク「${this.task.title}」を削除`);
    deleteBtn.title = '削除';

    area.appendChild(editBtn);
    area.appendChild(deleteBtn);

    return area;
  }

  private attachEventListeners(): void {
    if (!this.element) return;

    // Checkbox toggle
    const checkbox = this.element.querySelector(
      '.task-item-checkbox'
    ) as HTMLInputElement;
    checkbox.addEventListener('change', () => {
      if (this.eventHandlers.onTaskToggle) {
        this.eventHandlers.onTaskToggle(this.task.id);
      }
    });

    // Edit button
    const editBtn = this.element.querySelector(
      '.task-item-edit'
    ) as HTMLButtonElement;
    editBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.eventHandlers.onTaskUpdate) {
        // Emit edit event with current task data
        this.eventHandlers.onTaskUpdate(this.task.id, this.task);
      }
    });

    // Delete button
    const deleteBtn = this.element.querySelector(
      '.task-item-delete'
    ) as HTMLButtonElement;
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handleDeleteClick();
    });

    // Click on content area to focus checkbox
    const contentArea = this.element.querySelector(
      '.task-item-content'
    ) as HTMLElement;
    contentArea.addEventListener('click', () => {
      checkbox.focus();
    });

    // Keyboard navigation
    this.element.addEventListener('keydown', (e) => {
      this.handleKeydown(e);
    });

    // Make the item focusable
    this.element.setAttribute('tabindex', '0');
  }

  private handleDeleteClick(): void {
    showConfirmModal(
      'タスクの削除',
      `「${this.task.title}」を削除しますか？\nこの操作は取り消せません。`,
      () => {
        if (this.eventHandlers.onTaskDelete) {
          this.eventHandlers.onTaskDelete(this.task.id);
        }
      }
    );
  }

  private handleKeydown(e: KeyboardEvent): void {
    switch (e.key) {
      case ' ':
      case 'Enter': {
        e.preventDefault();
        const checkbox = this.element!.querySelector(
          '.task-item-checkbox'
        ) as HTMLInputElement;
        checkbox.click();
        break;
      }

      case 'Delete':
      case 'Backspace':
        e.preventDefault();
        this.handleDeleteClick();
        break;

      case 'e':
      case 'E': {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          const editBtn = this.element!.querySelector(
            '.task-item-edit'
          ) as HTMLButtonElement;
          editBtn.click();
        }
        break;
      }
    }
  }

  updateTask(task: Task): void {
    this.task = task;

    if (!this.element) return;

    // Update classes
    this.element.className = this.getTaskItemClasses();

    // Update checkbox
    const checkbox = this.element.querySelector(
      '.task-item-checkbox'
    ) as HTMLInputElement;
    checkbox.checked = task.status === 'completed';

    // Update title
    const title = this.element.querySelector('.task-item-title') as HTMLElement;
    title.textContent = task.title;

    // Update description
    const existingDesc = this.element.querySelector('.task-item-description');
    if (task.description) {
      if (existingDesc) {
        existingDesc.textContent = task.description;
      } else {
        const description = document.createElement('p');
        description.className = 'task-item-description';
        description.textContent = task.description;
        const content = this.element.querySelector(
          '.task-item-content'
        ) as HTMLElement;
        const title = content.querySelector('.task-item-title') as HTMLElement;
        content.insertBefore(description, title.nextSibling);
      }
    } else if (existingDesc) {
      existingDesc.remove();
    }

    // Update metadata
    this.updateMetadata();
  }

  private updateMetadata(): void {
    if (!this.element) return;

    const metaRow = this.element.querySelector(
      '.task-item-meta'
    ) as HTMLElement;
    metaRow.innerHTML = '';

    // Priority badge
    const priorityBadge = this.createPriorityBadge();
    metaRow.appendChild(priorityBadge);

    // Due date
    if (this.task.dueDate) {
      const dueDateElement = this.createDueDateElement();
      metaRow.appendChild(dueDateElement);
    }

    // Created date
    const createdElement = this.createCreatedElement();
    metaRow.appendChild(createdElement);
  }

  getElement(): HTMLElement | null {
    return this.element;
  }

  getTaskId(): string {
    return this.task.id;
  }

  destroy(): void {
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
  }
}
