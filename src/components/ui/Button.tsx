import type { ButtonHTMLAttributes } from 'react'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger'
  size?: 'small' | 'medium' | 'large'
}

function Button({
  variant = 'primary',
  size = 'medium',
  children,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`dl-${variant} ${className}`}
      data-size={size}
      {...props}
    >
      {children}
    </button>
  )
}

export default Button