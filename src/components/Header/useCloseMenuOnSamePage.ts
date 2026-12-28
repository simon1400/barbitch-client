import { useAppContext } from 'context/AppContext'
import { usePathname } from 'next/navigation'

/**
 * Меню закрывается при смене адреса (Buttons.tsx). Клик по ссылке на текущую страницу
 * адрес не меняет — без этого обработчика меню осталось бы открытым.
 */
export const useCloseMenuOnSamePage = () => {
  const { setMenu } = useAppContext()
  const pathname = usePathname()
  return (href: string) => () => {
    if (href.split(/[?#]/)[0] === pathname) setMenu(false)
  }
}
