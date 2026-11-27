// Fixture REAL: simulateTransaction de get_license(999999) en testnet (solo lectura). error: "HostError: Error(Contract, #2)".
// Eventos de diagnostico en base64 XDR; el contrato HumanMade emite error #2 (LicenseNotFound).
export const GET_LICENSE_999999_ERROR = "HostError: Error(Contract, #2)"
export const GET_LICENSE_999999_EVENTS_B64: string[] = [
  "AAAAAAAAAAAAAAAAAAAAAgAAAAAAAAADAAAADwAAAAdmbl9jYWxsAAAAAA0AAAAgv9idHIu1CKFXCeweOjA1eV5w8f9gRvaHD2fiNaTvjVcAAAAPAAAAC2dldF9saWNlbnNlAAAAAAUAAAAAAA9CPw==",
  "AAAAAAAAAAAAAAABv9idHIu1CKFXCeweOjA1eV5w8f9gRvaHD2fiNaTvjVcAAAACAAAAAAAAAAIAAAAPAAAABWVycm9yAAAAAAAAAgAAAAAAAAACAAAADgAAADZlc2NhbGF0aW5nIE9rKFNjRXJyb3JUeXBlOjpDb250cmFjdCkgZnJhbWUtZXhpdCB0byBFcnIAAA=="
]
