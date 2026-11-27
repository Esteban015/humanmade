import { mkdtempSync, copyFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadEnv } from 'vite'
import { DEPLOYED_CONTRACT_ID, DEPLOYED_SAC_ID } from './deployed'
import { getValidatedConfig, resetConfigCacheForTests } from '.'
import { TESTNET_PASSPHRASE } from './network'
import { runNetworkChecks } from './probes'
import { validateConfig } from './validate'

const good = {
  VITE_NETWORK_PASSPHRASE: TESTNET_PASSPHRASE,
  VITE_RPC_URL: 'https://soroban-testnet.stellar.org/',
  VITE_CONTRACT_ID: DEPLOYED_CONTRACT_ID,
  VITE_SAC_ID: DEPLOYED_SAC_ID,
}

describe('validateConfig (fail-closed, guia INC3 sec. 10.3)', () => {
  it('acepta la configuracion desplegada', () => {
    const r = validateConfig(good)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.config.contractId).toBe(DEPLOYED_CONTRACT_ID)
  })
  it('rechaza contract id vacio, con espacios, invalido o distinto del desplegado', () => {
    const other = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC' // valido pero no es el contrato
    for (const v of ['', ' ' + DEPLOYED_CONTRACT_ID, 'CABC', other]) {
      const r = validateConfig({ ...good, VITE_CONTRACT_ID: v })
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.errors).toContain('config.err.contract')
    }
  })
  it('rechaza SAC vacio o distinto del desplegado', () => {
    for (const v of ['', DEPLOYED_CONTRACT_ID]) {
      const r = validateConfig({ ...good, VITE_SAC_ID: v })
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.errors).toContain('config.err.sac')
    }
  })
  it('rechaza passphrase que no es testnet y RPC fuera de allowlist', () => {
    const p = validateConfig({ ...good, VITE_NETWORK_PASSPHRASE: 'Non-testnet network passphrase' })
    expect(p.ok === false && p.errors).toContain('config.err.passphrase')
    const r = validateConfig({ ...good, VITE_RPC_URL: 'https://evil.example/' })
    expect(r.ok === false && r.errors).toContain('config.err.rpc')
    expect(validateConfig({ ...good, VITE_RPC_URL: 'http://localhost:8000/' }).ok).toBe(false)
  })
  it('si faltan las VITE_* usa las constantes desplegadas (npm run dev sin archivo de entorno)', () => {
    const r = validateConfig({})
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.config.contractId).toBe(DEPLOYED_CONTRACT_ID)
      expect(r.config.sacId).toBe(DEPLOYED_SAC_ID)
      expect(r.config.rpcUrl).toBe('https://soroban-testnet.stellar.org/')
      expect(r.config.networkPassphrase).toBe(TESTNET_PASSPHRASE)
    }
  })
  it('VITE_* presentes y distintas siguen fallando (fail-closed), aunque las demas falten', () => {
    expect(validateConfig({ VITE_CONTRACT_ID: 'CABC' }).ok).toBe(false)
    expect(validateConfig({ VITE_RPC_URL: 'https://evil.example/' }).ok).toBe(false)
    expect(validateConfig({ VITE_NETWORK_PASSPHRASE: 'Non-testnet network passphrase' }).ok).toBe(false)
    expect(validateConfig({ VITE_SAC_ID: DEPLOYED_CONTRACT_ID }).ok).toBe(false)
  })
})

describe('getValidatedConfig: el URL no puede cambiar la config (guia sec. 11)', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    resetConfigCacheForTests()
  })
  it('?rpc=, ?contract=, ?network= y #contract= no tienen efecto', () => {
    vi.stubEnv('VITE_NETWORK_PASSPHRASE', TESTNET_PASSPHRASE)
    vi.stubEnv('VITE_RPC_URL', good.VITE_RPC_URL)
    vi.stubEnv('VITE_CONTRACT_ID', DEPLOYED_CONTRACT_ID)
    vi.stubEnv('VITE_SAC_ID', DEPLOYED_SAC_ID)
    vi.stubGlobal('location', {
      search: '?rpc=https://evil.example&contract=CAAA&network=public',
      hash: '#contract=CBBB',
      pathname: '/',
      href: 'https://app.test/?rpc=https://evil.example#contract=CBBB',
    })
    resetConfigCacheForTests()
    const c = getValidatedConfig()
    expect(c.rpcUrl).toBe('https://soroban-testnet.stellar.org/')
    expect(c.contractId).toBe(DEPLOYED_CONTRACT_ID)
    expect(c.networkPassphrase).toBe(TESTNET_PASSPHRASE)
  })
})

describe('Vite lee .env.example (passphrase con espacios y punto y coma)', () => {
  it('loadEnv entrega el valor exacto y la config valida', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hm-env-'))
    try {
      copyFileSync(join(process.cwd(), '.env.example'), join(dir, '.env'))
      const env = loadEnv('production', dir, 'VITE_')
      expect(env.VITE_NETWORK_PASSPHRASE).toBe('Test SDF Network ; September 2015')
      expect(env.VITE_RPC_URL).toBe('https://soroban-testnet.stellar.org/')
      expect(validateConfig(env).ok).toBe(true)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
  it('tambien con la linea terminada en CRLF o con comentarios intercalados', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hm-env-'))
    try {
      writeFileSync(join(dir, '.env'), '# c\r\nVITE_NETWORK_PASSPHRASE=Test SDF Network ; September 2015\r\nVITE_X=1\r\n')
      expect(loadEnv('production', dir, 'VITE_').VITE_NETWORK_PASSPHRASE).toBe('Test SDF Network ; September 2015')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('runNetworkChecks (dependencias inyectadas; MOCK, sin red)', () => {
  const cfg = { networkPassphrase: TESTNET_PASSPHRASE, rpcUrl: good.VITE_RPC_URL, contractId: DEPLOYED_CONTRACT_ID, sacId: DEPLOYED_SAC_ID }
  const okDeps = {
    getNetworkPassphrase: async () => TESTNET_PASSPHRASE,
    paymentToken: async () => DEPLOYED_SAC_ID,
    interfaceVersion: async () => 2,
  }
  it('sin errores si todo coincide', async () => {
    expect(await runNetworkChecks(cfg, okDeps)).toEqual([])
  })
  it('detecta red, token de pago e interfaz distintos', async () => {
    const errs = await runNetworkChecks(cfg, {
      getNetworkPassphrase: async () => 'otra',
      paymentToken: async () => DEPLOYED_CONTRACT_ID,
      interfaceVersion: async () => 3,
    })
    expect(errs).toEqual(['config.err.network', 'config.err.paymentToken', 'config.err.interface'])
  })
  it('RPC inalcanzable => bloqueo (fail-closed)', async () => {
    const errs = await runNetworkChecks(cfg, {
      ...okDeps,
      getNetworkPassphrase: async () => {
        throw new Error('down')
      },
    })
    expect(errs).toEqual(['config.err.unreachable'])
  })
})
