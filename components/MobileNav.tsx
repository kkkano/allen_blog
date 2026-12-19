'use client'

import headerNavLinks from '@/data/headerNavLinks'
import Link from './Link'
import Icon from './Icon'
import MenuPopover from './MenuPopover'

export default function MobileNav({ active }: { active: string }) {
  return (
    <MenuPopover
      className="mobile-menu"
      buttonLabel="导航菜单"
      dataPopup="nav-mobile"
      buttonContent={<Icon name="menu" size={22} />}
      panelAs="nav"
      panelLabel="移动导航"
    >
      {({ close }) => (
        <>
          {headerNavLinks.map(({ href, title }) => (
            <Link
              key={href}
              href={href}
              aria-current={active === href ? 'page' : undefined}
              onClick={() => close()}
            >
              {title}
            </Link>
          ))}
        </>
      )}
    </MenuPopover>
  )
}
