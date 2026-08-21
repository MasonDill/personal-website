'use client'

import { useState, useEffect, useRef } from 'react'
import { Mail, MapPin, Github, Linkedin, Twitter } from 'lucide-react'
import HCaptcha from '@hcaptcha/react-hcaptcha'

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  })

  const [formStatus, setFormStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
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
        throw new Error('Failed to send message')
      }
    } catch (error) {
      console.error('Error sending message:', error)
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
    <div className="min-h-screen min-h-dvh bg-muted py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-foreground sm:text-4xl">Contact Me</h1>
          <p className="mt-4 text-xl text-muted-foreground">I&apos;d love to hear from you!</p>
        </div>

        <div className="mt-8 sm:mt-12 grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2">
          <div className="bg-card text-card-foreground shadow-lg rounded-lg overflow-hidden">
            <div className="px-5 sm:px-6 py-6 sm:py-8">
              <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-4">Send Me a Message</h2>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-muted-foreground">
                    Name
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="mt-1 block w-full bg-background border border-input rounded-md shadow-sm py-2 px-3 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-ring"
                  />
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-muted-foreground">
                    Email
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="mt-1 block w-full bg-background border border-input rounded-md shadow-sm py-2 px-3 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-ring"
                  />
                </div>
                <div>
                  <label htmlFor="message" className="block text-sm font-medium text-muted-foreground">
                    Message
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    rows={4}
                    value={formData.message}
                    onChange={handleChange}
                    required
                    className="mt-1 block w-full bg-background border border-input rounded-md shadow-sm py-2 px-3 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-ring resize-none overflow-auto"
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
                <div>
                  <button
                    type="submit"
                    disabled={formStatus === 'submitting' || !captchaToken}
                    className="w-full flex justify-center py-3 sm:py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring disabled:opacity-50"
                  >
                    {formStatus === 'submitting' ? 'Sending...' : 'Send Message'}
                  </button>
                </div>
              </form>
              {formStatus === 'success' && (
                <p className="mt-4 text-green-600 dark:text-green-400">Thank you for your message! I&apos;ll get back to you soon.</p>
              )}
              {formStatus === 'error' && (
                <p className="mt-4 text-red-600 dark:text-red-400">There was an error sending your message. Please try again.</p>
              )}
            </div>
          </div>

          <div className="bg-card text-card-foreground shadow-lg rounded-lg overflow-hidden">
            <div className="px-5 sm:px-6 py-6 sm:py-8">
              <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-4">Contact Information</h2>
              <div className="space-y-4">
                <div className="flex items-center">
                  <Mail className="h-6 w-6 text-primary mr-2 shrink-0" />
                  <span className="text-foreground break-all">mason@dill.digital</span>
                </div>
                <div className="flex items-center">
                  <MapPin className="h-6 w-6 text-primary mr-2 shrink-0" />
                  <span className="text-foreground">Costa Mesa, CA</span>
                </div>
              </div>
              <div className="mt-8">
                <h3 className="text-lg font-semibold text-foreground mb-2">Connect with me</h3>
                <div className="flex items-center gap-1">
                  <a href="https://github.com/MasonDill" className="inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors" aria-label="GitHub">
                    <Github className="h-6 w-6" />
                  </a>
                  <a href="https://www.linkedin.com/in/masondill/" className="inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors" aria-label="LinkedIn">
                    <Linkedin className="h-6 w-6" />
                  </a>
                  <a href="https://x.com/TheFlow49077635" className="inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors" aria-label="Twitter">
                    <Twitter className="h-6 w-6" />
                  </a>
                  <a href="https://leetcode.com/u/MasonDill/" className="inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors" aria-label="LeetCode">
                    <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}