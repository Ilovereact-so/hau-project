/*
 * Formularz kontaktowy (/kontakt) — część czysta: limity, normalizacja
 * i walidacja wspólne dla formularza w przeglądarce i akcji serwerowej
 * (actions/contact.ts). Serwer sprawdza wszystko jeszcze raz.
 */

export const CONTACT_PATH = '/kontakt'

export const CONTACT_LIMITS = {
  email: 256,
  messageMin: 10,
  message: 5000,
} as const

export type ContactInput = {
  email: string
  message: string
}

export type ContactErrors = Partial<Record<keyof ContactInput, string>>

// Ten sam wzorzec co w formularzu odstąpienia (lib/withdrawals.ts): coś@coś.xx,
// bez spacji. Ścisłą weryfikację robi i tak odpowiedź na wiadomość.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function normalizeContact(raw: Partial<Record<keyof ContactInput, unknown>>): ContactInput {
  const text = (value: unknown) => (typeof value === 'string' ? value : '')
  return {
    email: text(raw.email).trim().slice(0, CONTACT_LIMITS.email).toLowerCase(),
    // Treść: bez białych znaków na brzegach, maks. 2 puste linie pod rząd.
    message: text(raw.message).replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, CONTACT_LIMITS.message),
  }
}

export function validateContact(input: ContactInput): ContactErrors {
  const errors: ContactErrors = {}
  if (!input.email) errors.email = 'Podaj adres e-mail — odpowiemy na niego.'
  else if (!EMAIL_RE.test(input.email)) errors.email = 'Ten adres e-mail wygląda na niepoprawny (np. imie@domena.pl).'
  if (!input.message) errors.message = 'Napisz, w czym możemy pomóc.'
  else if (input.message.length < CONTACT_LIMITS.messageMin) errors.message = `Wiadomość jest za krótka — napisz co najmniej ${CONTACT_LIMITS.messageMin} znaków.`
  return errors
}
