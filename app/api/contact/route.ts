import { NextResponse } from 'next/server'
import nodemailer from 'nodemailer'
import emailConfig from '@/config/email.json'
import captchaSecret from '@/config/captcha-secret.json'

const HCAPTCHA_VERIFY_URL = 'https://api.hcaptcha.com/siteverify'
const MAX_FIELD_LENGTH = 5000

async function verifyCaptcha(token: string): Promise<boolean> {
  try {
    const response = await fetch(HCAPTCHA_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        secret: captchaSecret.HCAPTCHA_SECRET_KEY,
        response: token,
      }),
    })

    const data = await response.json()

    if (!data.success) {
      console.error('hCaptcha rejected token:', data['error-codes'])
    }

    return data.success === true
  } catch (error) {
    console.error('Error verifying captcha:', error)
    return false
  }
}

export async function POST(req: Request) {
  const { name, email, message, captchaToken } = await req.json()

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

  // Headers are built from user input, so strip anything that could inject one.
  const safeSubject = `New Contact Form Submission from ${String(name).replace(/[\r\n]/g, ' ').slice(0, 100)}`

  const transporter = nodemailer.createTransport(emailConfig)

  try {
    await transporter.sendMail({
      from: emailConfig.from,
      replyTo: String(email).replace(/[\r\n]/g, ''),
      to: 'mason@dill.digital',
      subject: safeSubject,
      text: `
        Name: ${name}
        Email: ${email}
        Message: ${message}
      `,
      html: `
        <h1>New Contact Form Submission</h1>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Message:</strong> ${message}</p>
      `,
    })

    return NextResponse.json({ message: 'Email sent successfully' }, { status: 200 })
  } catch (error) {
    console.error('Error sending email:', error)
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 })
  }
}
