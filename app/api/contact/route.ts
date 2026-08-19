import { NextResponse } from 'next/server'

const HCAPTCHA_VERIFY_URL = 'https://api.hcaptcha.com/siteverify'
const RESEND_SEND_URL = 'https://api.resend.com/emails'
const MAX_FIELD_LENGTH = 5000

async function verifyCaptcha(token: string): Promise<boolean> {
  const secret = process.env.HCAPTCHA_SECRET_KEY

  if (!secret) {
    console.error('HCAPTCHA_SECRET_KEY is not configured')
    return false
  }

  try {
    const response = await fetch(HCAPTCHA_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: token }),
    })

    const data = (await response.json()) as { success?: boolean; 'error-codes'?: string[] }

    if (!data.success) {
      console.error('hCaptcha rejected token:', data['error-codes'])
    }

    return data.success === true
  } catch (error) {
    console.error('Error verifying captcha:', error)
    return false
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

interface ContactPayload {
  name?: unknown
  email?: unknown
  message?: unknown
  captchaToken?: unknown
}

export async function POST(req: Request) {
  const { name, email, message, captchaToken } = (await req.json()) as ContactPayload

  if (!captchaToken || typeof captchaToken !== 'string') {
    return NextResponse.json({ error: 'Captcha is required' }, { status: 400 })
  }

  if (!(await verifyCaptcha(captchaToken))) {
    return NextResponse.json({ error: 'Captcha verification failed' }, { status: 403 })
  }

  if (!name || !email || !message) {
    return NextResponse.json({ error: 'All fields are required' }, { status: 400 })
  }

  if ([name, email, message].some(field => String(field).length > MAX_FIELD_LENGTH)) {
    return NextResponse.json({ error: 'Submission too long' }, { status: 400 })
  }

  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.CONTACT_FROM_EMAIL
  const to = process.env.CONTACT_TO_EMAIL

  if (!apiKey || !from || !to) {
    console.error('Email is not configured (RESEND_API_KEY / CONTACT_FROM_EMAIL / CONTACT_TO_EMAIL)')
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 })
  }

  // Subject and reply_to become mail headers, so strip anything that could inject one.
  const safeName = String(name).replace(/[\r\n]/g, ' ').slice(0, 100)
  const safeEmail = String(email).replace(/[\r\n]/g, '').slice(0, 320)

  try {
    const response = await fetch(RESEND_SEND_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: safeEmail,
        subject: `New Contact Form Submission from ${safeName}`,
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
        html: `
          <h1>New Contact Form Submission</h1>
          <p><strong>Name:</strong> ${escapeHtml(String(name))}</p>
          <p><strong>Email:</strong> ${escapeHtml(String(email))}</p>
          <p><strong>Message:</strong></p>
          <p>${escapeHtml(String(message)).replace(/\n/g, '<br>')}</p>
        `,
      }),
    })

    if (!response.ok) {
      console.error('Resend returned an error:', response.status, await response.text())
      return NextResponse.json({ error: 'Failed to send email' }, { status: 500 })
    }

    return NextResponse.json({ message: 'Email sent successfully' }, { status: 200 })
  } catch (error) {
    console.error('Error sending email:', error)
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 })
  }
}
