import { Eye, EyeOff } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useAuth } from '../context/AuthContext'
import { authService } from '../services/authService'
import { Eyebrow, Heading } from '../components/common/Heading'
import { Photo } from '../components/common/Photo'
import { usePageMeta } from '../hooks/usePageMeta'
import { ui } from '../utils/constants'
import { extractApiError } from '../utils/formatters'

interface AuthPageProps {
  mode: 'login' | 'register' | 'forgot' | 'reset'
}

export function AuthPage({ mode }: AuthPageProps) {
  const titles = {
    login: 'Sign In',
    register: 'Create an Account',
    forgot: 'Forgot Password',
    reset: 'Reset Password',
  }
  usePageMeta(titles[mode])

  const { login, register, setUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()

  const redirectTo = (location.state as { from?: string } | null)?.from || '/dashboard'

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [resetToken, setResetToken] = useState(searchParams.get('token') || '')
  const [showPassword, setShowPassword] = useState(false)
  const [terms, setTerms] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [sentInfo, setSentInfo] = useState<{ email: string; devToken?: string } | null>(null)

  const isRegister = mode === 'register'
  const isForgot = mode === 'forgot'
  const isReset = mode === 'reset'

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')

    if ((isRegister || isReset) && password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (!isForgot && password.length < 8) {
      setError('Use at least 8 characters for your password.')
      return
    }

    setSubmitting(true)
    try {
      if (mode === 'login') {
        await login(email, password)
        toast.success('Welcome back!')
        navigate(redirectTo, { replace: true })
      } else if (mode === 'register') {
        await register({ fullName, email, phone, password })
        toast.success('Account created successfully!')
        navigate('/dashboard', { replace: true })
      } else if (mode === 'forgot') {
        const res = await authService.forgotPassword(email)
        setSentInfo({ email, devToken: res.devResetToken })
        toast.success('Password reset request submitted.')
      } else if (mode === 'reset') {
        if (!resetToken.trim()) {
          setError('Reset token is required.')
          return
        }
        const res = await authService.resetPassword(resetToken.trim(), password)
        setUser(res.user)
        toast.success('Password updated successfully.')
        navigate('/dashboard', { replace: true })
      }
    } catch (err) {
      setError(extractApiError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={`${ui.wrap} py-9 sm:py-14`}>
      <div className={`${ui.panel} mx-auto grid max-w-5xl overflow-hidden md:grid-cols-2`}>
        <div className="relative isolate hidden min-h-[540px] items-end bg-deep p-9 text-white md:flex">
          <Photo src="/images/hero.webp" alt="" className="!absolute inset-0 -z-20" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-deep to-deep/5" />
          <div>
            <Eyebrow light>YOUR ESTORA ACCOUNT</Eyebrow>
            <p className="mt-3 font-editorial text-[42px] leading-tight">Good things begin at home.</p>
          </div>
        </div>

        <div className="p-5 sm:p-9">
          <Heading
            title={
              isRegister
                ? 'Create an account'
                : isForgot
                  ? 'Forgot password?'
                  : isReset
                    ? 'Reset password'
                    : 'Welcome back.'
            }
            copy={
              isForgot
                ? 'Enter your registered email to receive a password reset link.'
                : 'Keep everything about your next address in one place.'
            }
          />

          {sentInfo ? (
            <div className="mt-5 grid gap-4 rounded-lg bg-ivory p-4" role="status">
              <p>
                If an account exists for <strong>{sentInfo.email}</strong>, a reset link has been issued.
              </p>
              {sentInfo.devToken && (
                <div className="rounded border border-gold/60 bg-white p-3 text-xs text-muted">
                  <p className="font-semibold text-forest">Development mode (SMTP not configured)</p>
                  <Link
                    to={`/reset-password?token=${encodeURIComponent(sentInfo.devToken)}`}
                    className={`${ui.primary} mt-2`}
                  >
                    Continue to reset password
                  </Link>
                </div>
              )}
              <Link to="/login" className="text-forest underline">
                Back to sign in
              </Link>
            </div>
          ) : (
            <form className="mt-5 grid gap-3" onSubmit={handleSubmit}>
              {isRegister && (
                <label className="grid gap-1.5 font-medium">
                  <span>Full name</span>
                  <input
                    className={ui.field}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </label>
              )}

              {!isReset && (
                <label className="grid gap-1.5 font-medium">
                  <span>Email</span>
                  <input
                    className={ui.field}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </label>
              )}

              {isRegister && (
                <label className="grid gap-1.5 font-medium">
                  <span>Phone number</span>
                  <input
                    className={ui.field}
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </label>
              )}

              {isReset && (
                <label className="grid gap-1.5 font-medium">
                  <span>Reset token</span>
                  <input
                    className={ui.field}
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    required
                  />
                </label>
              )}

              {!isForgot && (
                <>
                  <div className="relative">
                    <label className="grid gap-1.5 font-medium">
                      <span>{isReset ? 'New password' : 'Password'}</span>
                      <input
                        className={`${ui.field} pr-12`}
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                    </label>
                    <button
                      type="button"
                      className={`${ui.iconButton} absolute right-1 bottom-0 bg-transparent`}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword((v) => !v)}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>

                  {(isRegister || isReset) && (
                    <label className="grid gap-1.5 font-medium">
                      <span>Confirm password</span>
                      <input
                        className={ui.field}
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                      />
                    </label>
                  )}
                </>
              )}

              {isRegister && (
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input type="checkbox" required checked={terms} onChange={(e) => setTerms(e.target.checked)} />
                  I agree to ESTORA&apos;s terms of service and privacy policy.
                </label>
              )}

              {mode === 'login' && (
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <Link className="inline-flex min-h-11 items-center text-forest underline" to="/forgot-password">
                    Forgot password?
                  </Link>
                </div>
              )}

              {error && (
                <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
                  {error}
                </p>
              )}

              <button type="submit" className={ui.primary} disabled={submitting}>
                {submitting
                  ? 'Please wait…'
                  : isRegister
                    ? 'Create Account'
                    : isForgot
                      ? 'Send reset link'
                      : isReset
                        ? 'Update password'
                        : 'Sign In'}
              </button>
            </form>
          )}

          <Link
            className="mt-3 inline-flex min-h-11 items-center text-forest underline"
            to={mode === 'login' ? '/register' : '/login'}
          >
            {mode === 'login' ? 'New to ESTORA? Create an account' : 'Back to sign in'}
          </Link>
        </div>
      </div>
    </div>
  )
}

export default AuthPage
