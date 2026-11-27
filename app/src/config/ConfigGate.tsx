// Gate fail-closed (guia INC3 sec. 10.3). Mientras la config no sea ok (incluido "validando"), no se monta
// ningun arbol hijo: nada puede crear un cliente, conectar wallet ni firmar.
import { useEffect, useState, type ReactNode } from 'react'
import { t } from '../i18n'
import { getConfigResult } from '.'
import { runNetworkChecks, realProbeDeps } from './probes'
import type { ConfigErrorKey } from './validate'

export function ConfigErrorView({ errors }: { errors: readonly ConfigErrorKey[] }) {
  return (
    <main className="gate" role="alert">
      <div className="gate__box">
        <h1>{t('config.invalid')}</h1>
        <p>{t('config.invalidBody')}</p>
        <ul>
          {errors.map((e) => (
            <li key={e}>{t(e)}</li>
          ))}
        </ul>
        <p className="gate__hint">{t('config.hint')}</p>
      </div>
    </main>
  )
}

export function ConfigValidating() {
  return (
    <main className="gate" role="status">
      <div className="gate__box">
        <p>{t('config.validating')}</p>
      </div>
    </main>
  )
}

type GateState = { status: 'validating' } | { status: 'ok' } | { status: 'failed'; errors: ConfigErrorKey[] }

export function ConfigGate({ children }: { children: ReactNode }) {
  const result = getConfigResult()
  const [state, setState] = useState<GateState>(result.ok ? { status: 'validating' } : { status: 'failed', errors: result.errors })

  useEffect(() => {
    if (!result.ok) return
    let cancelled = false
    const deps = realProbeDeps(result.config)
    runNetworkChecks(result.config, deps).then((errors) => {
      if (!cancelled) setState(errors.length === 0 ? { status: 'ok' } : { status: 'failed', errors })
    })
    return () => {
      cancelled = true
    }
  }, [result])

  if (state.status === 'failed') return <ConfigErrorView errors={state.errors} />
  if (state.status === 'validating') return <ConfigValidating />
  return <>{children}</>
}
