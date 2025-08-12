export function formatDate(date: Date): string {
  return date.toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

export function formatDateTime(date: Date): string {
  return date.toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateForInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isOverdue(dueDate: Date): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  dueDate.setHours(0, 0, 0, 0);
  return dueDate < today;
}

export function isDueToday(dueDate: Date): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  dueDate.setHours(0, 0, 0, 0);
  return dueDate.getTime() === today.getTime();
}

export function isDueSoon(dueDate: Date, daysAhead: number = 3): boolean {
  const today = new Date();
  const threshold = new Date(today);
  threshold.setDate(today.getDate() + daysAhead);

  today.setHours(0, 0, 0, 0);
  threshold.setHours(23, 59, 59, 999);
  dueDate.setHours(0, 0, 0, 0);

  return dueDate >= today && dueDate <= threshold;
}

export function getDaysUntilDue(dueDate: Date): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  dueDate.setHours(0, 0, 0, 0);

  const diffTime = dueDate.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

export function compareDates(a: Date, b: Date): number {
  return a.getTime() - b.getTime();
}

export function parseInputDate(dateString: string): Date | null {
  if (!dateString) return null;

  const date = new Date(dateString);
  if (isNaN(date.getTime())) return null;

  return date;
}

export function getRelativeDateString(date: Date): string {
  const daysUntil = getDaysUntilDue(date);

  if (daysUntil < 0) {
    const daysPast = Math.abs(daysUntil);
    return daysPast === 1 ? '昨日期限' : `${daysPast}日前期限`;
  } else if (daysUntil === 0) {
    return '今日期限';
  } else if (daysUntil === 1) {
    return '明日期限';
  } else if (daysUntil <= 7) {
    return `${daysUntil}日後期限`;
  } else {
    return formatDate(date);
  }
}
