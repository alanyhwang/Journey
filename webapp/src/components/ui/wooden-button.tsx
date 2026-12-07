import Link from 'next/link';
import type { ButtonHTMLAttributes, ComponentProps } from 'react';

/**
 * Wooden button (ASSETS.md §1 "Components"): oak gradient + grain, walnut rim and drop,
 * presses down 4px. Used for adding entries and other primary, "physical" actions.
 */
type Shape = 'round' | 'pill';
type Size = 'sm' | 'md' | 'lg';

export function woodenClasses({
  shape = 'pill',
  size = 'md',
}: { shape?: Shape; size?: Size } = {}) {
  const dims =
    shape === 'round'
      ? { sm: 'size-11', md: 'size-14', lg: 'size-[84px]' }[size]
      : { sm: 'h-10 px-4 text-xl', md: 'h-12 px-5 text-2xl', lg: 'h-14 px-6 text-[28px]' }[size];
  return [
    'bg-wood inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5',
    'border-[3px] border-walnut-dark font-display leading-none font-bold text-cream',
    'shadow-[0_6px_0_#5a361d,0_12px_18px_rgb(74_53_39/0.28)] [text-shadow:0_1px_0_#5a361d]',
    'transition-[transform,box-shadow] duration-75',
    'active:translate-y-1 active:shadow-[0_2px_0_#5a361d]',
    'disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0',
    shape === 'round' ? 'rounded-full p-0' : 'rounded-[28px] pb-0.5',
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
