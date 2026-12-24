import { useEffect, type ReactNode } from 'react';
import Icon, { type IconName } from './Icon';

/**
 * النافذة (modal) زي ورقة V4.0: طبقة كحلية شفافة، والكرت أبيض بحد ذهبي علوي.
 * بتتقفل بالضغط على الخلفية أو بـ Esc.
 */
export default function Modal({
  open,
  title,
  icon,
  onClose,
  children,
  footer,
  large,
}: {
  open: boolean;
  title: string;
  icon?: IconName;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  large?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-overlay show" role="presentation" onClick={onClose}>
      <div
        className={`modal${large ? ' lg' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <h3>
          {icon && (
            <span aria-hidden="true" className="icon">
              <Icon name={icon} size={20} />
            </span>
          )}
          {title}
        </h3>
        {children}
        {footer && <div className="modal-actions">{footer}</div>}
      </div>
    </div>
  );
}
