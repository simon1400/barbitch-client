'use client'
import { useAppContext } from 'context/AppContext'
import { LogoIcon } from 'icons/Logo'
import Link from 'next/link'
import { useParams, usePathname } from 'next/navigation'

import { isDarkPage, isHalloweenHome, isPinkHeroPage, isRedesignHome } from './darkPage'
import { useCloseMenuOnSamePage } from './useCloseMenuOnSamePage'

const LogoWrap = ({ halloween }: { halloween: boolean }) => {
  const params = useParams()
  const pathname = usePathname()
  const darkPage = isDarkPage(pathname) || isHalloweenHome(pathname, halloween)
  const { menu } = useAppContext()
  const closeMenu = useCloseMenuOnSamePage()
  const fill = menu
    ? 'fill-primary'
    : params?.post || darkPage || isPinkHeroPage(pathname)
      ? 'fill-white'
      : 'fill-accent'
  return (
    <div>
      <Link
        href={'/'}
        prefetch={false}
        onClick={closeMenu('/')}
        className={`block ${isRedesignHome(pathname, halloween) ? 'w-[168px] lg:w-[290px]' : 'max-w-[205px] lg:max-w-[290px]'}`}
        aria-label={'Přejít na domovskou stránku'}
      >
        <LogoIcon className={`w-full ${fill}`} />
      </Link>
    </div>
  )
}

export default LogoWrap
