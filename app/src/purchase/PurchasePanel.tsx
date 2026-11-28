// Panel de compra de /obra/:workId. Pasos: 1 revision (terminos verificados) -> 2 aceptacion explicita ->
// 3 fondos -> 4 simulacion/firma/envio/polling -> 5 recibo real. Antidoble envio y re-entrada seguros.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { License, Listing } from '../contract'
import { Badge } from '../components/Badge'
import { hashDepsForApp, resolveLicenseHash } from '../data/txHash'
import { Button, ButtonLink } from '../components/Button'
import { ExplorerLink } from '../components/ExplorerLink'
import { t, type TextKey } from '../i18n'
import { bytesToHex, formatUnixSeconds } from '../lib/hex'
import { formatXlm } from '../lib/xlm'
import { paths } from '../router/routes'
import type { TermsVerification } from '../terms/registry'
import { refreshOnConfirmed } from '../hooks/balanceRefresh'
import { E2E } from '../wallet/testSeam'
import { useWallet } from '../wallet/walletContext'
import { uiStateOf } from './uiState'
import { resumePurchase, runPurchase, type PurchaseState } from './flow'
import { defaultStore } from './pending'
import { getPurchasePort, RESERVE_MARGIN, type PurchaseArgs } from './port'

export type PanelVerify = { status: 'running' } | { status: 'error' } | TermsVerification

const BUSY: PurchaseState['s'][] = ['simulating', 'awaiting_signature', 'submitting', 'pending']

function failMessage(s: Extract<PurchaseState, { s: 'failed' }>): string {
  if (s.kind === 'insufficient' && s.params?.required && s.params.available) {
    return t('buy.fail.insufficient', {
      required: formatXlm(BigInt(s.params.required)),
      available: formatXlm(BigInt(s.params.available)),
    })
  }
  return t(s.msg, s.params)
}

export interface PanelProps {
  workId: bigint
  listing: Listing
  verify: PanelVerify
  /** Informa al detalle si la cuenta ya tiene licencia (id) o no (null), para el resumen de compra. */
  onOwned?: (licenseId: bigint | null) => void
}

export function PurchasePanel(props: PanelProps) {
  const w = useWallet()
  // Cambio de cuenta/red => se remonta el panel: reinicia aceptacion y cancela flujos en curso (isCurrent=false).
  return <PurchaseInner key={`${w.address ?? ''}:${w.epoch}`} {...props} />
}

function PurchaseInner({ workId, listing, verify, onOwned }: PanelProps) {
  const w = useWallet()
  const { work, terms } = listing
  const connected = w.status === 'connected' && w.address !== null
  const buyer = w.address
  const [accepted, setAccepted] = useState(false)
  const [state, setState] = useState<PurchaseState>({ s: connected && !w.wrongNetwork ? 'checking' : 'idle' })
  const [fromResume, setFromResume] = useState(false)
  const alive = useRef(true)
  const started = useRef(false)

  const store = useMemo(() => defaultStore(), [])
  const args = useMemo<PurchaseArgs | null>(
    () =>
      buyer
        ? {
            buyer,
            workId,
            version: terms.version,
            price: terms.price,
            termsHash: terms.terms_hash,
            aiTrainingAllowed: terms.ai_training_allowed,
          }
        : null,
    [buyer, workId, terms],
  )
  const deps = useMemo(
    () => ({
      port: getPurchasePort(),
      sign: w.sign,
      store,
      isCurrent: () => alive.current,
      resolveHash: (license: License) => resolveLicenseHash(license, hashDepsForApp(store)),
    }),
    [w.sign, store],
  )

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  // Re-entrada: find_license (fuente de verdad) y getTransaction(hash) pendiente, antes de ofrecer comprar.
  useEffect(() => {
    if (!args || w.wrongNetwork) return
    void resumePurchase(args, deps, (s) => {
      if (!alive.current) return
      if (s.s === 'confirmed') setFromResume(true)
      setState(s)
    })
  }, [args, deps, w.wrongNetwork])

  const ownedId = state.s === 'confirmed' ? state.licenseId : null
  useEffect(() => {
    onOwned?.(ownedId)
  }, [ownedId, onOwned])

  const verified = verify.status === 'verified'
  const isOwner = connected && w.address === work.owner
  const blockReason: TextKey | null = !verified
    ? verify.status === 'running'
      ? 'buy.blocked.verifying'
      : verify.status === 'error'
        ? 'buy.blocked.error'
        : 'buy.blocked.mismatch'
    : !work.active
      ? 'buy.blocked.inactive'
      : isOwner
        ? 'buy.blocked.owner'
        : null

  const busy = BUSY.includes(state.s) || state.s === 'checking'
  const canBuy = connected && !w.wrongNetwork && blockReason === null && accepted && !busy && state.s !== 'confirmed' && state.s !== 'unknown'

  const buy = () => {
    if (!canBuy || !args || started.current) return
    started.current = true // deshabilita desde el primer clic (antes de cualquier await)
    setState({ s: 'simulating' })
    const emit = refreshOnConfirmed<PurchaseState>(
      (s) => {
        setState(s)
        if (s.s !== 'simulating' && s.s !== 'awaiting_signature' && s.s !== 'submitting' && s.s !== 'pending') started.current = false
      },
      () => w.refreshBalance(args.buyer), // BUG-UI-01: saldo del encabezado tras SUCCESS (solo si la cuenta sigue siendo la misma)
    )
    void runPurchase(args, deps, (s) => {
      if (alive.current) emit(s)
    }).catch(() => {
      if (alive.current) setState({ s: 'failed', kind: 'sim_rpc', msg: 'buy.fail.generic' })
      started.current = false
    })
  }

  const checkStatus = () => {
    if (!args) return
    setState({ s: 'checking' })
    const emit = refreshOnConfirmed<PurchaseState>(
      (s) => {
        if (s.s === 'confirmed') setFromResume(true)
        setState(s)
      },
      () => w.refreshBalance(args.buyer),
    )
    void resumePurchase(args, deps, (s) => {
      if (alive.current) emit(s)
    })
  }

  const statusText: string | null =
    state.s === 'simulating'
      ? t('buy.state.simulating')
      : state.s === 'awaiting_signature'
        ? t('buy.state.awaiting')
        : state.s === 'submitting'
          ? t('buy.state.submitting')
          : state.s === 'pending'
            ? t('buy.state.pending')
            : state.s === 'checking'
              ? t('buy.checking')
              : state.s === 'cancelled'
                ? t(state.reason === 'account' ? 'buy.state.cancelledAccount' : 'buy.state.cancelled')
                : state.s === 'unknown'
                  ? t('buy.state.unknown')
                  : null

  const showSteps = state.s !== 'confirmed' // UX-03: con licencia no se renderizan casilla ni boton de compra
  const whyAccept = connected && !w.wrongNetwork && blockReason === null && !busy && !accepted && showSteps

  return (
    <div className="purchase">
      {E2E ? (
        <p className="notice notice--warn" role="note" data-testid="buy-e2e-notice">
          {t('buy.e2e')}
        </p>
      ) : null}

      {showSteps ? (
        <>
          <section className="pstep" aria-labelledby="buy-s1">
            <h3 id="buy-s1">{t('buy.step1')}</h3>
            {verified ? <p className="muted small">{t('buy.step1.body')}</p> : null}
            {blockReason ? (
              <p className="notice notice--danger" role="alert" data-testid="buy-blocked">
                {t(blockReason)}
              </p>
            ) : null}
          </section>

          <section className="pstep" aria-labelledby="buy-s2">
            <h3 id="buy-s2">{t('buy.step2')}</h3>
            <label className="check">
              <input
                type="checkbox"
                data-testid="terms-accept"
                checked={accepted}
                disabled={blockReason !== null || busy}
                onChange={(e) => setAccepted(e.target.checked)}
              />
              <span>
                {t('buy.accept', {
                  version: terms.version,
                  hash: bytesToHex(terms.terms_hash).slice(0, 16) + '…',
                  price: formatXlm(terms.price),
                })}
              </span>
            </label>
            <p className="muted small mono wrap">{bytesToHex(terms.terms_hash)}</p>
          </section>

          <section className="pstep" aria-labelledby="buy-s3">
            <h3 id="buy-s3">{t('buy.step3')}</h3>
            {/* Tres conceptos distintos y nunca mezclados: precio, comision estimada de red y margen preventivo. */}
            <dl className="facts facts--stack paysum" aria-label={t('pay.title')}>
              <div>
                <dt>{t('pay.price')}</dt>
                <dd>
                  <strong data-testid="pay-price">{t('price.xlm', { amount: formatXlm(terms.price) })}</strong>
                  <span className="muted small block">{t('pay.priceNote')}</span>
                </dd>
              </div>
              <div>
                <dt>{t('pay.fee')}</dt>
                <dd>
                  <span data-testid="pay-fee-estimated">{t('pay.feeUnknown')}</span>
                  <span className="muted small block">{t('pay.feeNote')}</span>
                </dd>
              </div>
              <div>
                <dt>{t('pay.margin')}</dt>
                <dd>
                  <strong data-testid="pay-margin">{t('price.xlm', { amount: formatXlm(RESERVE_MARGIN) })}</strong>
                  <span className="muted small block">{t('pay.marginNote')}</span>
                </dd>
              </div>
            </dl>
            <p className="small" data-testid="pay-required">
              {t('pay.required', { required: formatXlm(terms.price + RESERVE_MARGIN) })}
            </p>
            {!connected ? <p>{t('buy.connectFirst')}</p> : null}
            {connected && w.wrongNetwork ? (
              <p className="notice notice--danger" role="alert">
                {t('wallet.wrongNetwork')}
              </p>
            ) : null}
            <div>
              <Button data-testid="buy-button" onClick={buy} disabled={!canBuy} aria-describedby="buy-status">
                {busy ? t('buy.button.working') : t('buy.button')}
              </Button>
              {whyAccept ? <span className="muted small buy-why">{t('buy.why.accept')}</span> : null}
            </div>
          </section>
        </>
      ) : null}

      <div id="buy-status" data-testid="buy-status" data-state={uiStateOf(state)} aria-live="polite" role="status">
        {statusText ? <p>{statusText}</p> : null}
        {state.s === 'unknown' ? (
          <Button variant="secondary" onClick={checkStatus}>
            {t('buy.checkStatus')}
          </Button>
        ) : null}
      </div>

      {state.s === 'pending' || state.s === 'unknown' ? (
        <div className="notice notice--warn" data-testid="pending-banner">
          <p>{state.s === 'pending' ? t('buy.state.pending') : t('buy.state.unknown')}</p>
          <p className="small mono wrap">
            {t('buy.receipt.hash')}: <ExplorerLink kind="tx" value={state.hash} />
          </p>
        </div>
      ) : null}

      {state.s === 'failed' ? (
        <div className="notice notice--danger" role="alert" data-testid="buy-error" data-kind={state.kind}>
          <p>{failMessage(state)}</p>
          {state.hash ? (
            <p className="small mono wrap">
              {t('buy.receipt.hash')}: <ExplorerLink kind="tx" value={state.hash} />
            </p>
          ) : null}
        </div>
      ) : null}
      {state.s === 'failed' || state.s === 'cancelled' ? (
        <p className="muted small">{t('buy.retry')}</p>
      ) : null}

      {state.s === 'confirmed' ? (
        <section className="receipt" data-testid="receipt" aria-labelledby="receipt-title">
          <h3 id="receipt-title">{fromResume ? t('buy.alreadyOwned') : t('buy.confirmed')}</h3>
          <p>
            {E2E ? <Badge tone="demo">{t('buy.e2e')}</Badge> : <Badge tone="ok">{t('buy.receipt.real')}</Badge>}
          </p>
          <dl className="facts facts--stack">
            <div>
              <dt>{t('buy.receipt.license')}</dt>
              <dd className="mono" data-testid="license-id">
                {state.licenseId.toString()}
              </dd>
            </div>
            <div>
              <dt>{t('buy.receipt.hash')}</dt>
              <dd className="wrap" data-testid="receipt-tx-link">
                {state.hash ? (
                  <ExplorerLink kind="tx" value={state.hash} />
                ) : state.unverifiedHash ? (
                  <span data-testid="receipt-hash-unverified">
                    <span className="mono wrap">{state.unverifiedHash}</span> <Badge tone="warn">{t('buy.receipt.hashUnverified')}</Badge>
                  </span>
                ) : (
                  t('buy.receipt.hashUnknown')
                )}
              </dd>
            </div>
            <div>
              <dt>{t('buy.receipt.work')}</dt>
              <dd className="mono">{workId.toString()}</dd>
            </div>
            {state.license ? (
              <>
                <div>
                  <dt>{t('buy.receipt.version')}</dt>
                  <dd>{state.license.terms_version}</dd>
                </div>
                <div>
                  <dt>{t('buy.receipt.price')}</dt>
                  <dd>{t('price.xlm', { amount: formatXlm(state.license.price_paid) })}</dd>
                </div>
                <div>
                  <dt>{t('buy.receipt.ai')}</dt>
                  <dd>{state.license.ai_training_allowed ? t('work.consent.aiYes') : t('work.consent.aiNo')}</dd>
                </div>
                <div>
                  <dt>{t('buy.receipt.termsHash')}</dt>
                  <dd className="mono wrap">{bytesToHex(state.license.terms_hash)}</dd>
                </div>
                <div>
                  <dt>{t('buy.receipt.date')}</dt>
                  <dd>{formatUnixSeconds(state.license.purchased_at)}</dd>
                </div>
                {state.license.ledger ? (
                  <div>
                    <dt>{t('buy.receipt.ledger')}</dt>
                    <dd className="mono">{state.license.ledger}</dd>
                  </div>
                ) : null}
              </>
            ) : null}
          </dl>
          <p>
            <ButtonLink to={paths.license(state.licenseId)} variant="secondary">
              {t('buy.receipt.view')}
            </ButtonLink>
          </p>
        </section>
      ) : null}
    </div>
  )
}
