import { sdkSmoke } from './sdk-smoke'

export default function App() {
  return (
    <main className="page">
      <h1>HumanMade — Testnet</h1>
      <p role="note" className="notice">
        Aviso: esta aplicación funciona solo en la red de pruebas (testnet) de Stellar. Sin valor real. Sin
        funcionalidades todavía (placeholder de bootstrap).
      </p>
      <p hidden data-smoke={JSON.stringify(sdkSmoke)} />
    </main>
  )
}
