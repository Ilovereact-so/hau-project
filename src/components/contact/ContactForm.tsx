'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { CheckCircle2 } from 'lucide-react'
import { sendContactMessage } from '@/actions/contact'
import {
  CONTACT_LIMITS, normalizeContact, validateContact,
  type ContactErrors, type ContactInput,
} from '@/lib/contact'

/*
 * Formularz kontaktowy: e-mail (do odpowiedzi) + treść. Walidacja na bieżąco
 * po opuszczeniu pola i przy wysyłce (te same reguły co na serwerze —
 * lib/contact.ts). Wysyłka: actions/contact.ts → mail do sklepu.
 */

const inputClass =
  'w-full rounded-[18px] border bg-white px-4 py-3 text-[15px] text-black outline-none transition focus:border-fancy-black focus-visible:ring-2 focus-visible:ring-[#6EB0A6]'

type Props = { privacyHref: string; adminName?: string }

export default function ContactForm({ privacyHref, adminName }: Props) {
  const [values, setValues] = useState<ContactInput>({ email: '', message: '' })
  const [touched, setTouched] = useState<Partial<Record<keyof ContactInput, boolean>>>({})
  const [errors, setErrors] = useState<ContactErrors>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [website, setWebsite] = useState('')
  const [pending, startTransition] = useTransition()

  const validateField = (key: keyof ContactInput, next: ContactInput) => {
    const found = validateContact(normalizeContact(next))
    setErrors((current) => ({ ...current, [key]: found[key] }))
  }

  const onChange = (key: keyof ContactInput) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const next = { ...values, [key]: event.target.value }
    setValues(next)
    // Po pierwszym opuszczeniu pola błąd znika od razu, gdy wartość jest już dobra.
    if (touched[key]) validateField(key, next)
  }

  const onBlur = (key: keyof ContactInput) => () => {
    setTouched((current) => ({ ...current, [key]: true }))
    if (values[key].trim()) validateField(key, values)
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const normalized = normalizeContact(values)
    const found = validateContact(normalized)
    setTouched({ email: true, message: true })
    setErrors(found)
    setServerError(null)
    if (Object.keys(found).length) {
      document.getElementById(found.email ? 'contact-email' : 'contact-message')?.focus()
      return
    }
    startTransition(async () => {
      const result = await sendContactMessage({ ...normalized, website })
      if (result.ok) {
        setSentTo(normalized.email)
        return
      }
      setServerError(result.error)
      if (result.fieldErrors) setErrors(result.fieldErrors)
    })
  }

  if (sentTo) {
    return (
      <div role="status" className="rounded-[30px] border border-[#E8E8E8] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="size-7 shrink-0 text-[#6EB0A6]" aria-hidden />
          <h2 className="text-[clamp(18px,2vw,22px)] font-medium text-black">Dziękujemy za wiadomość!</h2>
        </div>
        <p className="mt-3 text-[15px] leading-relaxed text-[#3D3D3D]">
          Odpowiemy najszybciej, jak to możliwe, na adres <strong>{sentTo}</strong>. Jeśli nie widzisz odpowiedzi, zajrzyj też do folderu spam.
        </p>
        <button
          type="button"
          onClick={() => { setSentTo(null); setValues({ email: sentTo, message: '' }); setTouched({}); setErrors({}) }}
          className="mt-6 rounded-full bg-[#EDEDED] px-6 py-3 text-[15px] font-medium text-fancy-black hover:bg-[#e2e2e2] cursor-pointer"
        >
          Napisz kolejną wiadomość
        </button>
      </div>
    )
  }

  const border = (key: keyof ContactInput) => (errors[key] ? 'border-red-500' : 'border-[#D9D9D9]')
  const left = CONTACT_LIMITS.message - values.message.length

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5 rounded-[30px] border border-[#E8E8E8] bg-white p-6 sm:p-8">
      <h2 className="text-[clamp(18px,2vw,22px)] font-medium text-black">Napisz do nas</h2>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="contact-email" className="text-[14px] font-medium text-black">Twój adres e-mail</label>
        <input
          id="contact-email" name="email" type="email" inputMode="email" autoComplete="email" required
          maxLength={CONTACT_LIMITS.email} placeholder="imie@domena.pl"
          value={values.email} onChange={onChange('email')} onBlur={onBlur('email')}
          className={`${inputClass} ${border('email')}`}
          aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'contact-email-error' : 'contact-email-hint'}
        />
        {errors.email
          ? <p id="contact-email-error" role="alert" className="text-[12px] text-red-600">{errors.email}</p>
          : <p id="contact-email-hint" className="text-[12px] text-[#6C6C6C]">Na ten adres wyślemy odpowiedź.</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="contact-message" className="text-[14px] font-medium text-black">Wiadomość</label>
        <textarea
          id="contact-message" name="message" rows={7} required maxLength={CONTACT_LIMITS.message}
          placeholder="W czym możemy pomóc? Jeśli pytasz o zamówienie, podaj jego numer."
          value={values.message} onChange={onChange('message')} onBlur={onBlur('message')}
          className={`${inputClass} ${border('message')} resize-y min-h-[160px]`}
          aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? 'contact-message-error' : 'contact-message-hint'}
        />
        <div className="flex items-start justify-between gap-4">
          {errors.message
            ? <p id="contact-message-error" role="alert" className="text-[12px] text-red-600">{errors.message}</p>
            : <p id="contact-message-hint" className="text-[12px] text-[#6C6C6C]">Minimum {CONTACT_LIMITS.messageMin} znaków.</p>}
          {left < 500 && <p className="shrink-0 text-[12px] text-[#6C6C6C]" aria-live="polite">Zostało {left} znaków</p>}
        </div>
      </div>

      {/* Pułapka na boty — niewidoczna i pomijana przez czytniki ekranu oraz klawiaturę. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="contact-website">Strona WWW</label>
        <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      <p className="text-[12px] leading-relaxed text-[#6C6C6C]">
        {adminName ? `Administratorem danych jest ${adminName.replace(/\.+$/, '')}. ` : ''}
        Adres e-mail i treść wiadomości wykorzystamy wyłącznie, żeby odpowiedzieć na Twoje pytanie. Szczegóły:{' '}
        <Link href={privacyHref} className="underline underline-offset-2 hover:text-black">polityka prywatności</Link>.
      </p>

      {serverError && <p role="alert" className="text-[14px] text-red-600">{serverError}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-fit rounded-full bg-fancy-black px-8 py-3 text-[15px] font-medium text-white transition-colors hover:bg-fancy-black/90 disabled:opacity-60 cursor-pointer"
      >
        {pending ? 'Wysyłam…' : 'Wyślij wiadomość'}
      </button>
    </form>
  )
}
