import { useId, useState, type FormEvent } from 'react'
import { t } from '../i18n'
import { parseU64Id } from '../lib/u64'
import { navigate } from '../router/navigation'
import { paths } from '../router/routes'

/** "Verificar licencia": valida el id con parseU64Id y navega a /licencia/:id. No lee ni escribe la URL de otra forma. */
export function VerifyForm({ onDone }: { onDone?: () => void } = {}) {
  const id = useId()
  const [value, setValue] = useState('')
  const [invalid, setInvalid] = useState(false)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const parsed = parseU64Id(value.trim())
    if (parsed === null) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    setValue('')
    navigate(paths.license(parsed))
    onDone?.()
  }
  return (
    <form className="verifyform" role="search" aria-label={t('verify.form.label')} onSubmit={submit} data-testid="verify-form">
      <label htmlFor={id} className="verifyform__label">
        {t('verify.form.input')}
      </label>
      <input
        id={id}
        className="input verifyform__input"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? `${id}-err` : undefined}
        data-testid="verify-input"
      />
      <button type="submit" className="btn btn--secondary" data-testid="verify-submit">
        {t('verify.form.submit')}
      </button>
      {invalid ? (
        <p id={`${id}-err`} className="field__err" role="alert" data-testid="verify-error">
          {t('verify.form.invalid')}
        </p>
      ) : null}
    </form>
  )
}
