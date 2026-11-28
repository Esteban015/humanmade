import { useEffect, useRef, useState, type ReactNode } from 'react'
import { t } from '../i18n'
import { Link } from '../router/Router'
import { paths, type Route } from '../router/routes'
import { Badge } from './Badge'
import { WalletBox, WalletNotices } from './WalletBox'
import { E2E } from '../wallet/testSeam'
import { ExplorerLink } from './ExplorerLink'
import { DEPLOYED_CONTRACT_ID } from '../config/deployed'
import { VerifyForm } from './VerifyForm'

// "Inicio" no esta en el menu: lo cubre el logo (la ruta / sigue igual).
const NAV: { to: string; label: Parameters<typeof t>[0]; match: Route['name'][] }[] = [
  { to: paths.marketplace, label: 'nav.marketplace', match: ['marketplace', 'work'] },
  { to: paths.publish, label: 'nav.publish', match: ['publish'] },
  { to: paths.creator, label: 'nav.creator', match: ['creator'] },
  { to: paths.buyer, label: 'nav.buyer', match: ['buyer', 'license'] },
]

/** Evento interno para abrir el acceso de verificacion desde el footer (sin duplicar el formulario). */
export const OPEN_VERIFY_EVENT = 'hm:open-verify'
const WIDE_QUERY = '(min-width: 60em)'

/**
 * Logo (INC4A-UX-SPEC 2): variante clara sobre marfil. Horizontal >= 1180 px y entre 420 y 959 px; isotipo entre
 * 960 y 1179 px y en <= 420 px. Un solo <img>: width/height mantienen la relacion y el CSS fija el tamano por banda.
 */
function Logo() {
  return (
    <picture>
      <source media="(max-width: 26.25em)" srcSet="/brand/isotype.svg" />
      <source media="(min-width: 79em)" srcSet="/brand/logo-horizontal.svg" />
      <source media="(min-width: 60em)" srcSet="/brand/isotype.svg" />
      <img className="header__logo-img" src="/brand/logo-horizontal.svg" alt={t('brand.name')} width={190} height={57} data-testid="site-logo" />
    </picture>
  )
}

export function Header({ route }: { route: Route }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [verifyOpen, setVerifyOpen] = useState(false)
  const menuBtn = useRef<HTMLButtonElement>(null)
  const verifyBtn = useRef<HTMLButtonElement>(null)
  const verifyBox = useRef<HTMLDivElement>(null)

  // Esc cierra el menu o el acceso de verificacion y devuelve el foco a su boton.
  useEffect(() => {
    if (!menuOpen && !verifyOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (menuOpen) {
        setMenuOpen(false)
        menuBtn.current?.focus()
      }
      if (verifyOpen) {
        setVerifyOpen(false)
        verifyBtn.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen, verifyOpen])

  // Clic fuera del popover de verificacion (bandas A y B).
  useEffect(() => {
    if (!verifyOpen) return
    const onDown = (e: PointerEvent) => {
      if (verifyBox.current && e.target instanceof Node && !verifyBox.current.contains(e.target)) setVerifyOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [verifyOpen])

  // Al pasar de banda se cierra todo (el estado "abierto" de una banda no debe filtrarse a la otra).
  useEffect(() => {
    const mq = window.matchMedia(WIDE_QUERY)
    const onChange = () => {
      setMenuOpen(false)
      setVerifyOpen(false)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Abrir la verificacion desde el footer: menu en banda C, popover en A/B; luego foco al campo.
  useEffect(() => {
    const onOpen = () => {
      window.scrollTo(0, 0)
      if (window.matchMedia(WIDE_QUERY).matches) setVerifyOpen(true)
      else setMenuOpen(true)
      window.setTimeout(() => verifyBox.current?.querySelector('input')?.focus(), 0)
    }
    window.addEventListener(OPEN_VERIFY_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_VERIFY_EVENT, onOpen)
  }, [])

  // Al abrir el popover (A/B) el foco pasa al campo.
  useEffect(() => {
    if (verifyOpen) verifyBox.current?.querySelector('input')?.focus()
  }, [verifyOpen])

  return (
    <header className="header" data-testid="site-header">
      <div className="header__inner">
        <Link to={paths.home} className="header__logo" aria-label={t('chrome.logoHome')}>
          <Logo />
        </Link>
        <button
          ref={menuBtn}
          type="button"
          className="menu-btn"
          data-testid="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="site-nav"
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span className="menu-btn__icon" aria-hidden="true" />
          {t('chrome.menu')}
        </button>
        <nav
          id="site-nav"
          className="header__nav"
          aria-label={t('chrome.nav')}
          data-testid="site-nav"
          hidden={!menuOpen}
          onClick={(e) => {
            if (e.target instanceof Element && e.target.closest('a')) setMenuOpen(false)
          }}
        >
          <ul className="header__links">
            {NAV.map((n) => (
              <li key={n.to}>
                <Link to={n.to} aria-current={n.match.includes(route.name) ? 'page' : undefined}>
                  {t(n.label)}
                </Link>
              </li>
            ))}
          </ul>
          <div className="verify-box" ref={verifyBox}>
            <button
              ref={verifyBtn}
              type="button"
              className="verify-toggle"
              data-testid="verify-toggle"
              aria-expanded={verifyOpen}
              aria-controls="verify-pop"
              onClick={() => setVerifyOpen((o) => !o)}
            >
              <span className="verify-toggle__icon" aria-hidden="true" />
              <span className="verify-toggle__text">{t('verify.toggle')}</span>
            </button>
            <div id="verify-pop" className="verify-pop" hidden={!verifyOpen}>
              <VerifyForm
                onDone={() => {
                  setVerifyOpen(false)
                  setMenuOpen(false)
                }}
              />
            </div>
          </div>
        </nav>
        <div className="header__end">
          <div className="header__wallet">
            <WalletBox />
          </div>
          <span className="netbadge header__net" data-testid="network-badge" title={t('chrome.networkHint')}>
            <span className="netbadge__dot" aria-hidden="true" />
            {t('badge.testnet')}
          </span>
        </div>
      </div>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="footer on-dark" data-testid="site-footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <img src="/brand/logo-horizontal-dark.svg" alt={t('brand.name')} width={180} height={54} />
          <p lang="en" className="footer__tagline">
            {t('brand.tagline')}
          </p>
        </div>
        <nav aria-label={t('footer.links')} className="footer__nav">
          <ul>
            {NAV.map((n) => (
              <li key={n.to}>
                <Link to={n.to}>{t(n.label)}</Link>
              </li>
            ))}
            <li>
              <button type="button" className="linklike" onClick={() => window.dispatchEvent(new Event(OPEN_VERIFY_EVENT))}>
                {t('nav.verify')}
              </button>
            </li>
          </ul>
        </nav>
        <div className="footer__legal">
          <p>
            <Badge tone="info">{t('badge.testnet')}</Badge>
          </p>
          <p>
            {t('footer.legal1')} {t('footer.legal2')} {t('footer.legal3')}
          </p>
          <p className="footer__contract">
            {t('footer.contract')}: <ExplorerLink kind="contract" value={DEPLOYED_CONTRACT_ID} />
          </p>
        </div>
      </div>
    </footer>
  )
}

export function Layout({ route, children }: { route: Route; children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">
        {t('chrome.skip')}
      </a>
      <Header route={route} />
      {E2E ? (
        <div className="banner banner--info" role="note" data-testid="e2e-banner">
          <div className="container">{t('wallet.e2eBanner')}</div>
        </div>
      ) : null}
      <WalletNotices />
      <main id="main" tabIndex={-1} className="main">
        {children}
      </main>
      <Footer />
    </>
  )
}
