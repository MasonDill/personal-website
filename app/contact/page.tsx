'use client'

import { useState, useEffect, useRef } from 'react'
import { Mail, MapPin, Github, Linkedin } from 'lucide-react'
import HCaptcha from '@hcaptcha/react-hcaptcha'

import { CommandLine, Head } from '@/components/era-chrome'

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  })

  const [formStatus, setFormStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const captchaRef = useRef<HCaptcha>(null)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prevData => ({
      ...prevData,
      [name]: value
    }))
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!captchaToken) {
      alert('Please complete the captcha')
      return
    }
    setFormStatus('submitting')
    setErrorMessage('')

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ...formData, captchaToken }),
      })

      if (response.ok) {
        setFormStatus('success')
        setFormData({ name: '', email: '', message: '' }) // Clear form
        setCaptchaToken(null)
        captchaRef.current?.resetCaptcha()
      } else {
        const result = (await response.json().catch(() => null)) as { error?: string } | null
        throw new Error(result?.error || 'Failed to send message')
      }
    } catch (error) {
      console.error('Error sending message:', error)
      setErrorMessage(error instanceof Error ? error.message : 'Failed to send message')
      setFormStatus('error')
    }
  }

  const handleVerify = (token: string) => {
    setCaptchaToken(token)
  }

  useEffect(() => {
    const textarea = document.getElementById('message')
    if (textarea == null) return
    const resizeTextarea = () => {
      textarea.style.height = 'auto'
      textarea.style.height = textarea.scrollHeight + 'px'
    }
    textarea.addEventListener('input', resizeTextarea)
    return () => textarea.removeEventListener('input', resizeTextarea)
  }, [])

  return (
    <div className="page page-contact w-full max-w-5xl mx-auto px-4 py-8 sm:py-12">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 items-start">
        <div className="panel">
          <Head name="COMPOSE" />
          <div className="console">
            <CommandLine command="contact" />

            <h1 className="page-title">Contact</h1>

            {/* Labels above their fields in every era. A field is a boxed
                control today, an inset one in 1994 and a ruled line in 1969,
                which is a matter of how .field-input is drawn rather than of
                what is written here. */}
            <form onSubmit={handleSubmit} className="form-stack">
              <div className="field">
                <label htmlFor="name" className="field-label">
                  Name
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  maxLength={100}
                  required
                  className="field-input"
                />
              </div>
              <div className="field">
                <label htmlFor="email" className="field-label">
                  Email
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  maxLength={320}
                  required
                  className="field-input"
                />
              </div>
              <div className="field">
                <label htmlFor="message" className="field-label">
                  Message
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={4}
                  value={formData.message}
                  onChange={handleChange}
                  maxLength={5000}
                  required
                  className="field-input resize-none overflow-auto"
                ></textarea>
              </div>
              <div className="overflow-hidden">
                <div className="origin-top-left max-[380px]:scale-[0.8]">
                  <HCaptcha
                    sitekey={process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY ?? ''}
                    onVerify={handleVerify}
                    ref={captchaRef}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={formStatus === 'submitting' || !captchaToken}
                className="btn"
              >
                <span className="meter" aria-hidden="true">
                  <span className="meter-needle" />
                </span>
                {formStatus === 'submitting' ? 'Sending...' : 'Send Message'}
              </button>
            </form>
            {formStatus === 'success' && (
              <p className="form-note is-good" role="status">
                Thank you for your message! I&apos;ll get back to you soon.
              </p>
            )}
            {formStatus === 'error' && (
              <p className="form-note is-bad" role="alert">
                {errorMessage || 'There was an error sending your message. Please try again.'}
              </p>
            )}
          </div>
        </div>

        <div className="panel">
          <Head name="PROPERTIES" />
          <div className="panel-body">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="field-label">Mail</dt>
              <dd className="break-all">
                <Mail className="inline h-4 w-4 mr-1.5 -mt-0.5" aria-hidden="true" />
                contact@masondill.com
              </dd>
              <dt className="field-label">Location</dt>
              <dd>
                <MapPin className="inline h-4 w-4 mr-1.5 -mt-0.5" aria-hidden="true" />
                Costa Mesa, CA
              </dd>
            </dl>

            <hr className="field-rule" />

            <div className="flex items-center gap-1 flex-wrap">
              <a href="https://github.com/MasonDill" className="icon-link" aria-label="GitHub">
                <Github className="h-5 w-5" aria-hidden="true" />
                <span className="icon-label">GitHub</span>
              </a>
              <a href="https://www.linkedin.com/in/masondill/" className="icon-link" aria-label="LinkedIn">
                <Linkedin className="h-5 w-5" aria-hidden="true" />
                <span className="icon-label">LinkedIn</span>
              </a>
              <a href="https://x.com/TheFlow49077635" className="icon-link" aria-label="X">
                {/* Drawn here rather than taken from lucide, which still ships
                    the bird. */}
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
                <span className="icon-label">X</span>
              </a>
              <a href="https://leetcode.com/u/MasonDill/" className="icon-link" aria-label="LeetCode">
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z" />
                </svg>
                <span className="icon-label">LeetCode</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
