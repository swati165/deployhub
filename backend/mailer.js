import nodemailer from 'nodemailer'

// Sends the password-reset email through Gmail, using an app password.
// Returns null when it is not configured, and the reset feature then stays off.
export function createMailer(env = process.env) {
  const user = env.SMTP_USER?.trim()
  // Google shows app passwords in groups of four; the spaces are not part of it.
  const pass = env.SMTP_PASSWORD?.replace(/\s+/g, '')
  const appUrl = env.APP_URL?.trim().replace(/\/+$/, '')
  if (!user || !pass || !appUrl) return null

  const transport = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass },
    connectionTimeout: 10_000,
    socketTimeout: 10_000,
  })

  return {
    async sendPasswordReset(email, token) {
      // The token goes after "#" so it is never sent to a server or written to access logs.
      const link = `${appUrl}/reset-password#token=${token}`
      await transport.sendMail({
        from: { name: 'DeployHub', address: user },
        to: email,
        subject: 'Reset your DeployHub password',
        text: `Someone asked to reset the password for your DeployHub account.\n\nOpen this link within 30 minutes to choose a new password:\n${link}\n\nIf this was not you, ignore this email. Your password has not changed.`,
      })
    },
  }
}
