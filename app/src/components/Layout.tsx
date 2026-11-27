import type { ReactNode } from 'react'
import { t } from '../i18n'
import { Link } from '../router/Router'
import { paths, type Route } from '../router/routes'
import { Badge } from './Badge'
import { WalletBox, WalletNotices } from './WalletBox'
import { E2E } from '../wallet/testSeam'
import { ExplorerLink } from './ExplorerLink'
import { DEPLOYED_CONTRACT_ID } from '../config/deployed'
import { VerifyForm } from './VerifyForm'

const NAV: { to: string; label: Parameters<typeof t>[0]; match: Route['name'][] }[] = [
  { to: paths.home, label: 'nav.home', match: ['home'] },
  { to: paths.marketplace, label: 'nav.marketplace', match: ['marketplace', 'work'] },
  { to: paths.publish, label: 'nav.publish', match: ['publish'] },
  { to: paths.creator, label: 'nav.creator', match: ['creator'] },
  { to: paths.buyer, label: 'nav.buyer', match: ['buyer', 'license'] },
]

export function Header({ route }: { route: Route }) {
  return (
    <header className="header">
      <div className="container header__inner">
        <Link to={paths.home} className="brand">
          <span className="brand__mark" aria-hidden="true">
            H
          </span>
          <span className="brand__name">{t('brand.name')}</span>
        </Link>
        <nav className="nav" aria-label={t('chrome.nav')}>
          <ul>
            {NAV.map((n) => (
              <li key={n.to}>
                <Link to={n.to} aria-current={n.match.includes(route.name) ? 'page' : undefined}>
                  {t(n.label)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <VerifyForm />
        <div className="header__actions">
          <WalletBox />
        </div>
      </div>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <p className="footer__brand">
          <strong>{t('brand.name')}</strong> <span>{t('brand.tagline')}</span>
        </p>
        <p className="footer__legal">
          <Badge tone="info">{t('badge.testnet')}</Badge> {t('footer.legal1')} {t('footer.legal2')} {t('footer.legal3')}
        </p>
        <p className="footer__contract">
          {t('footer.contract')}: <ExplorerLink kind="contract" value={DEPLOYED_CONTRACT_ID} />
        </p>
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
