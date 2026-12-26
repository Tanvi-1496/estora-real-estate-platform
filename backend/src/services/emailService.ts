import { getMailer } from '../config/mailer.js'
import { env, isSmtpConfigured } from '../config/env.js'

interface SendMailResult {
  sent: boolean
  provider: 'smtp' | 'unconfigured'
}

async function sendMail(to: string, subject: string, html: string, text: string): Promise<SendMailResult> {
  const mailer = getMailer()
  if (!mailer || !isSmtpConfigured()) {
    if (!env.isProd && !env.isTest) {
      console.info(`[mail:unconfigured] To: ${to} | Subject: ${subject}\n${text}`)
    }
    return { sent: false, provider: 'unconfigured' }
  }

  try {
    await mailer.sendMail({
      from: env.smtp.from,
      to,
      subject,
      html,
      text,
    })
    return { sent: true, provider: 'smtp' }
  } catch (error) {
    console.error('[mail] Failed to send email:', error)
    return { sent: false, provider: 'smtp' }
  }
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export async function sendPasswordResetEmail(
  email: string,
  fullName: string,
  resetUrl: string
): Promise<SendMailResult> {
  const safeName = escapeHtml(fullName)
  const subject = 'Reset your ESTORA password'
  const text = `Hello ${fullName},\n\nWe received a request to reset your ESTORA password.\nUse this link within 30 minutes:\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8f6f0;color:#252a27;border-radius:12px;">
      <h2 style="font-family:Georgia,serif;color:#173f35;margin-top:0;">ESTORA</h2>
      <p>Hello ${safeName},</p>
      <p>We received a request to reset your password. This link expires in 30 minutes and can only be used once.</p>
      <p style="margin:24px 0;">
        <a href="${encodeURI(resetUrl)}" style="background:#173f35;color:#ffffff;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:600;">Reset Password</a>
      </p>
      <p style="color:#5e665e;font-size:13px;">If you did not request a password reset, you can safely ignore this message.</p>
    </div>
  `
  return sendMail(email, subject, html, text)
}

export async function sendAppointmentConfirmationEmail(params: {
  email: string
  guestName: string
  propertyTitle: string
  propertyAddress: string
  appointmentDate: string
  appointmentTime: string
  status: string
}): Promise<SendMailResult> {
  const safeName = escapeHtml(params.guestName)
  const safeTitle = escapeHtml(params.propertyTitle)
  const safeAddress = escapeHtml(params.propertyAddress)
  const subject = `Viewing request received — ${params.propertyTitle}`
  const text = [
    `Hello ${params.guestName},`,
    '',
    `Your viewing request for ${params.propertyTitle} has been recorded.`,
    `Address: ${params.propertyAddress}`,
    `Date: ${params.appointmentDate}`,
    `Time: ${params.appointmentTime} IST`,
    `Status: ${params.status}`,
    '',
    'Thank you for choosing ESTORA.',
  ].join('\n')
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8f6f0;color:#252a27;border-radius:12px;">
      <h2 style="font-family:Georgia,serif;color:#173f35;margin-top:0;">ESTORA Viewing Request</h2>
      <p>Hello ${safeName},</p>
      <p>Your viewing request has been received and is currently <strong>${escapeHtml(params.status)}</strong>.</p>
      <div style="background:#ffffff;border:1px solid #e9e7df;border-radius:8px;padding:16px;margin:18px 0;">
        <p style="margin:0 0 6px;font-weight:600;color:#173f35;">${safeTitle}</p>
        <p style="margin:0 0 6px;color:#5e665e;">${safeAddress}</p>
        <p style="margin:0;"><strong>Date:</strong> ${escapeHtml(params.appointmentDate)} · <strong>Time:</strong> ${escapeHtml(params.appointmentTime)} IST</p>
      </div>
      <p style="color:#5e665e;font-size:13px;">Need to reschedule? You can cancel or manage your booking from your ESTORA dashboard.</p>
    </div>
  `
  return sendMail(params.email, subject, html, text)
}
