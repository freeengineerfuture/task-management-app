import type { TaskFormData, ValidationResult, Priority } from '@/types';

const MAX_TITLE_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 1000;

export function validateTask(data: TaskFormData): ValidationResult {
  const errors: string[] = [];

  if (!data.title?.trim()) {
    errors.push('タスクタイトルは必須です');
  } else if (data.title.length > MAX_TITLE_LENGTH) {
    errors.push(
      `タスクタイトルは${MAX_TITLE_LENGTH}文字以内で入力してください`
    );
  }

  if (data.description && data.description.length > MAX_DESCRIPTION_LENGTH) {
    errors.push(`説明は${MAX_DESCRIPTION_LENGTH}文字以内で入力してください`);
  }

  if (!isValidPriority(data.priority)) {
    errors.push('有効な優先度を選択してください');
  }

  if (data.dueDate && !isValidDate(data.dueDate)) {
    errors.push('有効な期限を入力してください');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

export function validateTitle(title: string): ValidationResult {
  const errors: string[] = [];

  if (!title?.trim()) {
    errors.push('タスクタイトルは必須です');
  } else if (title.length > MAX_TITLE_LENGTH) {
    errors.push(
      `タスクタイトルは${MAX_TITLE_LENGTH}文字以内で入力してください`
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

export function validateDescription(description: string): ValidationResult {
  const errors: string[] = [];

  if (description && description.length > MAX_DESCRIPTION_LENGTH) {
    errors.push(`説明は${MAX_DESCRIPTION_LENGTH}文字以内で入力してください`);
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

export function isValidPriority(priority: string): priority is Priority {
  return ['high', 'medium', 'low'].includes(priority);
}

export function isValidDate(dateString: string): boolean {
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date.getTime());
}

export function sanitizeHTML(input: string): string {
  const element = document.createElement('div');
  element.textContent = input;
  return element.innerHTML;
}

export function escapeHTML(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}
