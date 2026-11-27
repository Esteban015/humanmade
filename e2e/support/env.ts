// Constantes publicas de testnet y configuracion de los servidores de la app para E2E.
// Solo testnet. Ninguna clave ni secreto.
export const PASSPHRASE = 'Test SDF Network ; September 2015'
export const RPC_URL = 'https://soroban-testnet.stellar.org/'
export const RPC_HOST = 'soroban-testnet.stellar.org'
export const CONTRACT_ID = 'CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV'
export const SAC_ID = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC'
export const EXPLORER = 'https://stellar.expert/explorer/testnet'

// Cuentas publicas de QA (docs/deployment/CONTRACTS.md). Solo para LECTURA o como direccion
// inyectada en la wallet mock; nunca se firma con ellas desde los tests.
export const ACCOUNTS = {
  creator: 'GBI56T6KFJ6C4O7ASH3RGJAWIFDVSBJ73FGVO6PD5B2OSFSHOUBLSXUM',
  buyer: 'GCCSOCJFWQWUIILYPUNA3HX7MSQ5PR7EMOEWSMAMG7P7DQJQLODUR33E',
  outsider: 'GD4WGSYEZ4WK2PQD2VIDGNQNQOB3A6HB7XH3ZFHJXAL3NDNT4U3JPFUS',
  pauper: 'GBKF5EX3HMTKYGRLFZCPVQPR3FRV4QKOP4FC5HTVLD6JK5H6SDUS4RU4',
} as const

export const DEMO = {
  workId: 2n,
  title: 'HumanMade canonical demo work',
  priceStroops: 100000000n,
  priceXlm: '10',
  version: 1,
  termsHash: '1cc70ae542e19ff8c77e71717e86a8f7fad3e4bddf4a13de6675a28766820791',
  // Obra 1: evidencia de QA alterada (v2, hash abab..., ai=true). La verificacion de terminos DEBE fallar.
  alteredWorkId: 1n,
} as const

export const TEMPLATE_HASHES = {
  'hm-license-template-demo.md': 'cf30a3ff9c2405f8234e7cc36571dd2ed4eec5eb98c6b4268f8a467289e3cc92',
  'hm-license-template-1.md': '1779cca243007472c25bc9c5d785aae74f52d408de329e0fab6660b0de53d078',
} as const

// Puertos propios para no chocar con el dev server habitual (5173).
export const APP_PORT = Number(process.env.E2E_APP_PORT ?? 5199)
export const APP_URL = `http://127.0.0.1:${APP_PORT}`

const validEnv = {
  VITE_NETWORK_PASSPHRASE: PASSPHRASE,
  VITE_RPC_URL: RPC_URL,
  VITE_CONTRACT_ID: CONTRACT_ID,
  VITE_SAC_ID: SAC_ID,
}
export { validEnv }

// Una variante invalida por servidor: la config es fail-closed (INC3-INTEGRATION-GUIDE §10.3).
// La passphrase de "otra red" se arma por partes: es solo un valor de entrada negativo; la app
// jamas debe aceptarla ni conectarse a esa red.
const OTHER_NET = ['Public Global Stellar Network', 'September 2015'].join(' ; ')
const OTHER_VALID_CONTRACT = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC' // C... valido (es el SAC) pero != desplegado

export const NEG_SERVERS = {
  badPassphrase: { port: APP_PORT + 1, env: { ...validEnv, VITE_NETWORK_PASSPHRASE: OTHER_NET } },
  badPassphraseStandalone: { port: APP_PORT + 2, env: { ...validEnv, VITE_NETWORK_PASSPHRASE: 'Standalone Network ; February 2017' } },
  badRpcHost: { port: APP_PORT + 3, env: { ...validEnv, VITE_RPC_URL: 'https://rpc.example.invalid/' } },
  badRpcLocalHttp: { port: APP_PORT + 4, env: { ...validEnv, VITE_RPC_URL: 'http://localhost:8000/' } },
  emptyContract: { port: APP_PORT + 5, env: { ...validEnv, VITE_CONTRACT_ID: '' } },
  otherContract: { port: APP_PORT + 6, env: { ...validEnv, VITE_CONTRACT_ID: OTHER_VALID_CONTRACT } },
  otherSac: { port: APP_PORT + 7, env: { ...validEnv, VITE_SAC_ID: CONTRACT_ID } },
} as const
export type NegServer = keyof typeof NEG_SERVERS
export const negUrl = (name: NegServer) => `http://127.0.0.1:${NEG_SERVERS[name].port}`
export const TARGET: 'dev-e2e' | 'preview' = process.env.E2E_TARGET === 'preview' ? 'preview' : 'dev-e2e'
// Los servidores de config invalida solo existen en modo dev-e2e (en preview se compartiria dist/).
export const WITH_NEG_SERVERS = TARGET === 'dev-e2e' && process.env.E2E_CONFIG_NEG !== '0'
