import { cva, type VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-gutter-sm rounded-sm font-label text-label-lg transition-colors duration-100 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-60',
  {
    variants: {
      variant: {
        default:
          'border border-primary bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container',
        outline:
          'border border-outline-variant bg-surface-container-lowest text-primary hover:border-primary hover:bg-surface-container-low',
        ghost: 'text-on-surface hover:bg-surface-container-low',
      },
      size: {
        default: 'px-gutter-lg py-gutter-sm',
        sm: 'px-gutter-md py-gutter-xs text-mono-sm',
        lg: 'px-gutter-lg py-gutter-sm',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>

export function Button({ className, variant, size, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
