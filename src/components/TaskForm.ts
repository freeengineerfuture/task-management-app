import type { Task, Priority, TaskFormData } from '@/types';
import { validateTask } from '@/utils/validation';
import { formatDateForInput } from '@/utils/dateUtils';

export interface TaskFormOptions {
  editMode?: boolean;
  task?: Task;
  onSubmit?: (data: TaskFormData) => void;
  onCancel?: () => void;
}

export class TaskForm {
  private element: HTMLElement | null = null;
  private options: TaskFormOptions;
  private formData: TaskFormData;

  constructor(options: TaskFormOptions = {}) {
    this.options = options;
    this.formData = this.initializeFormData();
  }

  render(): HTMLElement {
    this.element = document.createElement('div');
    this.element.className = 'task-form';

    const form = document.createElement('form');
    form.className = 'task-form-content';
    form.setAttribute('novalidate', '');

    // Title field
    const titleGroup = this.createTitleField();
    form.appendChild(titleGroup);

    // Description field
    const descGroup = this.createDescriptionField();
    form.appendChild(descGroup);

    // Priority and due date row
    const metaRow = document.createElement('div');
    metaRow.className = 'task-form-row';

    const priorityGroup = this.createPriorityField();
    const dueDateGroup = this.createDueDateField();

    metaRow.appendChild(priorityGroup);
    metaRow.appendChild(dueDateGroup);
    form.appendChild(metaRow);

    // Action buttons
    const actionsGroup = this.createActionButtons();
    form.appendChild(actionsGroup);

    this.element.appendChild(form);
    this.attachEventListeners();

    return this.element;
  }

  private initializeFormData(): TaskFormData {
    if (this.options.editMode && this.options.task) {
      const task = this.options.task;
      return {
        title: task.title,
        description: task.description,
        priority: task.priority,
        dueDate: task.dueDate ? formatDateForInput(task.dueDate) : undefined,
      };
    }

    return {
      title: '',
      description: '',
      priority: 'medium',
    };
  }

  private createTitleField(): HTMLElement {
    const group = document.createElement('div');
    group.className = 'form-group';

    const label = document.createElement('label');
    label.className = 'form-label';
    label.textContent = 'タスクタイトル *';
    label.setAttribute('for', 'task-title');

    const input = document.createElement('input');
    input.type = 'text';
    input.id = 'task-title';
    input.className = 'form-input';
    input.placeholder = 'タスクの内容を入力してください';
    input.value = this.formData.title;
    input.maxLength = 200;
    input.required = true;

    const errorDiv = document.createElement('div');
    errorDiv.className = 'form-error';
    errorDiv.id = 'title-error';

    group.appendChild(label);
    group.appendChild(input);
    group.appendChild(errorDiv);

    return group;
  }

  private createDescriptionField(): HTMLElement {
    const group = document.createElement('div');
    group.className = 'form-group';

    const label = document.createElement('label');
    label.className = 'form-label';
    label.textContent = '説明（任意）';
    label.setAttribute('for', 'task-description');

    const textarea = document.createElement('textarea');
    textarea.id = 'task-description';
    textarea.className = 'form-textarea';
    textarea.placeholder = 'タスクの詳細な説明を入力してください';
    textarea.value = this.formData.description || '';
    textarea.maxLength = 1000;
    textarea.rows = 3;

    const help = document.createElement('div');
    help.className = 'form-help';
    help.textContent = '最大1000文字まで入力できます';

    group.appendChild(label);
    group.appendChild(textarea);
    group.appendChild(help);

    return group;
  }

  private createPriorityField(): HTMLElement {
    const group = document.createElement('div');
    group.className = 'form-group form-group-half';

    const label = document.createElement('label');
    label.className = 'form-label';
    label.textContent = '優先度';
    label.setAttribute('for', 'task-priority');

    const select = document.createElement('select');
    select.id = 'task-priority';
    select.className = 'form-select';

    const priorities: { value: Priority; label: string }[] = [
      { value: 'high', label: '高' },
      { value: 'medium', label: '中' },
      { value: 'low', label: '低' },
    ];

    priorities.forEach(({ value, label }) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      if (value === this.formData.priority) {
        option.selected = true;
      }
      select.appendChild(option);
    });

    group.appendChild(label);
    group.appendChild(select);

    return group;
  }

  private createDueDateField(): HTMLElement {
    const group = document.createElement('div');
    group.className = 'form-group form-group-half';

    const label = document.createElement('label');
    label.className = 'form-label';
    label.textContent = '期限（任意）';
    label.setAttribute('for', 'task-due-date');

    const input = document.createElement('input');
    input.type = 'date';
    input.id = 'task-due-date';
    input.className = 'form-input';
    if (this.formData.dueDate) {
      input.value = this.formData.dueDate;
    }

    // Set min date to today
    const today = new Date();
    input.min = formatDateForInput(today);

    group.appendChild(label);
    group.appendChild(input);

    return group;
  }

  private createActionButtons(): HTMLElement {
    const group = document.createElement('div');
    group.className = 'task-form-actions';

    if (this.options.onCancel) {
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn btn-secondary';
      cancelBtn.textContent = 'キャンセル';
      group.appendChild(cancelBtn);
    }

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'btn btn-primary';
    submitBtn.textContent = this.options.editMode ? '更新' : '追加';

    group.appendChild(submitBtn);

    return group;
  }

  private attachEventListeners(): void {
    if (!this.element) return;

    const form = this.element.querySelector('form') as HTMLFormElement;
    const titleInput = this.element.querySelector(
      '#task-title'
    ) as HTMLInputElement;
    const descTextarea = this.element.querySelector(
      '#task-description'
    ) as HTMLTextAreaElement;
    const prioritySelect = this.element.querySelector(
      '#task-priority'
    ) as HTMLSelectElement;
    const dueDateInput = this.element.querySelector(
      '#task-due-date'
    ) as HTMLInputElement;
    const cancelBtn = this.element.querySelector(
      '.btn-secondary'
    ) as HTMLButtonElement;

    // Form submission
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSubmit();
    });

    // Real-time validation
    titleInput.addEventListener('input', () => {
      this.validateField('title', titleInput.value);
    });

    titleInput.addEventListener('blur', () => {
      this.validateField('title', titleInput.value);
    });

    descTextarea.addEventListener('input', () => {
      this.validateField('description', descTextarea.value);
    });

    // Update form data
    titleInput.addEventListener('input', () => {
      this.formData.title = titleInput.value;
    });

    descTextarea.addEventListener('input', () => {
      this.formData.description = descTextarea.value;
    });

    prioritySelect.addEventListener('change', () => {
      this.formData.priority = prioritySelect.value as Priority;
    });

    dueDateInput.addEventListener('change', () => {
      this.formData.dueDate = dueDateInput.value || undefined;
    });

    // Cancel button
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        if (this.options.onCancel) {
          this.options.onCancel();
        }
      });
    }
  }

  private validateField(field: string, value: string): void {
    if (!this.element) return;

    const errorElement = this.element.querySelector(
      `#${field}-error`
    ) as HTMLElement;
    const inputElement = this.element.querySelector(`#task-${field}`) as
      | HTMLInputElement
      | HTMLTextAreaElement;

    if (!errorElement || !inputElement) return;

    let isValid = true;
    let errorMessage = '';

    if (field === 'title') {
      if (!value.trim()) {
        isValid = false;
        errorMessage = 'タスクタイトルは必須です';
      } else if (value.length > 200) {
        isValid = false;
        errorMessage = 'タスクタイトルは200文字以内で入力してください';
      }
    } else if (field === 'description') {
      if (value.length > 1000) {
        isValid = false;
        errorMessage = '説明は1000文字以内で入力してください';
      }
    }

    // Update UI
    if (isValid) {
      inputElement.classList.remove('error');
      errorElement.textContent = '';
    } else {
      inputElement.classList.add('error');
      errorElement.textContent = errorMessage;
    }
  }

  private handleSubmit(): void {
    const validation = validateTask(this.formData);

    if (!validation.isValid) {
      this.showValidationErrors(validation.errors);
      return;
    }

    if (this.options.onSubmit) {
      this.options.onSubmit(this.formData);
    }

    this.reset();
  }

  private showValidationErrors(errors: string[]): void {
    if (!this.element) return;

    // Clear previous errors
    const errorElements = this.element.querySelectorAll('.form-error');
    errorElements.forEach((el) => (el.textContent = ''));

    const inputElements = this.element.querySelectorAll(
      '.form-input, .form-textarea'
    );
    inputElements.forEach((el) => el.classList.remove('error'));

    // Show new errors
    errors.forEach((error) => {
      if (error.includes('タイトル')) {
        const titleInput = this.element!.querySelector(
          '#task-title'
        ) as HTMLInputElement;
        const titleError = this.element!.querySelector(
          '#title-error'
        ) as HTMLElement;
        titleInput.classList.add('error');
        titleError.textContent = error;
        titleInput.focus();
      }
    });
  }

  reset(): void {
    if (!this.element) return;

    this.formData = this.initializeFormData();

    const form = this.element.querySelector('form') as HTMLFormElement;
    form.reset();

    // Clear errors
    const errorElements = this.element.querySelectorAll('.form-error');
    errorElements.forEach((el) => (el.textContent = ''));

    const inputElements = this.element.querySelectorAll(
      '.form-input, .form-textarea'
    );
    inputElements.forEach((el) => el.classList.remove('error'));
  }

  updateTask(task: Task): void {
    this.options.editMode = true;
    this.options.task = task;
    this.formData = this.initializeFormData();

    if (!this.element) return;

    const titleInput = this.element.querySelector(
      '#task-title'
    ) as HTMLInputElement;
    const descTextarea = this.element.querySelector(
      '#task-description'
    ) as HTMLTextAreaElement;
    const prioritySelect = this.element.querySelector(
      '#task-priority'
    ) as HTMLSelectElement;
    const dueDateInput = this.element.querySelector(
      '#task-due-date'
    ) as HTMLInputElement;
    const submitBtn = this.element.querySelector(
      'button[type="submit"]'
    ) as HTMLButtonElement;

    titleInput.value = this.formData.title;
    descTextarea.value = this.formData.description || '';
    prioritySelect.value = this.formData.priority;
    dueDateInput.value = this.formData.dueDate || '';
    submitBtn.textContent = '更新';
  }

  destroy(): void {
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
  }
}
