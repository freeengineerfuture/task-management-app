export interface ModalOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'confirm' | 'alert';
  onConfirm?: () => void;
  onCancel?: () => void;
}

export class Modal {
  private element: HTMLElement | null = null;
  private backdrop: HTMLElement | null = null;
  private options: ModalOptions;

  constructor(options: ModalOptions) {
    this.options = {
      confirmText: '確認',
      cancelText: 'キャンセル',
      type: 'confirm',
      ...options,
    };
  }

  show(): void {
    this.create();
    this.attachEventListeners();
    document.body.appendChild(this.backdrop!);

    // Force reflow for animation
    void this.backdrop!.offsetHeight;
    this.backdrop!.classList.add('modal-show');

    // Focus management
    this.focusFirstElement();

    // Prevent body scroll
    document.body.style.overflow = 'hidden';
  }

  hide(): void {
    if (!this.backdrop) return;

    this.backdrop.classList.remove('modal-show');

    setTimeout(() => {
      if (this.backdrop && this.backdrop.parentNode) {
        document.body.removeChild(this.backdrop);
      }
      this.cleanup();
    }, 150); // Match CSS transition duration

    // Restore body scroll
    document.body.style.overflow = '';
  }

  private create(): void {
    // Create backdrop
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';

    // Create modal
    this.element = document.createElement('div');
    this.element.className = 'modal';
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-modal', 'true');
    this.element.setAttribute('aria-labelledby', 'modal-title');

    // Create modal content
    const modalContent = document.createElement('div');
    modalContent.className = 'modal-content';

    // Header
    const header = document.createElement('div');
    header.className = 'modal-header';

    const title = document.createElement('h2');
    title.id = 'modal-title';
    title.className = 'modal-title';
    title.textContent = this.options.title;

    const closeBtn = document.createElement('button');
    closeBtn.className = 'modal-close';
    closeBtn.innerHTML = '&times;';
    closeBtn.setAttribute('aria-label', 'モーダルを閉じる');
    closeBtn.addEventListener('click', () => this.handleCancel());

    header.appendChild(title);
    header.appendChild(closeBtn);

    // Body
    const body = document.createElement('div');
    body.className = 'modal-body';
    body.textContent = this.options.message;

    // Footer
    const footer = document.createElement('div');
    footer.className = 'modal-footer';

    if (this.options.type === 'confirm') {
      const cancelBtn = document.createElement('button');
      cancelBtn.className = 'btn btn-secondary modal-cancel';
      cancelBtn.textContent = this.options.cancelText!;
      cancelBtn.addEventListener('click', () => this.handleCancel());
      footer.appendChild(cancelBtn);
    }

    const confirmBtn = document.createElement('button');
    confirmBtn.className = `btn ${this.options.type === 'confirm' ? 'btn-danger' : 'btn-primary'} modal-confirm`;
    confirmBtn.textContent = this.options.confirmText!;
    confirmBtn.addEventListener('click', () => this.handleConfirm());
    footer.appendChild(confirmBtn);

    // Assemble modal
    modalContent.appendChild(header);
    modalContent.appendChild(body);
    modalContent.appendChild(footer);
    this.element.appendChild(modalContent);
    this.backdrop.appendChild(this.element);
  }

  private attachEventListeners(): void {
    if (!this.backdrop || !this.element) return;

    // Close on backdrop click
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) {
        this.handleCancel();
      }
    });

    // Close on escape key
    document.addEventListener('keydown', this.handleKeydown.bind(this));

    // Trap focus within modal
    this.element.addEventListener('keydown', this.handleTabKey.bind(this));
  }

  private handleKeydown(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      this.handleCancel();
    }
  }

  private handleTabKey(e: KeyboardEvent): void {
    if (e.key !== 'Tab') return;

    const focusableElements = this.getFocusableElements();
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (e.shiftKey) {
      if (document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      }
    } else {
      if (document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    }
  }

  private getFocusableElements(): HTMLElement[] {
    if (!this.element) return [];

    const focusableSelectors = [
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])',
    ];

    return Array.from(
      this.element.querySelectorAll(focusableSelectors.join(','))
    ) as HTMLElement[];
  }

  private focusFirstElement(): void {
    const focusableElements = this.getFocusableElements();
    if (focusableElements.length > 0) {
      focusableElements[0].focus();
    }
  }

  private handleConfirm(): void {
    if (this.options.onConfirm) {
      this.options.onConfirm();
    }
    this.hide();
  }

  private handleCancel(): void {
    if (this.options.onCancel) {
      this.options.onCancel();
    }
    this.hide();
  }

  private cleanup(): void {
    document.removeEventListener('keydown', this.handleKeydown.bind(this));
    this.element = null;
    this.backdrop = null;
  }
}

// Utility functions for common modal types
export function showConfirmModal(
  title: string,
  message: string,
  onConfirm: () => void,
  onCancel?: () => void
): Modal {
  const modal = new Modal({
    title,
    message,
    type: 'confirm',
    confirmText: '削除',
    cancelText: 'キャンセル',
    onConfirm,
    onCancel,
  });
  modal.show();
  return modal;
}

export function showAlertModal(
  title: string,
  message: string,
  onConfirm?: () => void
): Modal {
  const modal = new Modal({
    title,
    message,
    type: 'alert',
    confirmText: 'OK',
    onConfirm,
  });
  modal.show();
  return modal;
}
