'use client'
import Image from 'components/Image'
import dynamic from 'next/dynamic'
import { useState } from 'react'
import 'yet-another-react-lightbox/styles.css'

const Lightbox = dynamic(() => import('yet-another-react-lightbox'), { ssr: false })

/** Fotka voucheru s popiskem — klepnutí ji zvětší přes celou obrazovku (s341). */
export const VoucherPhoto = ({
  src,
  alt,
  caption,
}: {
  src: string
  alt: string
  caption: string
}) => {
  const [open, setOpen] = useState(false)
  return (
    <figure className={'max-w-[700px]'}>
      <button
        type={'button'}
        onClick={() => setOpen(true)}
        aria-label={'Zvětšit fotku voucheru'}
        className={'block w-full relative aspect-[1400/1129] overflow-hidden cursor-zoom-in'}
      >
        <Image src={src} alt={alt} fill sizes={'(max-width: 768px) 100vw, 700px'} />
      </button>
      <figcaption
        className={'mt-3 text-[16px] leading-[22px] sm:text-[19px] sm:leading-[26px] font-bold'}
      >
        {caption}
      </figcaption>
      {open && (
        <Lightbox
          open
          close={() => setOpen(false)}
          slides={[{ src, alt }]}
          carousel={{ finite: true }}
          controller={{ closeOnBackdropClick: true, closeOnPullDown: true }}
          render={{ buttonPrev: () => null, buttonNext: () => null }}
        />
      )}
    </figure>
  )
}
