'use server'

import { auth } from '@clerk/nextjs/server'
import { headers } from 'next/headers'
import { redis } from '@/lib/redis'
import { MAIL_FROM, isMailConfigured, sendMail } from '@/lib/mail'
import { SELLER, absoluteUrl } from '@/lib/site'
import {
  EMAIL_LOGO_PATH, emailDetails, emailDocument, emailHeading, emailNote, emailParagraph, escapeHtml as escape,
} from '@/lib/emailLayout'
import { normalizeContact, validateContact, type ContactErrors, type ContactInput } from '@/lib/contact'

/*
 * Formularz kontaktowy (/kontakt). Wiadomość idzie mailem na adres sklepu
 * (SELLER.email, zapasowo SMTP_FROM) z nagłówkiem Reply-To = adres klienta,
 * więc „Odpowiedz” w poczcie od razu pisze do klienta. Nic nie zapisujemy
 * w bazie. Klient NIE dostaje automatycznej kopii — formularz z kopią na
 * dowolny wpisany adres to gotowa bramka do rozsyłania spamu.
 */

export type ContactResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: ContactErrors }

const IP_WINDOW_SECONDS = 60 * 60
const IP_LIMIT = 8

const fallback = () => (SELLER.email ? ` albo napisz bezpośrednio na ${SELLER.email}` : '')
const SEND_FAILED = () => `Nie udało się wysłać wiadomości. Spróbuj ponownie później${fallback()}.`

export async function sendContactMessage(
  raw: Partial<Record<keyof ContactInput | 'website', unknown>>,
): Promise<ContactResult> {
  // Pole-pułapka (ukryte dla ludzi): wypełniają je tylko boty. Udajemy
  // sukces, żeby bot nie próbował dalej, ale nic nie wysyłamy.
  if (typeof raw?.website === 'string' && raw.website.trim() !== '') return { ok: true }

  const input = normalizeContact(raw ?? {})
  const fieldErrors = validateContact(input)
  if (Object.keys(fieldErrors).length) {
    return { ok: false, error: 'Popraw zaznaczone pola.', fieldErrors }
  }

  if (!isMailConfigured()) {
    console.warn('[contact] SMTP not configured — message not sent')
    return { ok: false, error: SEND_FAILED() }
  }

  // Limit nadużyć — formularz jest publiczny i wysyła maile.
  try {
    const ip = ((await headers()).get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown'
    const key = `contact:submit:v1:${ip}`
    const count = await redis.incr(key)
    if (count === 1) await redis.expire(key, IP_WINDOW_SECONDS)
    if (count > IP_LIMIT) {
      return { ok: false, error: `Wysłano już kilka wiadomości z tego adresu. Spróbuj za godzinę${fallback()}.` }
    }
  } catch (error) {
    // Awaria Redisa nie blokuje formularza.
    console.error('[contact] rate limit check failed', error)
  }

  const { userId } = await auth()
  const sentAt = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Warsaw' }).format(new Date())
  const preview = input.message.replace(/\s+/g, ' ').slice(0, 60)

  const html = emailDocument({
    shopUrl: absoluteUrl('/').replace(/\/$/, ''),
    logoUrl: absoluteUrl(EMAIL_LOGO_PATH),
    title: 'Nowa wiadomość z formularza kontaktowego',
    preheader: `${escape(input.email)}: ${escape(preview)}`,
    meta: 'Formularz kontaktowy',
    body: [
      emailHeading('Nowa wiadomość od klienta'),
      emailParagraph('Odpowiedz na tego maila — odpowiedź trafi prosto do klienta.', { muted: true, size: 14 }),
      emailDetails([
        { label: 'Od', value: escape(input.email) },
        { label: 'Wysłano', value: escape(sentAt) },
        { label: 'Konto w sklepie', value: userId ? 'tak (zalogowany)' : 'nie (gość)' },
      ]),
      emailNote(escape(input.message).replace(/\n/g, '<br>'), { title: 'Treść wiadomości' }),
    ].join('\n'),
    footer: 'Wiadomość wysłana automatycznie przez formularz na stronie Kontakt.',
  })

  try {
    const sent = await sendMail({
      to: SELLER.email || MAIL_FROM,
      replyTo: input.email,
      subject: `Kontakt ze sklepu: ${preview}${input.message.length > 60 ? '…' : ''}`,
      html,
      text: `Od: ${input.email}\nWysłano: ${sentAt}\n\n${input.message}`,
    })
    if (!sent) return { ok: false, error: SEND_FAILED() }
  } catch (error) {
    console.error('[contact] mail failed', error)
    return { ok: false, error: SEND_FAILED() }
  }

  return { ok: true }
}
