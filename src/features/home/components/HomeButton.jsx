import { Link } from 'react-router-dom'

export default function HomeButton({
  to,
  href,
  variant = 'primary',
  size = 'sm',
  children,
}) {
  const className = `btn btn-${variant} btn-${size}`

  if (to) {
    return (
      <Link className={className} to={to}>
        {children}
      </Link>
    )
  }

  return (
    <a className={className} href={href}>
      {children}
    </a>
  )
}
