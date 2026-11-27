import { useEffect } from 'react'
import { Layout } from './components/Layout'
import { ConfigGate } from './config/ConfigGate'
import { t } from './i18n'
import { HomePage } from './pages/HomePage'
import { MarketplacePage } from './pages/MarketplacePage'
import { NotFoundPage } from './pages/StaticPages'
import { BuyerPanelPage } from './panels/BuyerPanel'
import { CreatorPanelPage } from './panels/CreatorPanel'
import { LicensePage } from './panels/LicensePage'
import { PublishPage } from './pages/PublishPage'
import { WorkDetailPage } from './pages/WorkDetailPage'
import { WalletProvider } from './wallet/WalletProvider'
import { useRoute } from './router/navigation'
import type { Route } from './router/routes'

function renderRoute(route: Route) {
  switch (route.name) {
    case 'home':
      return <HomePage />
    case 'marketplace':
      return <MarketplacePage />
    case 'work':
      return <WorkDetailPage key={route.workId.toString()} workId={route.workId} />
    case 'publish':
      return <PublishPage />
    case 'creator':
      return <CreatorPanelPage />
    case 'buyer':
      return <BuyerPanelPage />
    case 'license':
      return <LicensePage key={route.licenseId.toString()} licenseId={route.licenseId} />
    case 'notFound':
      return <NotFoundPage />
  }
}

function Shell() {
  const route = useRoute()
  useEffect(() => {
    document.title = `${t('brand.name')} · ${t('chrome.network')}`
  }, [route])
  return <Layout route={route}>{renderRoute(route)}</Layout>
}

/** Nada se monta (ni cliente, ni wallet, ni firma) hasta que ConfigGate valida la configuracion. */
export default function App() {
  return (
    <ConfigGate>
      <WalletProvider>
        <Shell />
      </WalletProvider>
    </ConfigGate>
  )
}
