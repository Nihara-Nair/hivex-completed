// Sends email through nodemailer if it is installed and SMTP_* env vars are set.
// Otherwise it logs the message to the console (fine for local development).
let transporter = null

const getTransporter = () => {
  if (transporter !== null) return transporter || null
  try {
    const nodemailer = require('nodemailer')
    if (process.env.SMTP_HOST) {
      transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined
      })
      return transporter
    }
  } catch {
    // nodemailer not installed
  }
  transporter = false
  return null
}

const sendMail = async ({ to, subject, text }) => {
  const t = getTransporter()
  if (!t) {
    console.log(`[mail:console] To: ${to}\nSubject: ${subject}\n${text}`)
    return { delivered: false }
  }
  await t.sendMail({
    from: process.env.MAIL_FROM || 'HiveX <no-reply@hivex.local>',
    to,
    subject,
    text
  })
  return { delivered: true }
}

module.exports = sendMail
