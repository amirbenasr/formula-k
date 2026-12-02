'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import React, { useState } from 'react'

type Status = 'idle' | 'sending' | 'done' | 'error'

export function NewsletterForm() {
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = new FormData(event.currentTarget).get('email')

    setStatus('sending')
    setError('')

    try {
      const res = await fetch('/api/newsletter', {
        body: JSON.stringify({ email }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data?.error || 'Une erreur est survenue, réessayez.')
      }
      setStatus('done')
    } catch (err) {
      setStatus('error')
      setError(err instanceof Error ? err.message : 'Une erreur est survenue, réessayez.')
    }
  }

  if (status === 'done') {
    return (
      <p className="text-sm font-medium text-foreground" role="status">
        Merci ! Vous êtes inscrite au club Formula K ✨
      </p>
    )
  }

  return (
    <form className="mx-auto flex w-full max-w-md flex-col gap-3 sm:flex-row" onSubmit={onSubmit}>
      <Input
        aria-label="Votre adresse e-mail"
        className="flex-1 rounded-full bg-background px-5"
        name="email"
        placeholder="Votre adresse e-mail"
        required
        type="email"
      />
      <Button
        className="w-full whitespace-nowrap sm:w-auto"
        disabled={status === 'sending'}
        type="submit"
      >
        {status === 'sending' ? 'Envoi…' : 'Je m’inscris'}
      </Button>
      {status === 'error' ? (
        <p className="text-sm text-destructive sm:basis-full" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  )
}
