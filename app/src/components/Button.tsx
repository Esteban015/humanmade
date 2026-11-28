import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from 'react'
import { Link } from '../router/Router'

type Variant = 'primary' | 'secondary' | 'ghost'
type Size = 'md' | 'sm' | 'block'

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> & {
  variant?: Variant
  size?: Size
  /**
   * Placeholder "no disponible": sigue siendo enfocable (aria-disabled) para que teclado y lectores de pantalla
   * lleguen a su explicacion, pero no ejecuta ninguna accion.
   */
  unavailable?: boolean
  children: ReactNode
}

const cls = (variant: Variant, size: Size) => `btn btn--${variant}${size === 'md' ? '' : ` btn--${size}`}`

export function Button({ variant = 'primary', size = 'md', unavailable = false, onClick, children, type = 'button', ...rest }: ButtonProps) {
  const handle = (e: MouseEvent<HTMLButtonElement>) => {
    if (unavailable) {
      e.preventDefault()
      return
    }
    onClick?.(e)
  }
  return (
    <button
      type={type}
      className={cls(variant, size)}
      aria-disabled={unavailable || rest.disabled ? true : undefined}
      onClick={handle}
      {...rest}
    >
      {children}
    </button>
  )
}

export function ButtonLink({
  to,
  variant = 'primary',
  size = 'md',
  children,
  testId,
  ariaLabel,
}: {
  to: string
  variant?: Variant
  size?: Size
  children: ReactNode
  testId?: string
  ariaLabel?: string
}) {
  return (
    <Link to={to} className={cls(variant, size)} data-testid={testId} aria-label={ariaLabel}>
      {children}
    </Link>
  )
}
