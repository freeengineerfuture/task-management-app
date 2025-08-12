import type { Task, Priority, TaskStatus, FilterState } from '@/types';
import { StorageService } from './StorageService';
import { generateUUID } from '@/utils/uuid';

export class TaskService {
  private storageService: StorageService;
  private tasks: Task[] = [];

  constructor() {
    this.storageService = new StorageService();
    this.loadTasks();
  }

  createTask(taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>): Task {
    const now = new Date();
    const newTask: Task = {
      id: generateUUID(),
      ...taskData,
      createdAt: now,
      updatedAt: now,
    };

    this.tasks.push(newTask);
    this.saveTasks();
    return newTask;
  }

  getTasks(filter?: FilterState): Task[] {
    let filteredTasks = [...this.tasks];

    if (filter) {
      filteredTasks = this.filterTasks(filteredTasks, filter);
      filteredTasks = this.sortTasks(
        filteredTasks,
        filter.sortBy,
        filter.sortOrder
      );
    }

    return filteredTasks;
  }

  getTaskById(id: string): Task | null {
    return this.tasks.find((task) => task.id === id) || null;
  }

  updateTask(id: string, updates: Partial<Task>): Task {
    const taskIndex = this.tasks.findIndex((task) => task.id === id);
    if (taskIndex === -1) {
      throw new Error(`Task with id ${id} not found`);
    }

    const updatedTask: Task = {
      ...this.tasks[taskIndex],
      ...updates,
      id,
      updatedAt: new Date(),
    };

    this.tasks[taskIndex] = updatedTask;
    this.saveTasks();
    return updatedTask;
  }

  deleteTask(id: string): boolean {
    const initialLength = this.tasks.length;
    this.tasks = this.tasks.filter((task) => task.id !== id);

    if (this.tasks.length < initialLength) {
      this.saveTasks();
      return true;
    }
    return false;
  }

  toggleTaskStatus(id: string): Task {
    const task = this.getTaskById(id);
    if (!task) {
      throw new Error(`Task with id ${id} not found`);
    }

    const newStatus: TaskStatus =
      task.status === 'completed' ? 'pending' : 'completed';
    return this.updateTask(id, { status: newStatus });
  }

  filterTasks(tasks: Task[], filter: FilterState): Task[] {
    return tasks.filter((task) => {
      if (filter.status !== 'all' && task.status !== filter.status) {
        return false;
      }

      if (filter.priority && task.priority !== filter.priority) {
        return false;
      }

      return true;
    });
  }

  sortTasks(tasks: Task[], sortBy: string, order: string): Task[] {
    return tasks.sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case 'dueDate':
          comparison = this.compareDueDates(a, b);
          break;
        case 'priority':
          comparison = this.comparePriorities(a.priority, b.priority);
          break;
        case 'createdAt':
          comparison = a.createdAt.getTime() - b.createdAt.getTime();
          break;
        default:
          comparison = 0;
      }

      return order === 'desc' ? -comparison : comparison;
    });
  }

  getTaskStats(): {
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

  searchTasks(query: string): Task[] {
    const searchTerm = query.toLowerCase().trim();
    if (!searchTerm) return this.tasks;

    return this.tasks.filter(
      (task) =>
        task.title.toLowerCase().includes(searchTerm) ||
        (task.description &&
          task.description.toLowerCase().includes(searchTerm))
    );
  }

  bulkUpdateTasks(
    taskIds: string[],
    updates: Partial<Omit<Task, 'id' | 'createdAt'>>
  ): Task[] {
    const updatedTasks: Task[] = [];

    taskIds.forEach((id) => {
      try {
        const updatedTask = this.updateTask(id, updates);
        updatedTasks.push(updatedTask);
      } catch (error) {
        console.warn(`Failed to update task ${id}:`, error);
      }
    });

    return updatedTasks;
  }

  private loadTasks(): void {
    try {
      this.tasks = this.storageService.load();
    } catch (error) {
      console.error('Failed to load tasks:', error);
      this.tasks = [];
    }
  }

  private saveTasks(): void {
    try {
      this.storageService.save(this.tasks);
    } catch (error) {
      console.error('Failed to save tasks:', error);
    }
  }

  private compareDueDates(a: Task, b: Task): number {
    if (!a.dueDate && !b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate.getTime() - b.dueDate.getTime();
  }

  private comparePriorities(a: Priority, b: Priority): number {
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    return priorityOrder[b] - priorityOrder[a];
  }
}
