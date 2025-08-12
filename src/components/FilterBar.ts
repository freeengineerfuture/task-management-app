import type { FilterState, Priority, ComponentEventHandlers } from '@/types';

export interface FilterBarOptions {
  initialFilter?: FilterState;
  eventHandlers?: ComponentEventHandlers;
  taskStats?: {
    total: number;
    completed: number;
    pending: number;
    overdue: number;
  };
}

export class FilterBar {
  private element: HTMLElement | null = null;
  private filter: FilterState;
  private eventHandlers: ComponentEventHandlers;
  private taskStats: FilterBarOptions['taskStats'];

  constructor(options: FilterBarOptions = {}) {
    this.filter = options.initialFilter || {
      status: 'all',
      sortBy: 'createdAt',
      sortOrder: 'desc',
    };
    this.eventHandlers = options.eventHandlers || {};
    this.taskStats = options.taskStats;
  }

  render(): HTMLElement {
    this.element = document.createElement('div');
    this.element.className = 'filter-bar';

    // Main container
    const container = document.createElement('div');
    container.className = 'filter-bar-container';

    // Left section - Status filters
    const leftSection = this.createStatusFilters();
    container.appendChild(leftSection);

    // Right section - Sort and priority filters
    const rightSection = this.createSortAndFilters();
    container.appendChild(rightSection);

    this.element.appendChild(container);
    this.attachEventListeners();

    return this.element;
  }

  private createStatusFilters(): HTMLElement {
    const section = document.createElement('div');
    section.className = 'filter-bar-status';

    const statusFilters = [
      { value: 'all', label: 'すべて', count: this.taskStats?.total || 0 },
      {
        value: 'pending',
        label: '未完了',
        count: this.taskStats?.pending || 0,
      },
      {
        value: 'completed',
        label: '完了済み',
        count: this.taskStats?.completed || 0,
      },
    ];

    statusFilters.forEach(({ value, label, count }) => {
      const button = document.createElement('button');
      button.className = `filter-status-btn ${
        this.filter.status === value ? 'active' : ''
      }`;
      button.setAttribute('data-status', value);
      button.setAttribute(
        'aria-pressed',
        (this.filter.status === value).toString()
      );

      const labelSpan = document.createElement('span');
      labelSpan.textContent = label;

      const countSpan = document.createElement('span');
      countSpan.className = 'filter-status-count';
      countSpan.textContent = count.toString();

      button.appendChild(labelSpan);
      button.appendChild(countSpan);

      section.appendChild(button);
    });

    return section;
  }

  private createSortAndFilters(): HTMLElement {
    const section = document.createElement('div');
    section.className = 'filter-bar-controls';

    // Priority filter dropdown
    const priorityGroup = this.createPriorityFilter();
    section.appendChild(priorityGroup);

    // Sort dropdown
    const sortGroup = this.createSortControls();
    section.appendChild(sortGroup);

    // Clear filters button
    const clearBtn = this.createClearButton();
    section.appendChild(clearBtn);

    return section;
  }

  private createPriorityFilter(): HTMLElement {
    const group = document.createElement('div');
    group.className = 'filter-group';

    const label = document.createElement('label');
    label.className = 'filter-label';
    label.textContent = '優先度';
    label.setAttribute('for', 'priority-filter');

    const select = document.createElement('select');
    select.id = 'priority-filter';
    select.className = 'filter-select';

    const options = [
      { value: '', label: 'すべて' },
      { value: 'high', label: '高' },
      { value: 'medium', label: '中' },
      { value: 'low', label: '低' },
    ];

    options.forEach(({ value, label }) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      if (
        this.filter.priority === value ||
        (!this.filter.priority && value === '')
      ) {
        option.selected = true;
      }
      select.appendChild(option);
    });

    group.appendChild(label);
    group.appendChild(select);

    return group;
  }

  private createSortControls(): HTMLElement {
    const group = document.createElement('div');
    group.className = 'filter-group';

    const label = document.createElement('label');
    label.className = 'filter-label';
    label.textContent = '並び順';
    label.setAttribute('for', 'sort-filter');

    const select = document.createElement('select');
    select.id = 'sort-filter';
    select.className = 'filter-select';

    const sortOptions = [
      { value: 'createdAt-desc', label: '作成日時（新しい順）' },
      { value: 'createdAt-asc', label: '作成日時（古い順）' },
      { value: 'dueDate-asc', label: '期限（近い順）' },
      { value: 'dueDate-desc', label: '期限（遠い順）' },
      { value: 'priority-desc', label: '優先度（高い順）' },
      { value: 'priority-asc', label: '優先度（低い順）' },
    ];

    const currentSort = `${this.filter.sortBy}-${this.filter.sortOrder}`;

    sortOptions.forEach(({ value, label }) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      if (currentSort === value) {
        option.selected = true;
      }
      select.appendChild(option);
    });

    group.appendChild(label);
    group.appendChild(select);

    return group;
  }

  private createClearButton(): HTMLElement {
    const button = document.createElement('button');
    button.className = 'btn btn-secondary btn-sm filter-clear-btn';
    button.textContent = 'クリア';
    button.title = 'フィルターをクリア';
    button.setAttribute('aria-label', 'すべてのフィルターをクリア');

    return button;
  }

  private attachEventListeners(): void {
    if (!this.element) return;

    // Status filter buttons
    const statusButtons = this.element.querySelectorAll('.filter-status-btn');
    statusButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const status = button.getAttribute(
          'data-status'
        ) as FilterState['status'];
        this.updateStatusFilter(status);
      });
    });

    // Priority filter
    const prioritySelect = this.element.querySelector(
      '#priority-filter'
    ) as HTMLSelectElement;
    prioritySelect.addEventListener('change', () => {
      const priority = prioritySelect.value as Priority | '';
      this.updatePriorityFilter(priority || undefined);
    });

    // Sort filter
    const sortSelect = this.element.querySelector(
      '#sort-filter'
    ) as HTMLSelectElement;
    sortSelect.addEventListener('change', () => {
      const [sortBy, sortOrder] = sortSelect.value.split('-');
      this.updateSortFilter(
        sortBy as FilterState['sortBy'],
        sortOrder as FilterState['sortOrder']
      );
    });

    // Clear button
    const clearButton = this.element.querySelector(
      '.filter-clear-btn'
    ) as HTMLButtonElement;
    clearButton.addEventListener('click', () => {
      this.clearFilters();
    });

    // Keyboard shortcuts
    document.addEventListener(
      'keydown',
      this.handleKeyboardShortcuts.bind(this)
    );
  }

  private updateStatusFilter(status: FilterState['status']): void {
    this.filter.status = status;
    this.updateStatusButtons();
    this.emitFilterChange();
  }

  private updatePriorityFilter(priority?: Priority): void {
    this.filter.priority = priority;
    this.emitFilterChange();
  }

  private updateSortFilter(
    sortBy: FilterState['sortBy'],
    sortOrder: FilterState['sortOrder']
  ): void {
    this.filter.sortBy = sortBy;
    this.filter.sortOrder = sortOrder;
    this.emitFilterChange();
  }

  private updateStatusButtons(): void {
    if (!this.element) return;

    const statusButtons = this.element.querySelectorAll('.filter-status-btn');
    statusButtons.forEach((button) => {
      const status = button.getAttribute('data-status');
      const isActive = status === this.filter.status;

      button.classList.toggle('active', isActive);
      button.setAttribute('aria-pressed', isActive.toString());
    });
  }

  private clearFilters(): void {
    this.filter = {
      status: 'all',
      sortBy: 'createdAt',
      sortOrder: 'desc',
    };

    this.updateUI();
    this.emitFilterChange();
  }

  private updateUI(): void {
    if (!this.element) return;

    // Update status buttons
    this.updateStatusButtons();

    // Update priority select
    const prioritySelect = this.element.querySelector(
      '#priority-filter'
    ) as HTMLSelectElement;
    prioritySelect.value = this.filter.priority || '';

    // Update sort select
    const sortSelect = this.element.querySelector(
      '#sort-filter'
    ) as HTMLSelectElement;
    sortSelect.value = `${this.filter.sortBy}-${this.filter.sortOrder}`;
  }

  private emitFilterChange(): void {
    if (this.eventHandlers.onFilterChange) {
      this.eventHandlers.onFilterChange(this.filter);
    }
  }

  private handleKeyboardShortcuts(e: KeyboardEvent): void {
    // Only handle shortcuts when focus is not in input fields
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement
    ) {
      return;
    }

    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case '1':
          e.preventDefault();
          this.updateStatusFilter('all');
          break;
        case '2':
          e.preventDefault();
          this.updateStatusFilter('pending');
          break;
        case '3':
          e.preventDefault();
          this.updateStatusFilter('completed');
          break;
        case '0':
          e.preventDefault();
          this.clearFilters();
          break;
      }
    }
  }

  updateTaskStats(stats: FilterBarOptions['taskStats']): void {
    this.taskStats = stats;

    if (!this.element) return;

    const statusButtons = this.element.querySelectorAll('.filter-status-btn');
    statusButtons.forEach((button) => {
      const status = button.getAttribute('data-status');
      const countSpan = button.querySelector(
        '.filter-status-count'
      ) as HTMLElement;

      if (countSpan) {
        switch (status) {
          case 'all':
            countSpan.textContent = (stats?.total || 0).toString();
            break;
          case 'pending':
            countSpan.textContent = (stats?.pending || 0).toString();
            break;
          case 'completed':
            countSpan.textContent = (stats?.completed || 0).toString();
            break;
        }
      }
    });

    // Update clear button visibility
    this.updateClearButtonVisibility();
  }

  private updateClearButtonVisibility(): void {
    if (!this.element) return;

    const clearButton = this.element.querySelector(
      '.filter-clear-btn'
    ) as HTMLButtonElement;
    const hasActiveFilters =
      this.filter.status !== 'all' ||
      this.filter.priority !== undefined ||
      this.filter.sortBy !== 'createdAt' ||
      this.filter.sortOrder !== 'desc';

    clearButton.style.display = hasActiveFilters ? 'block' : 'none';
  }

  getFilter(): FilterState {
    return { ...this.filter };
  }

  setFilter(filter: FilterState): void {
    this.filter = { ...filter };
    this.updateUI();
  }

  destroy(): void {
    document.removeEventListener(
      'keydown',
      this.handleKeyboardShortcuts.bind(this)
    );

    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
  }
}
