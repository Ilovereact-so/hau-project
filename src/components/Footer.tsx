"use client"
import { Heart, ShoppingBag } from 'lucide-react'
import React from 'react'
import Container from './Container'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import { useUser } from '@clerk/nextjs'
import Image from 'next/image'
import { HELP_DOCUMENTS } from '@/constants'
import { openConsentSettings } from '@/lib/consent'
import { useAuthModalStore } from '@/store/authModalStore'
import { SELLER, SELLER_CONFIGURED } from '@/lib/site'
import { WITHDRAWAL_PATH } from '@/lib/withdrawals'
import { useShopSettings } from '@/hooks/useShopSettings'
import SocialLinksRow from './SocialLinks'

const Footer = ({className}:{className?:string}) => {
    const { user } = useUser()
    const openModal = useAuthModalStore(s => s.openModal)
    // Linki do social mediów z panelu (Marketing → Strona główna).
    const shopSettings = useShopSettings()
    // if (!isLoaded) return <Loading />
    // if (!user) return <Loading />

    return (
        <footer className='w-full bg-fancy-black font-poppins'>
            <Container id='footer' className={cn("sm:px-10 px-7 py-8 w-full",className)}>
            <div style={{gridArea:"short-info"}} className='space-y-2 flex flex-col max-1md:flex-row 1md:space-x-0 space-x-8 max-sm:mb-5'>
                <div className='flex flex-col max-1md:flex-row max-sm:flex-col 1md:space-x-0 space-x-8 max-sm:space-y-2'>
                    {/* Dwa linki, nie więcej. `w-fit self-start` — w kolumnie flex link
                        rozciągał się na całą szerokość i kursor łapał pusty obszar. */}
                    <Link href="/#newsletterContainer" className='w-fit self-start text-main font-medium text-[clamp(14px,1.6vw,18px)] hover:opacity-70 transition-opacity text-nowrap'>Przejdź do newslettera</Link>
                    <Link href="/kontakt" className='w-fit self-start text-white font-medium text-[clamp(14px,1.6vw,18px)] hover:opacity-70 transition-opacity text-nowrap'>Kontakt</Link>
                </div>
                {/* Funkcja odstąpienia od umowy musi być stale i łatwo dostępna (dyrektywa (UE) 2023/2673). */}
                <div className='w-full flex max-1md:justify-end items-start'>
                <SocialLinksRow links={shopSettings?.social} label={""} className='1md:my-3' />
                </div>
            </div>
            <div style={{gridArea:"security-nav"}} className='flex sm:flex-row flex-col-reverse justify-end 1md:my-0 my-6'>
                <div className='bg-[#2C2C2C] rounded-[40px] sm:rounded-br-[0px] flex flex-col items-center 1md:w-auto w-full'>
                    <Link href="/centrum-pomocy" className='text-white text-[clamp(14px,1.6vw,18px)] font-medium py-3 hover:text-main transition-colors'>Centrum pomocy</Link>
                    {/* Lista pochodzi z HELP_DOCUMENTS (constants) — treść tych dokumentów
                        siedzi w Sanity (typ helpDocument), ale sama nawigacja jest stałą,
                        bo Footer to komponent kliencki i nie może odpytać sanityFetch
                        (server-only). Podział na `column` odwzorowuje dotychczasowy
                        dwukolumnowy układ. */}
                    <div className='flex bg-black rounded-[40px] sm:rounded-br-[0px] text-white md:text-[clamp(15px,1.5vw,17px)] text-[clamp(14px,2vw,18px)] px-8 py-6 pb-8 space-x-8 1md:w-auto w-full 1md:justify-start justify-around'>
                        {([1, 2] as const).map((column) => (
                            <div key={column} className='flex flex-col space-y-4'>
                                {HELP_DOCUMENTS.filter(doc => doc.column === column).map(doc => (
                                    <Link
                                        key={doc.slug}
                                        href={`/centrum-pomocy/${doc.slug}`}
                                        className='hover:text-main transition-colors w-fit'
                                    >
                                        {doc.title}
                                    </Link>
                                ))}
                            </div>
                        ))}
                    </div>
                </div> 
                <div className='flex sm:flex-col flex-row-reverse justify-between max-sm:my-10 max-sm:bg-[#2C2C2C] max-sm:px-4 max-sm:rounded-[40px]'>
                    <div className='flex sm:item-start items-center justify-end'>
                        <div className='sm:bg-[#2C2C2C] bg-black rounded-full h-fit p-3 px-4 space-x-4 flex'>
                            <Link href="/koszyk" aria-label='Koszyk'><ShoppingBag className='text-white' aria-hidden='true'/></Link>
                            <Link href="/profil/ulubione" aria-label='Polubione produkty'><Heart className='text-white' aria-hidden='true'/></Link>
                        </div>
                    </div>
                    <div className='sm:bg-[#2C2C2C] bg-transparent sm:rounded-r-[40px] flex flex-col items-center sm:pr-6 relative'>
                        <div className='absolute sm:block hidden top-0 left-0 translate-y-[-100%] w-[40px] h-[40px] overflow-hidden'>
                            <div id='shadow-bl-footer2' className='w-[40px] h-[40px] rounded-bl-[40px]'></div>
                        </div>
                        <p className='text-white text-[clamp(14px,1.6vw,18px)] font-medium sm:py-3 max-sm:absolute max-sm:-top-2 left-0 max-sm:translate-y-[-100%] text-nowrap'>Moje konto</p>
                        <div className='sm:bg-black bg-transparent sm:rounded-r-[40px] max-sm:rounded-l-[40px] sm:pr-5 sm:py-5 py-3 relative'>
                            <div className='absolute sm:block hidden top-0 left-0 translate-y-[-100%] w-[40px] h-[40px] overflow-hidden'>
                                <div id='shadow-bl-footer' className='w-[40px] h-[40px] rounded-bl-[40px]'></div>
                            </div>
                            { user ? 
                            <div className='flex justify-end items-center sm:w-[120px] h-[40px]'>
                                <Link href="/profil"><Image src={user?.imageUrl} width={40} height={40} alt="Zdjęcie profilowe" className='rounded-full w-12 h-12 cursor-pointer' /></Link>
                            </div>
                            :
                            <button type='button' onClick={() => openModal('signIn')} className='bg-white px-9 py-2 sm:text-[clamp(14px,1.6vw,18px)] text-[16px] font-bold text-black rounded-[15px] cursor-pointer'>Zaloguj</button>
                            }
                        </div>
                    </div>
                </div>
            </div>
            
            <div style={{gridArea:"brand-label"}} className='flex flex-col max-sm:mt-4 text-white '>
                {/* Bez <h1>: stopka jest na każdej stronie, a strona ma mieć
                    jeden nagłówek H1 (tytuł produktu, kategorii…). */}
                <p className='text-[clamp(20px,1.9vw,32px)] font-bold'>HAU sklep</p>
                <p className='sm:text-[clamp(14px,1.6vw,18px)] font-normal text-[14px] mr-5'>© {new Date().getFullYear()} {(SELLER.name || 'Hau sklep').replace(/\.+$/, '')}. Wszystkie prawa zastrzeżone.</p>
                {/* Dane sprzedawcy — obowiązkowe (art. 5 u.ś.u.d.e.). Źródło: SELLER w lib/site.ts. */}
                {SELLER_CONFIGURED && (
                    <address className='not-italic mt-3 text-[13px] leading-relaxed text-white/70'>
                        {SELLER.name}<br/>
                        {SELLER.address}<br/>
                        NIP {SELLER.nip}{SELLER.registry ? <>, {SELLER.registry}</> : null}<br/>
                        <a href={`mailto:${SELLER.email}`} className='hover:text-main'>{SELLER.email}</a>
                        {SELLER.phone ? <>{' · '}<a href={`tel:${SELLER.phone.replace(/\s/g, '')}`} className='hover:text-main'>{SELLER.phone}</a></> : null}
                    </address>
                )}
                {/* Wymóg RODO: zgodę na cookies trzeba dać się wycofać równie łatwo,
                    jak się ją wyraziło — stąd stały link w stopce. */}
                
                <button
                    type='button'
                    onClick={openConsentSettings}
                    className='mt-2 w-fit text-[14px] text-white/80 hover:text-main cursor-pointer'
                >
                    Ustawienia cookies
                </button>
            </div>
            </Container>
        </footer>
    )
}

export default Footer
