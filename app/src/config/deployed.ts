// Constantes publicas del despliegue en testnet (fuente: docs/deployment/CONTRACTS.md).
// La app no lee docs/ en runtime. Un redeploy exige editar estas constantes y VITE_* a la vez.
export const DEPLOYED_CONTRACT_ID = 'CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV'
export const DEPLOYED_SAC_ID = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC'
export const ALLOWED_RPC_URLS = ['https://soroban-testnet.stellar.org', 'https://soroban-testnet.stellar.org/'] as const
export const INTERFACE_VERSION = 2
