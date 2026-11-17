import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'quiet' }

export function Button({ variant = 'secondary', className = '', ...props }: Props) {
  return <button type="button" className={`${variant} ${className}`.trim()} {...props} />
}
