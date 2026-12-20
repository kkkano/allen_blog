'use client'

import { localizePath, navItems } from '@/lib/i18n'
import Icon from './Icon'
import MenuPopover from './MenuPopover'
import PrefetchLink from './PrefetchLink'
import { useLocale } from './LocaleProvider'

export default function MobileNav({ active }: { active: string }) {
  const { locale, t } = useLocale()
  return (
    <MenuPopover
      className="mobile-menu"
      buttonLabel={t.mobileMenuAria}
      dataPopup="nav-mobile"
      buttonContent={<Icon name="menu" size={22} />}
      panelAs="nav"
      panelLabel={t.mobileNavAria}
    >
      {({ close }) => (
        <>
          {navItems.map((item) => (
            <PrefetchLink
              key={item.href}
              href={localizePath(item.href, locale)}
              aria-current={active === item.href ? 'page' : undefined}
              onClick={() => close()}
            >
              {item[locale]}
            </PrefetchLink>
          ))}
        </>
      )}
    </MenuPopover>
  )
}
