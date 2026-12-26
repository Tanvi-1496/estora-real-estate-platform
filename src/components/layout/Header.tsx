import { Heart, Menu, Plus, User, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Brand } from '../common/Brand'
import { useAuth } from '../../context/AuthContext'
import { useFavorites } from '../../context/FavoritesContext'
import { ENABLE_AI_HUB, ui } from '../../utils/constants'
import { resolveImageUrl } from '../../utils/formatters'

export function Header() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { favoriteIds } = useFavorites()
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
    setAccountOpen(false)
  }, [pathname])

  const navItems = [
    { label: 'Home', to: '/' },
    { label: 'Explore Properties', to: '/properties' },
    ...(ENABLE_AI_HUB ? [{ label: 'AI Property Hub', to: '/ai' }] : []),
    { label: 'List Property', to: '/properties/new' },
  ]

  const isActive = (to: string) => {
    if (to === '/') return pathname === '/'
    if (to === '/properties') return pathname === '/properties' || pathname === '/explore'
    return pathname.startsWith(to)
  }

  async function handleLogout() {
    setAccountOpen(false)
    await logout()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-[#fdfcf9]">
      <div className={`${ui.wrap} flex min-h-[73px] items-center justify-between gap-3 xl:gap-8`}>
        <Brand />
        <nav className="hidden items-center gap-5 lg:flex xl:gap-8" aria-label="Main navigation">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              aria-current={isActive(item.to) ? 'page' : undefined}
              className={`relative flex min-h-[73px] items-center whitespace-nowrap font-medium hover:text-forest ${
                isActive(item.to)
                  ? 'text-forest after:absolute after:inset-x-0 after:bottom-[15px] after:h-px after:bg-gold'
                  : 'text-muted'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-3">
          <Link
            to="/saved"
            className={`${ui.iconButton} relative text-forest`}
            aria-label={`Saved properties (${favoriteIds.length})`}
          >
            <Heart className="size-[22px]" strokeWidth={1.6} />
            {favoriteIds.length > 0 && (
              <span className="absolute top-0 right-0 rounded-full bg-forest px-1.5 text-xs text-white">
                {favoriteIds.length}
              </span>
            )}
          </Link>

          {user ? (
            <div className="relative">
              <button
                type="button"
                className={`${ui.iconButton} overflow-hidden bg-forest !text-white hover:!bg-deep`}
                aria-label="Account menu"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((v) => !v)}
              >
                {user.profileImage ? (
                  <img
                    src={resolveImageUrl(user.profileImage)}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  user.fullName.slice(0, 1).toUpperCase()
                )}
              </button>
              {accountOpen && (
                <div className={`${ui.panel} absolute top-full right-0 mt-2 w-52 p-2 shadow-xl`}>
                  <div className="border-b border-line px-2 py-2 text-xs text-muted">
                    <p className="truncate font-semibold text-forest">{user.fullName}</p>
                    <p className="truncate">{user.email}</p>
                  </div>
                  <Link className="flex min-h-11 items-center rounded px-2 hover:bg-ivory" to="/dashboard">
                    My dashboard
                  </Link>
                  <Link className="flex min-h-11 items-center rounded px-2 hover:bg-ivory" to="/dashboard/listings">
                    My listings
                  </Link>
                  <Link className="flex min-h-11 items-center rounded px-2 hover:bg-ivory" to="/dashboard/appointments">
                    My appointments
                  </Link>
                  <Link className="flex min-h-11 items-center rounded px-2 hover:bg-ivory" to="/dashboard/profile">
                    Profile settings
                  </Link>
                  <button
                    type="button"
                    className="min-h-11 w-full rounded px-2 text-left text-red-800 hover:bg-ivory"
                    onClick={() => void handleLogout()}
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="hidden min-h-11 items-center gap-1.5 whitespace-nowrap font-semibold text-forest sm:flex"
            >
              <User className="size-[17px]" strokeWidth={1.7} />
              Sign In
            </Link>
          )}

          <Link to="/properties/new" className={`${ui.primary} hidden whitespace-nowrap sm:inline-flex`}>
            <Plus className="size-[17px]" strokeWidth={1.8} />
            List Your Property
          </Link>

          <button
            type="button"
            className={`${ui.iconButton} text-forest lg:hidden`}
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X className="size-[23px]" /> : <Menu className="size-[23px]" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className={`${ui.wrap} grid gap-1 border-t border-line py-2 lg:hidden`} aria-label="Mobile navigation">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMenuOpen(false)}
              className={`flex min-h-11 items-center rounded px-2 ${
                isActive(item.to) ? 'bg-forest text-white' : 'text-forest hover:bg-ivory'
              }`}
            >
              {item.label}
            </Link>
          ))}
          {!user ? (
            <Link
              to="/login"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-11 items-center rounded px-2 text-forest hover:bg-ivory"
            >
              Sign In
            </Link>
          ) : (
            <>
              <Link
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded px-2 text-forest hover:bg-ivory"
              >
                My Dashboard
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex min-h-11 items-center rounded px-2 text-left text-red-800 hover:bg-ivory"
              >
                Sign out
              </button>
            </>
          )}
        </nav>
      )}
    </header>
  )
}

export default Header
