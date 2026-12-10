import type { ButtonHTMLAttributes } from 'react';
import { cx } from '../../lib/cx';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-ai text-white hover:bg-ai/90',
  secondary: 'border border-line bg-paper-raised text-ink hover:bg-paper-sunken',
  ghost: 'text-ink-muted hover:bg-paper-sunken hover:text-ink',
};

export function Button({ variant = 'secondary', className, type, ...props }: ButtonProps) {
  return (
    <button
      type={type ?? 'button'}
      className={cx(
        'inline-flex min-h-9 items-center justify-center gap-2 rounded-md px-3 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}
