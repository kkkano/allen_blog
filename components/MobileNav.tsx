'use client'

import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react'
import headerNavLinks from '@/data/headerNavLinks'
import Link from './Link'
import Icon from './Icon'

export default function MobileNav({ active }: { active: string }) {
  return (
    <Popover className="mobile-menu">
      <PopoverButton aria-label="导航菜单" data-popup="nav-mobile">
        <Icon name="menu" size={22} />
      </PopoverButton>
      <PopoverPanel as="nav" className="popup" aria-label="移动导航">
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
      </PopoverPanel>
    </Popover>
  )
}
