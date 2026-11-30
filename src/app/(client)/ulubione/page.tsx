import { redirect } from 'next/navigation'

// Wishlista mieszka w profilu (/profil/ulubione) — także dla gości.
// Stary adres zostaje jako przekierowanie (linki, zakładki przeglądarki).
export default function WishlistRedirect() {
  redirect('/profil/ulubione')
}