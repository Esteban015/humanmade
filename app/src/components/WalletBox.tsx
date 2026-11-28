import { t } from '../i18n'
import { VARIAL_URL } from '../lib/explorerUrl'
import { formatXlm } from '../lib/xlm'
import { useBalance } from '../hooks/useBalance'
import { useWallet } from '../wallet/walletContext'
import { AddressChip } from './AddressChip'
import { Button } from './Button'

/**
 * Bloque de wallet del header (UNA sola instancia DOM): saldo, conectar/desconectar y cuenta.
 * La insignia Testnet la pinta el header. Nunca pide seeds ni claves.
 */
export function WalletBox() {
  const w = useWallet()
  const connected = w.status === 'connected' && w.address !== null
  const balance = useBalance(w.address, connected && !w.wrongNetwork, w.epoch, w.balanceTick)
  return (
    <div className="wallet" role="group" aria-label={t('wallet.region')}>
      {connected ? (
        <>
          {balance.kind === 'ok' && !w.wrongNetwork ? (
            <span className="wallet__bal" data-testid="wallet-balance" title={t('wallet.balance', { amount: formatXlm(balance.value) })}>
              {t('wallet.balance', { amount: formatXlm(balance.value) })}
            </span>
          ) : null}
          {balance.kind === 'noAccount' && !w.wrongNetwork ? (
            <span className="wallet__bal" role="status" data-testid="wallet-no-account">
              {t('wallet.noAccount')}
            </span>
          ) : null}
          <span className="wallet__ctl">
            {/* Estado: texto para lectores de pantalla; visible solo con red incorrecta (la insignia Testnet vive en el header). */}
            <span data-testid="wallet-status" className={w.wrongNetwork ? 'badge badge--qa' : 'sr-only'}>
              {t('wallet.connectedAs')} · {w.wrongNetwork ? t('wallet.wrongShort') : t('chrome.network')}
            </span>
            <span data-testid="wallet-address">
              <AddressChip address={w.address!} />
            </span>
            <Button variant="secondary" size="sm" onClick={w.disconnect}>
              {t('wallet.disconnect')}
            </Button>
          </span>
        </>
      ) : (
        <span className="wallet__ctl">
          <Button data-testid="wallet-connect" variant="secondary" size="sm" onClick={() => void w.connect()} disabled={w.status === 'connecting'}>
            {w.status === 'connecting' ? t('wallet.connecting') : t('chrome.connect')}
          </Button>
        </span>
      )}
    </div>
  )
}

/** Avisos de wallet bajo el header: no instalada, permiso denegado, error y red incorrecta. */
export function WalletNotices() {
  const w = useWallet()
  return (
    <>
      {w.status === 'not_installed' ? (
        <div className="banner banner--info" data-testid="wallet-install-hint" role="status">
          <div className="container">
            <span>{t('wallet.notInstalled')}</span>
            <a className="link" href={VARIAL_URL} target="_blank" rel="noopener noreferrer">
              {t('wallet.install')}
              <span className="sr-only"> ({t('common.external')})</span>
            </a>
            <span className="small">{t('wallet.installHelp')}</span>
          </div>
        </div>
      ) : null}
      {w.status === 'denied' ? (
        <div className="banner banner--info" role="status">
          <div className="container">{t('wallet.denied')}</div>
        </div>
      ) : null}
      {w.status === 'error' ? (
        <div className="banner banner--info" role="status">
          <div className="container">{t('wallet.error')}</div>
        </div>
      ) : null}
      {w.status === 'connected' && w.wrongNetwork ? (
        <div className="banner" data-testid="wallet-network-warning" role="alert">
          <div className="container">{t('wallet.wrongNetwork')}</div>
        </div>
      ) : null}
    </>
  )
}
