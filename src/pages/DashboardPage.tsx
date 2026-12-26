import { Building2, Calendar, Heart, LayoutGrid, Plus, User as UserIcon } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import type { Appointment, DashboardSummary, Property } from '../types'
import { useAuth } from '../context/AuthContext'
import { userService } from '../services/userService'
import { propertyService } from '../services/propertyService'
import { appointmentService } from '../services/appointmentService'
import { Heading } from '../components/common/Heading'
import { Photo } from '../components/common/Photo'
import { Empty } from '../components/common/Empty'
import { Modal } from '../components/common/Modal'
import { PropertyCard } from '../components/property/PropertyCard'
import { usePageMeta } from '../hooks/usePageMeta'
import { ui } from '../utils/constants'
import { extractApiError, formatDisplayDate, formatLocation, formatQuote, getDateKey, resolveImageUrl } from '../utils/formatters'

const TABS = [
  { label: 'Overview', key: 'overview', Icon: LayoutGrid },
  { label: 'My Listings', key: 'listings', Icon: Building2 },
  { label: 'My Appointments', key: 'appointments', Icon: Calendar },
  { label: 'Saved Properties', key: 'saved', Icon: Heart },
  { label: 'Profile Settings', key: 'profile', Icon: UserIcon },
] as const

export function DashboardPage() {
  const { tab = 'overview' } = useParams()
  const navigate = useNavigate()
  const { user, logout, setUser } = useAuth()
  usePageMeta('My Dashboard')

  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [confirmAction, setConfirmAction] = useState<{ title: string; text: string; action: () => Promise<void> } | null>(null)

  // Profile form state
  const [fullName, setFullName] = useState(user?.fullName || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState(user?.profileImage || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    try {
      const data = await userService.getDashboard()
      setSummary(data)
    } catch (err) {
      toast.error(extractApiError(err, 'Could not load dashboard data.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadDashboard()
  }, [loadDashboard])

  useEffect(() => {
    if (user) {
      setFullName(user.fullName)
      setPhone(user.phone || '')
      setAvatarPreview(user.profileImage || '')
    }
  }, [user])

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  async function handleDeleteListing(propertyId: string) {
    try {
      await propertyService.remove(propertyId)
      toast.success('Listing deleted.')
      await loadDashboard()
    } catch (err) {
      toast.error(extractApiError(err, 'Could not delete listing.'))
    }
  }

  async function handleCancelAppointment(appointmentId: string) {
    try {
      await appointmentService.cancel(appointmentId)
      toast.success('Appointment cancelled.')
      await loadDashboard()
    } catch (err) {
      toast.error(extractApiError(err, 'Could not cancel appointment.'))
    }
  }

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault()
    setSavingProfile(true)
    try {
      const fd = new FormData()
      fd.append('fullName', fullName)
      fd.append('phone', phone)
      if (avatarFile) fd.append('profileImage', avatarFile)
      const res = await userService.updateProfile(fd)
      setUser(res.user)
      setAvatarFile(null)
      toast.success('Profile updated successfully.')
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update profile.'))
    } finally {
      setSavingProfile(false)
    }
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault()
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.')
      return
    }
    setSavingPassword(true)
    try {
      await userService.changePassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      toast.success('Password changed successfully.')
    } catch (err) {
      toast.error(extractApiError(err, 'Could not change password.'))
    } finally {
      setSavingPassword(false)
    }
  }

  const today = getDateKey(new Date())
  const currentTabTitle =
    tab === 'overview'
      ? `Welcome, ${user?.fullName.split(' ')[0] || 'there'}.`
      : TABS.find((t) => t.key === tab)?.label || 'Overview'

  return (
    <div className={`${ui.wrap} grid items-start gap-6 py-9 md:grid-cols-[225px_minmax(0,1fr)] sm:py-12`}>
      <aside className={`${ui.panel} p-3`}>
        <div className="mb-2 flex items-center gap-2 border-b border-line pb-3">
          <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-forest font-semibold text-white">
            {user?.profileImage ? (
              <img src={resolveImageUrl(user.profileImage)} alt="" className="size-full object-cover" />
            ) : (
              user?.fullName.charAt(0).toUpperCase()
            )}
          </span>
          <span className="min-w-0 break-words font-semibold text-forest">{user?.fullName}</span>
        </div>

        <nav className="grid grid-cols-2 gap-1 md:grid-cols-1" aria-label="Dashboard">
          {TABS.map(({ label, key, Icon }) => (
            <Link
              key={key}
              to={key === 'overview' ? '/dashboard' : `/dashboard/${key}`}
              aria-current={tab === key ? 'page' : undefined}
              className={`flex min-h-11 items-center gap-2 rounded px-2 text-sm ${
                tab === key ? 'bg-forest text-white' : 'hover:bg-ivory'
              }`}
            >
              <Icon className="size-[17px]" />
              {label}
            </Link>
          ))}
          <button
            type="button"
            className="min-h-11 rounded px-2 text-left text-sm text-red-800 hover:bg-ivory"
            onClick={() => void handleLogout()}
          >
            Logout
          </button>
        </nav>
      </aside>

      <div className="min-w-0">
        <Heading
          tag="YOUR ESTORA"
          title={currentTabTitle}
          copy={tab === 'overview' ? 'Your listings, saved homes and viewings at a glance.' : undefined}
        />

        <div className="mt-5">
          {loading && !summary ? (
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {[0, 1, 2, 3].map((n) => (
                <div key={n} className="h-24 animate-pulse rounded-xl bg-line" />
              ))}
            </div>
          ) : (
            <>
              {tab === 'overview' && summary && (
                <>
                  <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                    {[
                      ['Total listings', summary.stats.totalListings],
                      ['Active listings', summary.stats.activeListings],
                      ['Upcoming appointments', summary.stats.upcomingAppointments],
                      ['Completed viewings', summary.stats.completedAppointments],
                    ].map(([label, value]) => (
                      <div key={String(label)} className={`${ui.panel} p-4`}>
                        <p className="font-editorial text-3xl text-forest">{value}</p>
                        <p className="mt-1 text-muted">{label}</p>
                      </div>
                    ))}
                  </div>

                  <section className={`${ui.panel} mt-5 p-5`}>
                    <h2 className="font-editorial text-2xl text-forest">Recent activity</h2>
                    <div className="mt-4 grid gap-2">
                      {summary.recentActivity.length ? (
                        summary.recentActivity.map((act) => (
                          <div key={act.id} className="border-b border-line pb-2 last:border-b-0">
                            <p className="font-medium text-forest">{act.title}</p>
                            <p className="text-xs text-muted">{act.subtitle}</p>
                          </div>
                        ))
                      ) : (
                        <p className="text-muted">
                          Your activity will appear here after you book a viewing or publish a listing.
                        </p>
                      )}
                    </div>
                    <Link to="/properties" className={`${ui.secondary} mt-4`}>
                      Explore homes
                    </Link>
                  </section>

                  <section className={`${ui.panel} mt-5 p-5`}>
                    <h2 className="font-editorial text-2xl text-forest">Your profile</h2>
                    <p className="mt-2 break-words text-muted">
                      {user?.email}
                      {user?.phone ? ` · ${user.phone}` : ''}
                    </p>
                    <Link to="/dashboard/profile" className="inline-flex min-h-11 items-center text-forest underline">
                      Edit profile
                    </Link>
                  </section>
                </>
              )}

              {tab === 'listings' && summary && (
                <>
                  <Link to="/properties/new" className={`${ui.primary} mb-4`}>
                    <Plus className="size-4" />
                    Add New Property
                  </Link>

                  {!summary.listings.length ? (
                    <Empty title="No properties listed yet" text="Create your first listing to see it here." />
                  ) : (
                    <div className="grid gap-3">
                      {summary.listings.map((p) => (
                        <div key={p._id} className={`${ui.panel} grid gap-4 p-3 sm:grid-cols-[160px_1fr]`}>
                          <Photo src={p.images[0]?.url} alt={p.title} className="aspect-video rounded" />
                          <div>
                            <span className="inline-block rounded-full bg-[#e4f1e8] px-2.5 py-0.5 text-xs font-semibold capitalize text-forest">
                              {p.status}
                            </span>
                            <h2 className="mt-1 font-editorial text-xl text-forest">{p.title}</h2>
                            <p className="text-muted">
                              {formatLocation(p)} · {formatQuote(p)}
                            </p>
                            <div className="flex flex-wrap gap-4 pt-1">
                              <Link className="inline-flex min-h-10 items-center text-forest underline" to={`/properties/${p._id}`}>
                                View details
                              </Link>
                              <Link className="inline-flex min-h-10 items-center text-forest underline" to={`/properties/${p._id}/edit`}>
                                Edit
                              </Link>
                              <button
                                type="button"
                                className="min-h-10 text-red-800 underline"
                                onClick={() =>
                                  setConfirmAction({
                                    title: 'Delete this listing?',
                                    text: `${p.title} will be permanently removed from ESTORA.`,
                                    action: () => handleDeleteListing(p._id),
                                  })
                                }
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {tab === 'appointments' && summary && (
                <>
                  {!summary.appointments.length ? (
                    <Empty
                      title="No appointments yet"
                      text="Book a viewing from any property page and it will appear here."
                      action={
                        <Link to="/properties" className={ui.secondary}>
                          Explore properties
                        </Link>
                      }
                    />
                  ) : (
                    <div className="grid gap-3">
                      {summary.appointments.map((apt) => {
                        const propObj = apt.property && typeof apt.property === 'object' ? (apt.property as Property) : null
                        return (
                          <div key={apt._id} className={`${ui.panel} p-4`}>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                apt.status === 'cancelled'
                                  ? 'bg-red-100 text-red-900'
                                  : apt.status === 'pending'
                                    ? 'bg-[#f2e4c7] text-deep'
                                    : 'bg-[#e4f1e8] text-forest'
                              }`}
                            >
                              {apt.status}
                            </span>
                            <h2 className="mt-2 font-editorial text-xl text-forest">
                              {propObj?.title || 'Archived property'}
                            </h2>
                            <p className="mt-1 flex items-center gap-2 text-muted">
                              <Calendar className="size-4" />
                              {formatDisplayDate(apt.appointmentDate)} · {apt.appointmentTime} IST
                            </p>
                            <p className="mt-1 break-words text-muted">
                              {apt.guestName} · {apt.guestEmail}
                            </p>
                            <button
                              type="button"
                              className="min-h-10 text-forest underline"
                              onClick={() => setSelectedAppointment(apt)}
                            >
                              Appointment details
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </>
              )}

              {tab === 'saved' && summary && (
                <>
                  {!summary.favorites.length ? (
                    <Empty
                      title="Your shortlist starts here"
                      text="Save a home using the heart icon and it will appear here."
                      action={
                        <Link to="/properties" className={ui.secondary}>
                          Explore properties
                        </Link>
                      }
                    />
                  ) : (
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                      {summary.favorites.map((p) => (
                        <PropertyCard key={p._id} property={p} />
                      ))}
                    </div>
                  )}
                </>
              )}

              {tab === 'profile' && (
                <div className="grid max-w-2xl gap-6">
                  <form className={`${ui.panel} grid gap-4 p-5`} onSubmit={handleProfileSubmit}>
                    <h2 className="font-editorial text-2xl text-forest">Account details</h2>
                    <label className="grid gap-1.5 font-medium">
                      <span>Full name</span>
                      <input className={ui.field} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                    </label>
                    <label className="grid gap-1.5 font-medium">
                      <span>Email (read-only)</span>
                      <input className={`${ui.field} bg-ivory text-muted`} value={user?.email || ''} disabled />
                    </label>
                    <label className="grid gap-1.5 font-medium">
                      <span>Phone</span>
                      <input className={ui.field} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </label>
                    <label className="grid gap-1.5 font-medium">
                      <span>Profile image</span>
                      <input
                        className={ui.field}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (!file) return
                          if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
                            toast.error('Choose a JPEG, PNG, or WebP image under 5 MB.')
                            return
                          }
                          setAvatarFile(file)
                          setAvatarPreview(URL.createObjectURL(file))
                        }}
                      />
                    </label>
                    {avatarPreview && (
                      <Photo src={avatarPreview} alt="Profile preview" className="size-16 rounded-full" />
                    )}
                    <button type="submit" className={`${ui.primary} w-fit`} disabled={savingProfile}>
                      {savingProfile ? 'Saving…' : 'Save profile'}
                    </button>
                  </form>

                  <form className={`${ui.panel} grid gap-4 p-5`} onSubmit={handlePasswordSubmit}>
                    <h2 className="font-editorial text-2xl text-forest">Change password</h2>
                    <label className="grid gap-1.5 font-medium">
                      <span>Current password</span>
                      <input
                        type="password"
                        className={ui.field}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        required
                      />
                    </label>
                    <label className="grid gap-1.5 font-medium">
                      <span>New password</span>
                      <input
                        type="password"
                        className={ui.field}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                      />
                    </label>
                    <button type="submit" className={`${ui.secondary} w-fit`} disabled={savingPassword}>
                      {savingPassword ? 'Updating…' : 'Update password'}
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {selectedAppointment && (
        <Modal title="Appointment details" close={() => setSelectedAppointment(null)}>
          <div className="grid gap-3">
            <p className="font-semibold text-forest">
              {typeof selectedAppointment.property === 'object' && selectedAppointment.property
                ? selectedAppointment.property.title
                : 'Archived property'}{' '}
              · <span className="capitalize">{selectedAppointment.status}</span>
            </p>
            <p>
              {formatDisplayDate(selectedAppointment.appointmentDate)} at {selectedAppointment.appointmentTime} IST
            </p>
            <p className="break-words text-muted">
              {selectedAppointment.guestName} · {selectedAppointment.guestEmail} · {selectedAppointment.guestPhone}
            </p>
            {selectedAppointment.notes && (
              <p className="rounded bg-ivory p-3 text-sm text-muted">{selectedAppointment.notes}</p>
            )}
            {selectedAppointment.status !== 'cancelled' && selectedAppointment.appointmentDate >= today && (
              <button
                type="button"
                className={ui.secondary}
                onClick={() => {
                  const id = selectedAppointment._id
                  setSelectedAppointment(null)
                  setConfirmAction({
                    title: 'Cancel this viewing?',
                    text: 'Your appointment status will be updated to cancelled.',
                    action: () => handleCancelAppointment(id),
                  })
                }}
              >
                Cancel appointment
              </button>
            )}
          </div>
        </Modal>
      )}

      {confirmAction && (
        <Modal title={confirmAction.title} close={() => setConfirmAction(null)}>
          <p className="text-muted">{confirmAction.text}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" className={ui.secondary} onClick={() => setConfirmAction(null)}>
              Keep it
            </button>
            <button
              type="button"
              className={ui.primary}
              onClick={async () => {
                await confirmAction.action()
                setConfirmAction(null)
              }}
            >
              Confirm
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

export default DashboardPage
