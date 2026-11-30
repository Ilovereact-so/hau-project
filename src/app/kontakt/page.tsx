import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import AboutAs from "@/components/AboutAs";
import Container from "@/components/Container";
import ContactForm from "@/components/contact/ContactForm";
import { Paw_Filled } from "@/components/ui/paw";
import { jsonLdScript, pageMetadata } from "@/lib/seo/metadata";
import { CONTACT_PATH } from "@/lib/contact";
import { getHomeLayout } from "@/lib/homeLayout.server";
import { getShopSettings } from "@/lib/shopSettings.server";
import { SELLER, SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/site";

/*
 * Kontakt: e-mail i telefon sklepu (z danych sprzedawcy — NEXT_PUBLIC_SELLER_*,
 * te same co w stopce) + formularz (actions/contact.ts → mail do sklepu).
 * Stary adres ze strony WordPress (/contact-us) przekierowuje tutaj.
 */

export const metadata: Metadata = pageMetadata({
  title: "Kontakt",
  description:
    "Masz pytanie o zamówienie albo potrzebujesz porady w wyborze produktu dla psa? Napisz lub zadzwoń do sklepu HAU — chętnie pomożemy.",
  path: CONTACT_PATH,
});

const card = "flex items-start gap-4 rounded-[30px] border border-[#E8E8E8] bg-white p-5 sm:p-6";
const iconWrap = "flex size-11 shrink-0 items-center justify-center rounded-full bg-[#e2f3f0] text-[#6EB0A6]";

export default async function ContactPage() {
  // Sekcja „O nas” na dole — ta sama treść co na stronie głównej (panel:
  // Marketing → Strona główna → „O nas”) i te same linki social.
  const [homeLayout, shopSettings] = await Promise.all([getHomeLayout(), getShopSettings()]);
  const phoneHref = SELLER.phone ? `tel:${SELLER.phone.replace(/[^\d+]/g, "")}` : null;

  // Dane kontaktowe dla Google (ContactPage + punkt kontaktu sklepu).
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: "Kontakt",
    url: absoluteUrl(CONTACT_PATH),
    mainEntity: {
      "@type": "Organization",
      name: SELLER.name || SITE_NAME,
      url: SITE_URL,
      ...(SELLER.email || SELLER.phone
        ? {
            contactPoint: {
              "@type": "ContactPoint",
              contactType: "customer service",
              availableLanguage: "pl",
              ...(SELLER.email ? { email: SELLER.email } : {}),
              ...(SELLER.phone ? { telephone: SELLER.phone } : {}),
            },
          }
        : {}),
    },
  };

  return (
    <>
    <Container className="lg:mt-10 md:mt-7 sm:mt-10 mt-7 md:px-10 sm:px-8 px-6 mb-20 max-w-[1100px] font-poppins">
      <script {...jsonLdScript(jsonLd)} />
      <header className="max-w-[720px]">
        <div className="flex items-center gap-2">
          <Paw_Filled className="size-[18px] text-[#6eb0a6]" />
          <span className="text-black text-[clamp(14px,1.4vw,16px)]">Jesteśmy dla Ciebie</span>
        </div>
        <h1 className="mt-2 font-medium text-black sm:text-[clamp(22px,2.6vw,34px)] text-[20px] leading-tight">Kontakt</h1>
        <p className="mt-3 text-[#4E4E4E] text-[clamp(14px,1.4vw,17px)] leading-relaxed">
          Jesteśmy po to, by Cię wspierać! Masz pytanie, potrzebujesz porady w wyborze produktu lub chcesz nam coś
          powiedzieć? Napisz, zadzwoń albo skorzystaj z formularza — odpowiemy najszybciej, jak to możliwe.
        </p>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:items-start">
        <div className="flex flex-col gap-4">
          {SELLER.email && (
            <a href={`mailto:${SELLER.email}`} className={`${card} group transition-colors hover:border-[#6EB0A6]`}>
              <span className={iconWrap}><Mail className="size-5" aria-hidden /></span>
              <span className="min-w-0">
                <span className="block text-[13px] text-[#6C6C6C]">E-mail</span>
                <span className="block text-[16px] font-medium text-black [overflow-wrap:anywhere] group-hover:underline underline-offset-2">{SELLER.email}</span>
              </span>
            </a>
          )}
          {SELLER.phone && phoneHref && (
            <a href={phoneHref} className={`${card} group transition-colors hover:border-[#6EB0A6]`}>
              <span className={iconWrap}><Phone className="size-5" aria-hidden /></span>
              <span className="min-w-0">
                <span className="block text-[13px] text-[#6C6C6C]">Telefon</span>
                <span className="block text-[16px] font-medium text-black group-hover:underline underline-offset-2">{SELLER.phone}</span>
              </span>
            </a>
          )}
          {(SELLER.name || SELLER.address) && (
            <div className={card}>
              <span className={iconWrap}><MapPin className="size-5" aria-hidden /></span>
              <address className="min-w-0 not-italic text-[14px] leading-relaxed text-[#3D3D3D]">
                <span className="block text-[13px] text-[#6C6C6C]">Dane sprzedawcy</span>
                {SELLER.name && <span className="block font-medium text-black">{SELLER.name}</span>}
                {SELLER.address && <span className="block">{SELLER.address}</span>}
                {SELLER.nip && <span className="block">NIP {SELLER.nip}</span>}
              </address>
            </div>
          )}
          <div className="rounded-[30px] bg-fancy-black p-5 sm:p-6 text-white">
            <p className="text-[15px] font-medium">Szukasz szybkiej odpowiedzi?</p>
            <p className="mt-1 text-[14px] leading-relaxed text-white/70">Dostawa, płatności i zwroty są opisane w Centrum pomocy.</p>
            <Link href="/centrum-pomocy" className="group mt-4 inline-flex items-center gap-2 rounded-full bg-[#2C2C2C] px-5 py-2.5 text-[14px] font-medium hover:bg-black">
              Centrum pomocy
              <ArrowRight className="size-4 text-white/50 transition-transform group-hover:translate-x-[2px]" aria-hidden />
            </Link>
          </div>
        </div>

        <ContactForm privacyHref="/centrum-pomocy/polityka-prywatnosci" adminName={SELLER.name || undefined} />
      </div>
    </Container>
    <AboutAs about={homeLayout.about} social={shopSettings.social} showContactCta={false} className="bg-transparent" />
    </>
  );
}
