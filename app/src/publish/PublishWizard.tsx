// Asistente /publicar: 1 obra (register_work) -> 2 derechos y consentimiento (declare_consent) -> 3 condiciones y
// precio (publish_terms) -> 4 confirmacion. Cada paso: simular -> firmar -> enviar -> polling (publish/flow.ts).
// Reanuda leyendo el estado REAL on-chain (get_work); localStorage solo guarda work_id y paso.
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import type { Listing, Work } from '../contract'
import { Badge } from '../components/Badge'
import { Button, ButtonLink } from '../components/Button'
import { ExplorerLink } from '../components/ExplorerLink'
import { getValidatedConfig } from '../config'
import type { NetworkConfig } from '../config/network'
import { t, type TextKey } from '../i18n'
import { bytesToHex, hexToBytesStrict } from '../lib/hex'
import { formatXlm, parseXlmToStroops } from '../lib/xlm'
import { paths } from '../router/routes'
import { defaultFetchBytes, type FetchBytes } from '../terms/registry'
import { E2E } from '../wallet/testSeam'
import { useWallet } from '../wallet/walletContext'
import { checkStep, deriveStep, isBusy, runStep, type StepDeps, type StepState, type WizardStep } from './flow'
import { hashFile } from './hashFile'
import { createLatestToken } from './latestToken'
import { getPublishPort, type PublishPort, type PublishStepKind, type StepArgs } from './port'
import { clearProgress, defaultStore, loadProgress, saveProgress } from './progress'
import { buildPublishTerms, type PublishTerms } from './terms'
import { stepUiState } from './uiState'
import { formatSize, overBytes, previewKind } from './preview'
import { MAX_FILE_BYTES, DESCRIPTION_MAX_BYTES, TITLE_MAX_BYTES, utf8Bytes, validateWorkFields } from './validate'

export interface WizardProps {
  /** Inyectables para pruebas (por defecto: puerto y config reales/e2e). */
  port?: PublishPort
  fetchBytes?: FetchBytes
  cfg?: Pick<NetworkConfig, 'contractId' | 'sacId'>
}

export function PublishWizard(props: WizardProps) {
  const w = useWallet()
  // Cambio de cuenta/red => se remonta: aborta flujos en curso (isCurrent=false) y reinicia los formularios.
  return <WizardInner key={`${w.address ?? ''}:${w.epoch}`} {...props} />
}

type TermsState = { status: 'idle' } | { status: 'loading' } | PublishTerms
type Readback = { status: 'loading' } | { status: 'ok'; listing: Listing } | { status: 'fail' }
type Hashes = Partial<Record<PublishStepKind, string>>

const STEP_NAMES: Record<WizardStep, TextKey> = { 1: 'pub.step.1', 2: 'pub.step.2', 3: 'pub.step.3', 4: 'pub.step.4' }

const statusKey = (s: StepState): TextKey | null =>
  s.s === 'simulating'
    ? 'pub.state.simulating'
    : s.s === 'awaiting_signature'
      ? 'pub.state.awaiting'
      : s.s === 'submitting'
        ? 'pub.state.submitting'
        : s.s === 'pending'
          ? 'pub.state.pending'
          : s.s === 'unknown'
            ? 'pub.state.unknown'
            : s.s === 'cancelled'
              ? s.reason === 'account'
                ? 'pub.state.cancelledAccount'
                : 'pub.state.cancelled'
              : null

function WizardInner({ port: portProp, fetchBytes = defaultFetchBytes, cfg: cfgProp }: WizardProps) {
  const w = useWallet()
  const owner = w.address
  const { refreshBalance } = w
  const ready = w.status === 'connected' && owner !== null && !w.wrongNetwork

  const alive = useRef(true)
  const busyRef = useRef(false)
  const hashToken = useRef(createLatestToken())
  const lastRun = useRef<{ args: StepArgs; onOk: (s: Extract<StepState, { s: 'confirmed' }>) => Promise<void> } | null>(null)
  const store = useMemo(() => defaultStore(), [])
  const port = useMemo(() => portProp ?? getPublishPort(), [portProp])
  const deps = useMemo<StepDeps>(() => ({ port, sign: w.sign, isCurrent: () => alive.current }), [port, w.sign])

  const [step, setStep] = useState<WizardStep>(1)
  const [workId, setWorkId] = useState<bigint | null>(null)
  const [work, setWork] = useState<Work | null>(null)
  const [st, setSt] = useState<StepState>({ s: 'idle' })
  const [hashes, setHashes] = useState<Hashes>({})
  const [resume, setResume] = useState<'idle' | 'loading' | 'resumed' | 'failed'>(() => (ready && owner && loadProgress(store, owner) ? 'loading' : 'idle'))

  // Paso 1
  const [hashHex, setHashHex] = useState<string | null>(null)
  const [hashing, setHashing] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [fileErr, setFileErr] = useState<TextKey | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dup, setDup] = useState<{ id: bigint | null } | null>(null)
  // Paso 2
  const [rights, setRights] = useState(false)
  const [ai, setAi] = useState<boolean | null>(null)
  // Paso 3
  const [priceInput, setPriceInput] = useState('')
  const [termsRes, setTermsRes] = useState<{ key: string; r: PublishTerms } | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [stale, setStale] = useState<number | null>(null)
  // Paso 4
  const [readback, setReadback] = useState<Readback>({ status: 'loading' })
  const [readNonce, setReadNonce] = useState(0)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  // Vista previa local: el object URL (solo png/jpeg/webp/gif) se crea al elegir el archivo, en el manejador y no en un
  // efecto; se libera al cambiar de archivo y al desmontar.
  const previewUrlRef = useRef<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const selectFile = useCallback((f: File | null) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    const url = f && previewKind(f) === 'image' ? URL.createObjectURL(f) : null
    previewUrlRef.current = url
    setPreviewUrl(url)
    setFile(f)
  }, [])
  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    },
    [],
  )

  // Reanudar: progreso local (solo work_id + paso) + estado REAL on-chain.
  useEffect(() => {
    if (!ready || !owner) return
    const p = loadProgress(store, owner)
    if (!p) return
    port.getWork(p.workId).then(
      (wk) => {
        if (!alive.current) return
        if (!wk || wk.owner !== owner) {
          clearProgress(store, owner)
          setResume('idle')
          return
        }
        setWorkId(wk.id)
        setWork(wk)
        setStep(deriveStep(wk))
        setResume('resumed')
      },
      () => alive.current && setResume('failed'),
    )
  }, [ready, owner, port, store])

  const priceParsed = useMemo(() => parseXlmToStroops(priceInput), [priceInput])
  const priceErr: TextKey | null = priceInput.trim() === '' ? null : priceParsed.ok ? null : priceParsed.reason === 'format' ? 'pub.err.priceFormat' : priceParsed.reason === 'zero' ? 'pub.err.priceZero' : 'pub.err.priceMax'

  // Vista previa de los terminos completos (se reconstruyen siempre de plantilla + datos on-chain).
  const termsKey = work && step === 3 && priceParsed.ok ? `${work.id}:${work.current_version}:${priceParsed.stroops}:${work.consent_ai_training_allowed}` : null
  const terms: TermsState = termsKey === null ? { status: 'idle' } : termsRes && termsRes.key === termsKey ? termsRes.r : { status: 'loading' }
  useEffect(() => {
    if (!termsKey || !work || !owner || !priceParsed.ok) return
    let cancelled = false
    const cfg = cfgProp ?? getValidatedConfig()
    buildPublishTerms(
      {
        contractId: cfg.contractId,
        sacId: cfg.sacId,
        workId: work.id,
        owner: work.owner,
        contentHashHex: bytesToHex(work.content_hash),
        currentVersion: work.current_version,
        priceStroops: priceParsed.stroops,
        aiTrainingAllowed: work.consent_ai_training_allowed,
      },
      fetchBytes,
    ).then((r) => !cancelled && setTermsRes({ key: termsKey, r }))
    return () => {
      cancelled = true
    }
    // termsKey resume todas las entradas relevantes (work/price/ai)
  }, [termsKey]) // eslint-disable-line

  // Paso 4: verificacion de lectura (get_listing).
  useEffect(() => {
    if (step !== 4 || workId === null) return
    let cancelled = false
    port.getListing(workId).then(
      (l) => !cancelled && setReadback(l ? { status: 'ok', listing: l } : { status: 'fail' }),
      () => !cancelled && setReadback({ status: 'fail' }),
    )
    return () => {
      cancelled = true
    }
  }, [step, workId, port, readNonce])

  // Fallos con tratamiento especifico: #3 (enlace a la obra existente) y #17 (version cambiada).
  const onFail = useCallback(async (args: StepArgs, s: Extract<StepState, { s: 'failed' }>) => {
    if (s.code === 3 && args.kind === 'register') {
      const id = await port.findOwnWorkByHash(args.owner, bytesToHex(args.contentHash)).catch(() => null)
      if (alive.current) setDup({ id })
    }
    if (s.code === 17 && args.kind === 'publish') {
      const fresh = await port.getWork(args.workId).catch(() => null)
      if (alive.current && fresh) {
        setWork(fresh)
        setStale(fresh.current_version)
        setConfirmed(false)
      }
    }
  }, [port])

  // Ejecuta un paso on-chain con anti-doble-envio (busyRef se activa antes de cualquier await).
  const exec = useCallback(
    (args: StepArgs, onOk: (s: Extract<StepState, { s: 'confirmed' }>) => Promise<void>) => {
      if (busyRef.current) return
      busyRef.current = true
      lastRun.current = { args, onOk }
      setSt({ s: 'simulating' })
      void runStep(args, deps, (s) => {
        if (!alive.current) return
        setSt(s)
        if (s.s === 'confirmed') {
          refreshBalance(args.owner) // BUG-UI-01: saldo del encabezado tras SUCCESS
          void onOk(s).finally(() => {
            busyRef.current = false
          })
        } else if (!isBusy(s)) {
          busyRef.current = false
          if (s.s === 'failed') void onFail(args, s)
        }
      }).catch(() => {
        if (alive.current) setSt({ s: 'failed', kind: 'sim_rpc', msg: 'pub.fail.sim' })
        busyRef.current = false
      })
    },
    [deps, onFail, refreshBalance],
  )

  const onFile = async (f: File | undefined) => {
    const tok = hashToken.current.next() // invalida cualquier hash en curso de un archivo anterior
    setHashHex(null)
    setDup(null)
    setFileErr(null)
    setHashing(false)
    selectFile(f ?? null)
    if (!f) return
    if (f.size > MAX_FILE_BYTES) return setFileErr('pub.file.tooBig')
    setHashing(true)
    try {
      const h = await hashFile(f)
      if (alive.current && hashToken.current.isCurrent(tok)) setHashHex(h)
    } catch {
      if (alive.current && hashToken.current.isCurrent(tok)) setFileErr('pub.file.error')
    } finally {
      if (alive.current && hashToken.current.isCurrent(tok)) setHashing(false)
    }
  }

  const fieldErrs = validateWorkFields(title, description)
  const idle = !isBusy(st) && st.s !== 'unknown'

  const submitRegister = (e: FormEvent) => {
    e.preventDefault()
    if (!ready || !owner || !hashHex || hashing || fieldErrs.title || fieldErrs.description || !idle || busyRef.current) return
    setDup(null)
    exec({ kind: 'register', owner, contentHash: hexToBytesStrict(hashHex), title, description }, async (s) => {
      if (s.workId === undefined) return
      const wk = await port.getWork(s.workId).catch(() => null)
      if (!alive.current) return
      setHashes((h) => ({ ...h, register: s.hash ?? undefined }))
      setWorkId(s.workId)
      setWork(wk)
      saveProgress(store, owner, { workId: s.workId.toString(), step: 2 })
      setSt({ s: 'idle' })
      setStep(2)
    })
  }

  const submitConsent = (e: FormEvent) => {
    e.preventDefault()
    if (!ready || !owner || workId === null || !rights || ai === null || !idle || busyRef.current) return
    exec({ kind: 'consent', owner, workId, ai }, async (s) => {
      const wk = await port.getWork(workId).catch(() => null)
      if (!alive.current) return
      setHashes((h) => ({ ...h, consent: s.hash ?? undefined }))
      if (wk) setWork(wk)
      saveProgress(store, owner, { workId: workId.toString(), step: 3 })
      setSt({ s: 'idle' })
      setStep(3)
    })
  }

  const submitPublish = async (e: FormEvent) => {
    e.preventDefault()
    if (!ready || !owner || !work || workId === null || !priceParsed.ok || terms.status !== 'ok' || !confirmed || !idle || busyRef.current) return
    busyRef.current = true // antes de cualquier await
    setSt({ s: 'simulating' })
    // Version fresca: si cambio desde otra pestana, se recarga y se pide confirmar de nuevo (#17).
    let fresh: Work | null
    try {
      fresh = await port.getWork(workId)
    } catch {
      fresh = null
    }
    if (!alive.current) return
    if (!fresh) {
      setSt({ s: 'failed', kind: 'sim_rpc', msg: 'pub.fail.sim' })
      busyRef.current = false
      return
    }
    if (fresh.current_version !== work.current_version) {
      setWork(fresh)
      setStale(fresh.current_version)
      setConfirmed(false)
      setSt({ s: 'idle' })
      busyRef.current = false
      return
    }
    busyRef.current = false
    setStale(null)
    exec(
      { kind: 'publish', owner, workId, expectedVersion: terms.version, termsHash: terms.hashBytes, price: priceParsed.stroops },
      async (s) => {
        setHashes((h) => ({ ...h, publish: s.hash ?? undefined }))
        saveProgress(store, owner, { workId: workId.toString(), step: 4 })
        setReadback({ status: 'loading' })
        setSt({ s: 'idle' })
        setStep(4)
      },
    )
  }

  const checkStatus = () => {
    const run = lastRun.current
    if (!run || st.s !== 'unknown') return
    const hash = st.hash
    setSt({ s: 'simulating' }) // consulta: nunca firma ni envia
    void checkStep(run.args, hash, deps, (s) => {
      if (!alive.current) return
      setSt(s)
      if (s.s === 'confirmed') {
        refreshBalance(run.args.owner)
        busyRef.current = true
        void run.onOk(s).finally(() => {
          busyRef.current = false
        })
      }
    })
  }

  const another = () => {
    if (owner) clearProgress(store, owner)
    setStep(1)
    setWorkId(null)
    setWork(null)
    setHashes({})
    setHashHex(null)
    selectFile(null)
    setTitle('')
    setDescription('')
    setRights(false)
    setAi(null)
    setPriceInput('')
    setTermsRes(null)
    setConfirmed(false)
    setStale(null)
    setDup(null)
    setSt({ s: 'idle' })
    setResume('idle')
  }

  if (!ready) {
    return (
      <div className="wizard">
        <p className="notice notice--warn" role="status" data-testid="publish-needs-wallet">
          {w.wrongNetwork ? t('pub.wrongNetwork') : t('pub.needWallet')}
        </p>
      </div>
    )
  }

  const status = statusKey(st)
  const txKinds: PublishStepKind[] = ['register', 'consent', 'publish']
  const txLabel: Record<PublishStepKind, TextKey> = { register: 'pub.done.tx.register', consent: 'pub.done.tx.consent', publish: 'pub.done.tx.publish' }

  return (
    <div className="wizard" data-testid="publish-wizard">
      {E2E ? (
        <p className="notice notice--warn" role="note" data-testid="publish-e2e-notice">
          {t('pub.e2e')}
        </p>
      ) : null}

      <nav aria-label={t('pub.steps')} data-testid="publish-steps">
        <p className="wizard__of">{t('pub.step.of', { n: step })}</p>
        <div className="wizard__bar" aria-hidden="true">
          <span style={{ width: (step * 25) + '%' }} />
        </div>
        <ol className="wizard__steps" aria-label={t('pub.steps')}>
          {([1, 2, 3, 4] as WizardStep[]).map((n) => (
            <li key={n} aria-current={n === step ? 'step' : undefined} data-done={n < step ? 'true' : undefined}>
              <span className="wizard__n" aria-hidden="true">{n < step ? '✓' : n}</span>
              <span className="wizard__name">{t(STEP_NAMES[n])}</span>
              {n < step ? <span className="sr-only"> {t('pub.step.done')}</span> : null}
            </li>
          ))}
        </ol>
      </nav>

      {resume === 'loading' ? (
        <p role="status" data-testid="publish-resuming">
          {t('pub.resuming')}
        </p>
      ) : null}
      {resume === 'resumed' && workId !== null ? (
        <p className="notice" role="status" data-testid="publish-resumed">
          {t('pub.resumed', { id: workId.toString() })}
        </p>
      ) : null}
      {resume === 'failed' ? (
        <p className="notice notice--warn" role="alert">
          {t('pub.resumeFailed')}
        </p>
      ) : null}

      {step === 1 ? (
        <form className="wizard__step" data-testid="register-form" onSubmit={submitRegister} aria-labelledby="s1-title" noValidate>
          <h2 id="s1-title">{t('pub.s1.title')}</h2>
          <div className="field">
            <label htmlFor="reg-file">{t('pub.file.label')}</label>
            <input id="reg-file" type="file" data-testid="register-file" aria-describedby="reg-file-help" disabled={!idle} onChange={(e) => void onFile(e.target.files?.[0])} />
            <p id="reg-file-help" className="muted small">
              {t('pub.file.help')}
            </p>
            {file ? (
              previewUrl ? (
                <figure className="upload-preview">
                  <img src={previewUrl} alt={t('pub.preview.alt')} className="upload-preview__img" data-testid="register-preview" />
                  <figcaption className="muted small" data-testid="register-preview-note">
                    {t('pub.preview.note')}
                  </figcaption>
                </figure>
              ) : (
                <div className="upload-nopreview" data-testid="register-no-preview">
                  <p className="small plain">{t('pub.preview.meta', { name: file.name, type: file.type || t('pub.preview.noType'), size: formatSize(file.size) })}</p>
                  <p className="muted small">{previewKind(file) === 'too-big' ? t('pub.preview.tooBig') : t('pub.preview.none')}</p>
                </div>
              )
            ) : null}
            {hashing ? (
              <p role="status" className="small">
                {t('pub.file.hashing')}
              </p>
            ) : null}
            {fileErr ? (
              <p className="field__err" role="alert">
                {t(fileErr)}
              </p>
            ) : null}
            {hashHex ? (
              <p className="small">
                {t('pub.file.hash')}: <code className="mono wrap" data-testid="register-hash">{hashHex}</code>
              </p>
            ) : null}
          </div>
          <div className="field">
            <label htmlFor="reg-title">{t('pub.field.title')}</label>
            <input id="reg-title" type="text" data-testid="register-title" value={title} disabled={!idle} aria-invalid={fieldErrs.title && title ? true : undefined} aria-describedby="reg-title-meta" autoComplete="off" onChange={(e) => setTitle(e.target.value)} />
            <p id="reg-title-meta" className={overBytes(utf8Bytes(title), TITLE_MAX_BYTES) ? 'field__err' : 'muted small'} data-testid="register-title-count">
              {t('pub.field.bytes', { n: utf8Bytes(title), max: TITLE_MAX_BYTES })}
              {overBytes(utf8Bytes(title), TITLE_MAX_BYTES) ? <span role="status"> · {t('pub.field.over', { k: overBytes(utf8Bytes(title), TITLE_MAX_BYTES) })}</span> : null}
            </p>
            {title && fieldErrs.title ? (
              <p className="field__err" role="alert" data-testid="register-title-error">
                {t(fieldErrs.title)}
              </p>
            ) : null}
          </div>
          <div className="field">
            <label htmlFor="reg-desc">{t('pub.field.description')}</label>
            <textarea id="reg-desc" data-testid="register-description" value={description} disabled={!idle} aria-invalid={fieldErrs.description ? true : undefined} aria-describedby="reg-desc-meta" onChange={(e) => setDescription(e.target.value)} />
            <p id="reg-desc-meta" className={overBytes(utf8Bytes(description), DESCRIPTION_MAX_BYTES) ? 'field__err' : 'muted small'} data-testid="register-description-count">
              {t('pub.field.bytes', { n: utf8Bytes(description), max: DESCRIPTION_MAX_BYTES })}
              {overBytes(utf8Bytes(description), DESCRIPTION_MAX_BYTES) ? <span role="status"> · {t('pub.field.over', { k: overBytes(utf8Bytes(description), DESCRIPTION_MAX_BYTES) })}</span> : null}
            </p>
            {fieldErrs.description ? (
              <p className="field__err" role="alert" data-testid="register-description-error">
                {t(fieldErrs.description)}
              </p>
            ) : null}
          </div>
          <p className="muted small">{t('pub.field.public')}</p>
          <p className="notice small" role="note">{t('pub.ai.staticNote')}</p>
          <div>
            <Button type="submit" data-testid="register-submit" disabled={!hashHex || hashing || !!fieldErrs.title || !!fieldErrs.description || !idle} aria-describedby="publish-status">
              {isBusy(st) ? t('pub.state.working') : t('pub.register.btn')}
            </Button>
          </div>
        </form>
      ) : null}

      {step === 2 && workId !== null ? (
        <form className="wizard__step" data-testid="consent-form" onSubmit={submitConsent} aria-labelledby="s2-title" noValidate>
          <h2 id="s2-title">{t('pub.s2.title')}</h2>
          <p className="muted small">{t('pub.alert.work', { id: workId.toString() })}</p>
          <p className="notice notice--warn" data-testid="authorship-notice">
            {t('pub.authorship')}
          </p>
          <label className="check">
            <input type="checkbox" data-testid="consent-rights" checked={rights} disabled={!idle} onChange={(e) => setRights(e.target.checked)} />
            <span>{t('pub.rights.label')}</span>
          </label>
          <fieldset className="field" data-testid="consent-ai" aria-describedby="consent-ai-hint">
            <legend>{t('pub.ai.legend')}</legend>
            <label className="check">
              <input type="radio" name="ai" data-testid="consent-ai-yes" checked={ai === true} disabled={!idle} onChange={() => setAi(true)} />
              <span>{t('pub.ai.yes')}</span>
            </label>
            <label className="check">
              <input type="radio" name="ai" data-testid="consent-ai-no" checked={ai === false} disabled={!idle} onChange={() => setAi(false)} />
              <span>{t('pub.ai.no')}</span>
            </label>
            <p id="consent-ai-hint" className="muted small">
              {ai === null ? t('pub.ai.required') : ''}
            </p>
          </fieldset>
          <div>
            <Button type="submit" data-testid="consent-submit" disabled={!rights || ai === null || !idle} aria-describedby="publish-status">
              {isBusy(st) ? t('pub.state.working') : t('pub.consent.btn')}
            </Button>
          </div>
        </form>
      ) : null}

      {step === 3 && work ? (
        <form className="wizard__step" data-testid="publish-form" onSubmit={(e) => void submitPublish(e)} aria-labelledby="s3-title" noValidate>
          <h2 id="s3-title">{t('pub.s3.title')}</h2>
          <p className="muted small">{t('pub.alert.work', { id: work.id.toString() })}</p>
          {stale !== null ? (
            <p className="notice notice--warn" role="alert" data-testid="publish-stale">
              {t('pub.stale', { current: stale })}
            </p>
          ) : null}
          <div className="field">
            <label htmlFor="pub-price">{t('pub.price.label')}</label>
            <input id="pub-price" type="text" inputMode="decimal" data-testid="publish-price" value={priceInput} disabled={!idle} aria-invalid={priceErr ? true : undefined} aria-describedby="pub-price-help" autoComplete="off" onChange={(e) => { setPriceInput(e.target.value); setConfirmed(false) }} />
            <p id="pub-price-help" className="muted small">
              {t('pub.price.help')} {t('pub.price.termsNote')}
            </p>
            <p className="sr-only" role="status">{terms.status === 'ok' ? t('pub.price.termsReady') : ''}</p>
            {priceErr ? (
              <p className="field__err" role="alert" data-testid="publish-price-error">
                {t(priceErr)}
              </p>
            ) : null}
          </div>

          {priceParsed.ok ? (
            <section aria-labelledby="terms-h" data-testid="terms-preview">
              <h3 id="terms-h">{t('pub.terms.heading', { version: work.current_version + 1 })}</h3>
              <dl className="facts facts--stack">
                <div>
                  <dt>{t('pub.price.label')}</dt>
                  <dd data-testid="terms-price">{t('price.xlm', { amount: formatXlm(priceParsed.stroops) })} ({priceParsed.stroops.toString()} stroops)</dd>
                </div>
                <div>
                  <dt>{t('pub.terms.ai')}</dt>
                  <dd data-testid="terms-ai-scope">{work.consent_ai_training_allowed ? t('work.consent.aiYes') : t('work.consent.aiNo')}</dd>
                </div>
              </dl>
              <p
                role="status"
                data-testid="terms-verification"
                data-state={terms.status === 'ok' ? 'ok' : terms.status === 'error' ? 'failed' : 'pending'}
                className={terms.status === 'error' ? 'notice notice--danger' : 'muted small'}
              >
                {terms.status === 'ok' ? t('pub.terms.ok') : terms.status === 'error' ? t(`pub.terms.fail.${terms.reason}` as TextKey) : t('pub.terms.pending')}
              </p>
              {terms.status === 'ok' ? (
                <>
                  <h4>{t('pub.terms.template')}</h4>
                  <pre className="terms-pre" tabIndex={0} aria-label={t('pub.terms.template')} data-testid="terms-text">
                    {terms.templateText}
                  </pre>
                  <h4>{t('pub.terms.json')}</h4>
                  <pre className="terms-pre" tabIndex={0} aria-label={t('pub.terms.json')} data-testid="terms-json">
                    {terms.json}
                  </pre>
                  <h4>{t('pub.terms.hash')}</h4>
                  <p className="mono wrap" data-testid="terms-hash">
                    {terms.hashHex}
                  </p>
                </>
              ) : null}
            </section>
          ) : null}

          <label className="check">
            <input type="checkbox" data-testid="publish-confirm" checked={confirmed} disabled={!idle || terms.status !== 'ok'} onChange={(e) => setConfirmed(e.target.checked)} />
            <span>{t('pub.confirm')}</span>
          </label>
          <div>
            <Button type="submit" data-testid="publish-submit" disabled={!priceParsed.ok || terms.status !== 'ok' || !confirmed || !idle} aria-describedby="publish-status">
              {isBusy(st) ? t('pub.state.working') : t('pub.publish.btn')}
            </Button>
          </div>
        </form>
      ) : null}

      {step === 4 && workId !== null ? (
        <section className="receipt" data-testid="publish-done" aria-labelledby="s4-title">
          <h2 id="s4-title">{t('pub.done')}</h2>
          <p>{E2E ? <Badge tone="demo">{t('pub.done.mock')}</Badge> : <Badge tone="ok">{t('pub.done.real')}</Badge>}</p>
          <p>
            <ButtonLink to={paths.work(workId)}>{t('pub.done.view')}</ButtonLink>
          </p>
          <div data-testid="publish-readback" data-state={readback.status}>
            <h3>{t('pub.readback.title')}</h3>
            {readback.status === 'loading' ? <p role="status">{t('pub.readback.loading')}</p> : null}
            {readback.status === 'fail' ? (
              <div className="notice notice--warn" role="alert">
                <p>{t('pub.readback.fail')}</p>
                <Button variant="secondary" onClick={() => { setReadback({ status: 'loading' }); setReadNonce((n) => n + 1) }}>
                  {t('pub.readback.retry')}
                </Button>
              </div>
            ) : null}
            {readback.status === 'ok' ? (
              <>
                <p>{t('pub.readback.ok')}</p>
                <dl className="facts facts--stack">
                  <div>
                    <dt>{t('pub.field.title')}</dt>
                    <dd className="plain">{readback.listing.work.title}</dd>
                  </div>
                  <div>
                    <dt>{t('pub.readback.version')}</dt>
                    <dd>{readback.listing.terms.version}</dd>
                  </div>
                  <div>
                    <dt>{t('pub.readback.price')}</dt>
                    <dd>{t('price.xlm', { amount: formatXlm(readback.listing.terms.price) })}</dd>
                  </div>
                  <div>
                    <dt>{t('pub.readback.ai')}</dt>
                    <dd>{readback.listing.terms.ai_training_allowed ? t('work.consent.aiYes') : t('work.consent.aiNo')}</dd>
                  </div>
                  <div>
                    <dt>{t('pub.readback.hash')}</dt>
                    <dd className="mono wrap">{bytesToHex(readback.listing.terms.terms_hash)}</dd>
                  </div>
                </dl>
              </>
            ) : null}
          </div>
          <p>
            <Button variant="secondary" onClick={another}>
              {t('pub.another')}
            </Button>
          </p>
        </section>
      ) : null}

      <div id="publish-status" data-testid="publish-status" data-state={stepUiState(st)} aria-live="polite" role="status">
        {status ? <p>{t(status)}</p> : null}
        {st.s === 'unknown' ? (
          <Button variant="secondary" data-testid="publish-check-status" onClick={checkStatus}>
            {t('pub.checkStatus')}
          </Button>
        ) : null}
      </div>

      {st.s === 'pending' || st.s === 'unknown' ? (
        <div className="notice notice--warn" data-testid="publish-pending">
          {st.hash ? (
            <p className="small mono wrap">
              {t('pub.tx.hash')}: <ExplorerLink kind="tx" value={st.hash} />
            </p>
          ) : null}
        </div>
      ) : null}
      {st.s === 'submitting' ? (
        <p className="small mono wrap">
          {t('pub.tx.hash')}: <ExplorerLink kind="tx" value={st.hash} />
        </p>
      ) : null}

      {st.s === 'failed' ? (
        <div className="notice notice--danger" role="alert" data-testid="publish-error" data-kind={st.kind} data-code={st.code}>
          <p>{t(st.msg, st.params)}</p>
          {st.code === 3 && dup ? (
            dup.id !== null ? (
              <p data-testid="publish-duplicate">
                {t('pub.dup')}{' '}
                <ButtonLink to={paths.work(dup.id)} variant="secondary">
                  {t('pub.dup.link', { id: dup.id.toString() })}
                </ButtonLink>
              </p>
            ) : (
              <p data-testid="publish-duplicate">
                {t('pub.dup')} {t('pub.dup.unresolved')}
              </p>
            )
          ) : null}
          {st.hash ? (
            <p className="small mono wrap">
              {t('pub.tx.hash')}: <ExplorerLink kind="tx" value={st.hash} />
            </p>
          ) : null}
        </div>
      ) : null}
      {st.s === 'failed' || st.s === 'cancelled' ? <p className="muted small">{t('pub.retry')}</p> : null}

      {txKinds.some((k) => hashes[k]) || step > 1 ? (
        <section aria-labelledby="txlog-h" data-testid="publish-txlog">
          <h3 id="txlog-h">{t('pub.txlog')}</h3>
          <ul className="checklist">
            {txKinds.map((k) =>
              hashes[k] ? (
                <li key={k} data-testid={`tx-${k}`}>
                  {t(txLabel[k])}: <ExplorerLink kind="tx" value={hashes[k]!} />
                </li>
              ) : null,
            )}
          </ul>
          {step > 1 && !txKinds.every((k) => hashes[k]) && resume === 'resumed' ? <p className="muted small">{t('pub.done.noHashes')}</p> : null}
        </section>
      ) : null}
    </div>
  )
}
