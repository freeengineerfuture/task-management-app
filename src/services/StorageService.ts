import type { Task, AppError, ErrorType } from '@/types';

export class StorageService {
  private readonly STORAGE_KEY = 'todolist_tasks';

  save(tasks: Task[]): void {
    try {
      const serializedTasks = JSON.stringify(tasks, this.dateReplacer);
      localStorage.setItem(this.STORAGE_KEY, serializedTasks);
    } catch (error) {
      this.handleStorageError('Failed to save tasks', error);
    }
  }

  load(): Task[] {
    try {
      const serializedTasks = localStorage.getItem(this.STORAGE_KEY);
      if (!serializedTasks) {
        return [];
      }

      const tasks = JSON.parse(serializedTasks, this.dateReviver);
      return this.validateTasks(tasks);
    } catch (error) {
      this.handleStorageError('Failed to load tasks', error);
      return [];
    }
  }

  clear(): void {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch (error) {
      this.handleStorageError('Failed to clear tasks', error);
    }
  }

  isAvailable(): boolean {
    try {
      const testKey = '__storage_test__';
      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }

  getStorageInfo(): { used: number; available: number } {
    if (!this.isAvailable()) {
      return { used: 0, available: 0 };
    }

    try {
      const currentData = localStorage.getItem(this.STORAGE_KEY) || '';
      const used = new Blob([currentData]).size;

      let available = 0;
      try {
        const testData = 'x'.repeat(1024 * 1024);
        for (let i = 0; i < 10; i++) {
          localStorage.setItem('__size_test__', testData.repeat(i));
          available = i * 1024 * 1024;
        }
        localStorage.removeItem('__size_test__');
      } catch {
        // ignore
      }

      return { used, available };
    } catch {
      return { used: 0, available: 0 };
    }
  }

  private dateReplacer(_key: string, value: unknown): unknown {
    if (value instanceof Date) {
      return { __type: 'Date', value: value.toISOString() };
    }
    return value;
  }

  private dateReviver(_key: string, value: unknown): unknown {
    if (
      typeof value === 'object' &&
      value !== null &&
      '__type' in value &&
      value.__type === 'Date' &&
      'value' in value &&
      typeof value.value === 'string'
    ) {
      return new Date(value.value);
    }
    return value;
  }

  private validateTasks(data: unknown): Task[] {
    if (!Array.isArray(data)) {
      throw new Error('Invalid tasks data format');
    }

    return data.filter((item): item is Task => {
      return (
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.priority === 'string' &&
        typeof item.status === 'string' &&
        item.createdAt instanceof Date &&
        item.updatedAt instanceof Date &&
        (item.dueDate === undefined || item.dueDate instanceof Date)
      );
    });
  }

  private handleStorageError(message: string, error: unknown): void {
    const appError: AppError = {
      type: 'storage_error' as ErrorType,
      message,
      details: error,
    };

    console.error('StorageService Error:', appError);
    throw appError;
  }
}
