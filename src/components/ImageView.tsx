"use client";
import { urlFor } from "@/sanity/lib/image";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { motion, animate } from "motion/react";
import { internalGroqTypeReferenceTo, SanityImageCrop, SanityImageHotspot } from "../../sanity.types";
import { ChevronRight, X } from "lucide-react";
import { galleryForVariant } from "@/lib/variantImages";
import { useSelectedVariant } from "@/lib/variantSelectEvent";

type GalleryImage = {
  asset?: {
    _ref: string;
    _type: "reference";
    _weak?: boolean;
    [internalGroqTypeReferenceTo]?: "sanity.imageAsset";
  };
  hotspot?: SanityImageHotspot;
  crop?: SanityImageCrop;
  _type: "image";
  _key: string;
  alt?: string | null;
  /** Warianty, do których należy zdjęcie (puste = wspólne) — `lib/variantImages.ts`. */
  variantKeys?: string[] | null;
};

interface Props {
  /** WSZYSTKIE zdjęcia produktu — galerię wariantu liczy komponent. */
  images?: GalleryImage[];
  /** Wariant z adresu (`?variant=`), wyliczony na serwerze. */
  variantKey?: string | null;
  /** Warianty widoczne dla klienta (bez wyprzedanych) — ich zdjęcia są na końcu galerii. */
  visibleVariantKeys?: string[];
  /** Nazwa produktu — tekst alternatywny, gdy zdjęcie nie ma własnego `alt`. */
  productTitle?: string | null;
}

const MAIN_IMAGE_CLASS =
  "md:w-auto w-full h-auto lg:h-[clamp(450px,39vw,600px)] object-contain cursor-pointer brightness-90";

const ImageView = ({ images: allImages = [], variantKey, visibleVariantKeys, productTitle }: Props) => {
  // Wariant zmienia się od razu po kliknięciu (zdarzenie z VariantManage),
  // a nie dopiero po odpowiedzi serwera — patrz lib/variantSelectEvent.ts.
  const selectedVariant = useSelectedVariant(variantKey);
  // Najpierw zdjęcia wybranego wariantu, potem wspólne, na końcu pozostałych
  // wariantów — klient obejrzy inny kolor przed jego wybraniem.
  const visibleKey = (visibleVariantKeys ?? []).join(",");
  const images = useMemo(
    () => galleryForVariant(allImages, selectedVariant, visibleKey ? visibleKey.split(",") : []),
    [allImages, selectedVariant, visibleKey]
  );

  // Aktywne zdjęcie pamiętamy RAZEM z wariantem: zmiana wariantu wraca do
  // pierwszego zdjęcia (= zdjęcia wariantu) bez przemontowania komponentu.
  const [view, setView] = useState({ variant: selectedVariant, index: 0 });
  const isNumActive = view.variant === selectedVariant ? Math.min(view.index, Math.max(0, images.length - 1)) : 0;
  const setNumActive = (index: number) => setView({ variant: selectedVariant, index });
  const active = images[isNumActive];

  const [isOpen, setOpen] = useState(false);

  // Opisy zdjęć dla wyszukiwarki grafik i czytników ekranu (wcześniej
  // „productImage” / „Thumbnail <klucz>”).
  const altFor = (index: number) => {
    const own = images[index]?.alt?.trim();
    if (own) return own;
    const name = productTitle?.trim() || "Zdjęcie produktu";
    return images.length > 1 ? `${name} — zdjęcie ${index + 1}` : name;
  };

  // Główne zdjęcie: poprzednie zostaje na ekranie, dopóki nowe się nie wczyta
  // (bez pustego pola między zdjęciami), potem nowe płynnie je zakrywa.
  const currentSrc = active ? urlFor(active).url() : "";
  const [shownSrc, setShownSrc] = useState(currentSrc);
  const loading = Boolean(currentSrc) && shownSrc !== currentSrc;

  useEffect(() => {
    animate("body", { overflow: isOpen ? "hidden" : "auto" }, { duration: 0.5 });
    const elemet = document.getElementById("product_container");
    if (isOpen) {
      elemet?.style.setProperty("z-index", "10");
    } else {
      elemet?.style.setProperty("z-index", "0");
    }
  }, [isOpen]);

  if (!images.length || !active) return null;

  // Stała rama: wysokość galerii wyznacza pierwsze zdjęcie produktu (nie
  // wariantu), więc zmiana wariantu nie zmienia wysokości i nie przesuwa strony.
  const frameImage = allImages[0] ?? active;

  return (
    <div className="md:w-auto w-full relative max-sm:px-4">
      <motion.div onClick={()=> setOpen(false) } initial={isOpen ? { opacity: 1, display: "flex" }:{ opacity: 0, display: "none" }} animate={isOpen ? { opacity: 1, display: "flex" } : { opacity: 0, display: "none" }} className="fixed top-0 left-0 w-full h-full bg-background/90 justify-center items-center z-[20]">
        <div className="w-full md:h-[90vh] h-[95svh] grid lg:grid-cols-[118px_1fr_118px] max-lg:grid-rows-[1fr_100px] px-6 justify-items-center gap-2">
          <div className="flex lg:flex-col flex-row max-lg:row-start-2 lg:space-y-2 max-lg:space-x-2 overflow-auto carousel max-w-[100%]">
           <div className="w-auto h-auto flex lg:flex-col flex-row"> 
              {images.map((image, _) => (
              <button
                key={image._key}
                onClick={(e) => {setNumActive(_); e.stopPropagation()}}
                className={`overflow-hidden hover:cursor-pointer ${
                  active._key === image._key ? "border-[1px] border-[#838383]" : ""
                }`}
              >
                <Image
                  src={urlFor(image).url()}
                  alt={altFor(_)}
                  width={100}
                  height={100}
                  loading="lazy"
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="lg:min-w-[118px] min-w-[100px] lg:min-h-[118px] min-h-[110px] object-cover brightness-90 "
                />
                
              </button>
            ))}
          </div>
          </div>
          {/* Powiększenie pokazuje CAŁE zdjęcie (object-contain, mieści się w oknie w obu
              wymiarach). Wcześniej sztywne 70% × 90vh z object-cover przycinało wysokie,
              pionowe zdjęcia (np. produkt w opakowaniu) — ucinało górę i dół. */}
          <div id="product-image-scroll" className="flex w-full min-h-0 justify-center items-center max-lg:row-start-1 overflow-hidden">
            <Image 
              src={currentSrc}  
              width={1200}
              height={1200}
              alt={altFor(isNumActive)}
              onClick={(e)=>e.stopPropagation()}
              sizes="(max-width: 1024px) 100vw, 80vw"
              className="w-auto h-auto max-w-full max-h-[calc(95svh-108px)] md:max-h-[calc(90vh-108px)] lg:max-h-[90vh] object-contain"/>
            </div>
        </div>
        <div className="absolute md:top-4 top-8 right-10 z-22 mix-blend-difference">
          <X className="cursor-pointer text-white  xl:w-[30px] w-[24px] xl:h-[30px] h-[24px]" onClick={() => setOpen(false)}></X>
        </div>
      </motion.div>
      <div className="md:w-auto w-full h-auto sticky top-4 flex max-1xl:justify-end max-md:items-center 1xl:flex-row flex-col-reverse 1xl:space-x-4 ">
        <div className="md:flex hidden 1xl:flex-col flex-row max-1xl:space-x-3 1xl:space-y-3 w-auto h-fit max-1xl:mt-4 ">
          {images.map((image, _) => (
            <button
              key={image._key}
              onClick={() => setNumActive(_)}
              className={`overflow-hidden hover:cursor-pointer  ${
                active._key === image._key ? "border-[1.4px] border-fancy-black" : ""
              }`}
            >
              {/* Miniatury ładują się od razu (nie „lazy”): po zmianie wariantu
                  pojawiają się nowe, a leniwe ładowanie potrafiło czekać do
                  pierwszego przewinięcia strony. */}
              <Image
                src={urlFor(image).url()}
                alt={altFor(_)}
                width={100}
                height={100}
                loading="eager"
                sizes="118px"
                className="min-w-[118px] min-h-[118px] object-cover brightness-90 "
              />
            </button>
          ))}
        </div>
        <div className="relative w-full" onClick={() => setOpen(true)}>
          <div className="absolute z-10 bottom-2 translate-x-[-50%] left-[50%]">
            {images.map((image, i) => (
              <div key={image._key} className={`w-3 h-3 rounded-full ${isNumActive == i ? "bg-black" : "bg-[#c4c4c4]" } inline-block ease-in-out duration-300 mx-1`}></div>
            ))}
          </div>
          {/* Poprzednie zdjęcie pod spodem, aż nowe się wczyta. */}
          {loading && shownSrc && (
            <div className="absolute top-0 left-0 z-1 md:w-auto w-full h-fit overflow-hidden" aria-hidden="true">
              <Image src={shownSrc} alt="" width={700} height={700} className={MAIN_IMAGE_CLASS} />
            </div>
          )}
          <div className="absolute top-0 left-0 z-2 md:w-auto w-full h-fit group overflow-hidden">
            <Image
              key={currentSrc}
              src={currentSrc}
              alt={altFor(isNumActive)}
              width={700}
              height={700}
              priority
              onLoad={() => setShownSrc(currentSrc)}
              onError={() => setShownSrc(currentSrc)}
              className={`${MAIN_IMAGE_CLASS} transition-opacity duration-200 ${loading ? "opacity-0" : "opacity-100"}`}
            />
          </div>
          <Image
              src={urlFor(frameImage).url()}
              alt=""
              aria-hidden="true"
              width={700}
              height={700}
              priority
              className="md:w-auto w-full h-auto lg:h-[clamp(450px,39vw,600px)] object-cover opacity-0"
          />
        </div>
        <div onClick={()=> setNumActive(images.length -1 == isNumActive ? 0 : isNumActive + 1)} className="bg-main md:w-[40px] w-[30px] md:h-[40px] h-[30px] rounded-full  absolute z-10 translate-y-[-50%] top-[50%] sm:ight-8 right-4  flex md:hidden md:pointer-events-none justify-center items-center cursor-pointer">
          <ChevronRight className="text-black md:w-[24px] w-[18px] md:h-[24px] h-[18px] ml-[2px]"/>
        </div>
        
      </div>
    </div>
  );
};

export default ImageView;
