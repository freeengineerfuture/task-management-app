export type Priority = 'high' | 'medium' | 'low';

export type TaskStatus = 'completed' | 'pending';

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: Priority;
  status: TaskStatus;
  dueDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface FilterState {
  status: 'all' | 'completed' | 'pending';
  priority?: Priority;
  sortBy: 'dueDate' | 'priority' | 'createdAt';
  sortOrder: 'asc' | 'desc';
}

export enum ErrorType {
  VALIDATION_ERROR = 'validation_error',
  STORAGE_ERROR = 'storage_error',
  NETWORK_ERROR = 'network_error',
  UNKNOWN_ERROR = 'unknown_error',
}

export interface AppError {
  type: ErrorType;
  message: string;
  details?: unknown;
}

export interface TaskFormData {
  title: string;
  description?: string;
  priority: Priority;
  dueDate?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface ComponentEventHandlers {
  onTaskCreate?: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onTaskUpdate?: (id: string, updates: Partial<Task>) => void;
  onTaskDelete?: (id: string) => void;
  onTaskToggle?: (id: string) => void;
  onFilterChange?: (filter: FilterState) => void;
}
