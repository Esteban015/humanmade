import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from 'react'
import { Link } from '../router/Router'

type Variant = 'primary' | 'secondary' | 'ghost'

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> & {
  variant?: Variant
  /**
   * Placeholder "no disponible": sigue siendo enfocable (aria-disabled) para que teclado y lectores de pantalla
   * lleguen a su explicacion, pero no ejecuta ninguna accion.
   */
  unavailable?: boolean
  children: ReactNode
}

export function Button({ variant = 'primary', unavailable = false, onClick, children, type = 'button', ...rest }: ButtonProps) {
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
      className={`btn btn--${variant}`}
      aria-disabled={unavailable || rest.disabled ? true : undefined}
      onClick={handle}
      {...rest}
    >
      {children}
    </button>
  )
}

export function ButtonLink({ to, variant = 'primary', children }: { to: string; variant?: Variant; children: ReactNode }) {
  return (
    <Link to={to} className={`btn btn--${variant}`}>
      {children}
    </Link>
  )
}
