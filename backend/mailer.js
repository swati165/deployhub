// Sends the password-reset email through Resend (https://resend.com).
// Returns null when it is not configured, and the reset feature then stays off.
export function createMailer(env = process.env) {
  const apiKey = env.RESEND_API_KEY?.trim()
  const from = env.MAIL_FROM?.trim()
  const appUrl = env.APP_URL?.trim().replace(/\/+$/, '')
  if (!apiKey || !from || !appUrl) return null

  return {
    async sendPasswordReset(email, token) {
      // The token goes after "#" so it is never sent to a server or written to access logs.
      const link = `${appUrl}/reset-password#token=${token}`
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          from,
          to: [email],
          subject: 'Reset your DeployHub password',
          text: `Someone asked to reset the password for your DeployHub account.\n\nOpen this link within 30 minutes to choose a new password:\n${link}\n\nIf this was not you, ignore this email. Your password has not changed.`,
        }),
        signal: AbortSignal.timeout(10_000),
      })
      if (!response.ok) throw new Error(`Email provider returned ${response.status}.`)
    },
  }
}
