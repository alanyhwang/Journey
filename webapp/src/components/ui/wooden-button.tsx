import Link from 'next/link';
import type { ButtonHTMLAttributes, ComponentProps } from 'react';

/**
 * Chunky pixel-wood button (ASSETS.md §1): planked oak, notched ink frame, bevel and a
 * blocky drop that disappears as it presses down. For adding entries and other primary,
 * "physical" actions.
 */
type Shape = 'round' | 'pill';
type Size = 'sm' | 'md' | 'lg';

export function woodenClasses({
  shape = 'pill',
  size = 'md',
}: { shape?: Shape; size?: Size } = {}) {
  const dims =
    shape === 'round'
      ? { sm: 'size-9', md: 'size-11', lg: 'size-14' }[size]
      : { sm: 'h-9 px-3 text-base', md: 'h-11 px-4 text-lg', lg: 'h-12 px-5 text-xl' }[size];
  return [
    'px-frame px-wood m-1 inline-flex shrink-0 items-center justify-center gap-2',
    'font-display leading-none font-bold',
    dims,
  ].join(' ');
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { shape?: Shape; size?: Size };

export function WoodenButton({
  shape,
  size,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      data-sound="wood"
      className={`${woodenClasses({ shape, size })} ${className}`}
      {...props}
    />
  );
}

type LinkProps = ComponentProps<typeof Link> & { shape?: Shape; size?: Size };

export function WoodenLink({ shape, size, className = '', ...props }: LinkProps) {
  return (
    <Link
      data-sound="wood"
      className={`${woodenClasses({ shape, size })} ${className}`}
      {...props}
    />
  );
}
