import { NavLink } from 'react-router-dom'
import { roleNavigation } from './roleNavigation'

export default function SidebarNavigation({ role }) {
  const items = roleNavigation[role] ?? []

  if (items.length === 0) {
    return null
  }

  return (
    <nav aria-label="Navigation de l’espace connecté">
      <ul className="authenticated-layout__nav">
        {items.map((item) => (
          <li key={item.label}>
            {item.to ? (
              <NavLink
                className={({ isActive }) =>
                  `sketch-nav-link${isActive ? ' sketch-nav-link--active' : ''}`
                }
                end
                to={item.to}
              >
                <span aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ) : (
              <a className="sketch-nav-link" href={item.href}>
                <span aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </a>
            )}
          </li>
        ))}
      </ul>
    </nav>
  )
}
