'use client'
import type { IEngineService } from '../fetch/engine'

import Image from 'components/Image'
import { safeSessionStorage } from 'lib/safeStorage'
import Link from 'next/link'
import { useState } from 'react'

import { engineAssetUrl } from '../fetch/engine'

interface BookServiceItemProps {
  service: IEngineService
  category: string
  isSelected: boolean
}

export const BookServiceItem = ({ service, category, isSelected }: BookServiceItemProps) => {
  const [showInfo, setShowInfo] = useState(false)

  const handleInfoService = (e: any) => {
    e.preventDefault()
    setShowInfo(!showInfo)
  }

  const handleClick = () => {
    // Сохраняем в sessionStorage для восстановления после возврата
    safeSessionStorage.setItem(
      'lastBookingState',
      JSON.stringify({
        category,
        serviceId: service.id,
      }),
    )
  }

  return (
    <li className={'border-t-2 border-[#3C3C3C] border-dotted'}>
      <Link
        className={`block hover:bg-[#3C3C3C] duration-200 ${isSelected ? 'bg-[#3C3C3C]' : ''}`}
        href={`/book/${service.id}/extras`}
        onClick={handleClick}
      >
        <div className={'flex py-3.5 px-1 items-center gap-4'}>
          <span
            className={
              'min-w-[36px] w-[36px] h-[36px] overflow-hidden self-start rounded-full block relative'
            }
          >
            {!!service.iconUrl && (
              <Image
                src={engineAssetUrl(service.iconUrl) as string}
                alt={service.title}
                width={36}
                height={36}
                className={'object-cover w-full h-full'}
                loading={'lazy'}
                quality={70}
                sizes={'36px'}
              />
            )}
          </span>
          <span className={'w-full'}>
            <h3 className={'text-xs1 leading-5 mb-1.5'}>{service.title}</h3>
            <div className={'flex'}>
              <p className={`text-[#A0A0A0] text-xs1 leading-none`}>
                {`${service.durationMin} min`}
              </p>
              {service.description && (
                <span
                  role={'button'}
                  onClick={(e) => handleInfoService(e)}
                  className={
                    'inline-block ml-2 text-[11px] text-accent font-light bg-[#A0A0A0] leading-none py-0.5 px-2 rounded-xl relative after:absolute after:-inset-x-1 after:-inset-y-[15px]'
                  }
                >
                  {'info'}
                </span>
              )}
            </div>
          </span>
          <span className={'flex items-center text-xs1 text-primary font-bold gap-2.5 self-start'}>
            <span className={'whitespace-nowrap'}>{`${service.price} Kč`}</span>
            <Image
              src={'/assets/icons/chevronRight.svg'}
              alt={'Chevron right icon'}
              width={16}
              height={16}
              className={'w-auto h-auto'}
            />
          </span>
        </div>
        {showInfo && (
          <p className={'text-[#A0A0A0] text-xss font-normal mb-3.5'}>{service.description}</p>
        )}
      </Link>
    </li>
  )
}
