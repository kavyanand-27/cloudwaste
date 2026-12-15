import { useLayoutEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import Button from './Button';

export function DialogSurface({ open, onClose, children, busy = false, ...props }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (!open) return;
    const dialog = ref.current;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener?.isConnected) opener.focus();
    };
  }, [open]);

  if (!open) return null;

  function containTab(event) {
    if (event.key !== 'Tab') return;
    const items = [...ref.current.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')]
      .filter(el => el.tabIndex >= 0 && !el.disabled && el.getClientRects().length);
    const first = items[0], last = items.at(-1);
    if (!first || !items.includes(document.activeElement) ||
        document.activeElement === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }

  return (
    <dialog
      ref={ref}
      {...props}
      aria-modal="true"
      aria-busy={busy}
      onKeyDown={containTab}
      onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
    >
      {children}
    </dialog>
  );
}

export function Modal({ open, onClose, title, children, busy = false, maxWidth = 'max-w-lg' }) {
  const heading = useId();
  return (
    <DialogSurface open={open} onClose={onClose} busy={busy} aria-labelledby={heading}
      className={`m-auto w-[calc(100%-2rem)] ${maxWidth} max-h-[92dvh] overflow-y-auto bg-transparent backdrop:bg-black/70`}
    >
      <div
        className={`w-full ${maxWidth} bg-[#151F2E] border border-[#263345] rounded-lg shadow-2xl overflow-hidden`}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#263345]">
          <h3 id={heading} className="text-sm font-semibold text-[#E8EDF5]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            disabled={busy} aria-label="Close dialog"
            className="text-[#94A3B8] hover:text-[#E8EDF5] p-1 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </DialogSurface>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message,
  confirmLabel = 'Confirm',
  loading = false,
}) {
  return (
    <Modal busy={loading} open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-[#94A3B8] mb-5">{message}</p>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button variant="danger" size="sm" onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
