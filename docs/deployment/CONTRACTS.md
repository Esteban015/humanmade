# Contratos en Stellar Testnet

Fuente completa: `testnet-evidence.json`. Solo testnet. Deploy del 2026-11-27 (UTC).

| Elemento | Valor |
|---|---|
| Red | Test SDF Network ; September 2015 (RPC https://soroban-testnet.stellar.org/) |
| LicenseRegistry (contract id) | CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV |
| WASM hash (sha256) | 5ca0cdbf9d2180b992fdc42e2f70dc0d532778813680105e144b62d0528300f0 |
| SAC XLM nativo (payment_token) | CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC |
| Tx upload (ledger 5950753) | 2fa60fc9017e9c0aedafeed7df5a102c1c6af95fdc13a837fa1980f17a40d813 |
| Tx deploy (ledger 5950754) | cb6f7dcd8f6770dd73db0c1655c4ea8d2ee02cddbcc1f75d0cf1af972c25e3c3 |
| Tx purchase (ledger 5950795) | 5b3d3175e5b879c12b1f635164c31a7ff90c9e4d479b3b789cb5fb0a981c0b06 |
| work_id / license_id demo | 1 / 1 |
| Explorer contrato | https://stellar.expert/explorer/testnet/contract/CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV |

Cuentas (claves publicas; las identidades `humanmade-*` viven en el CLI de Stellar fuera del repo):

| Alias | Direccion | Rol |
|---|---|---|
| humanmade-deployer | GBPOS5OMTV6ZY4F65Z2GEJY7UZT6TUMLTRBHPG2LCXB4KYHLRLRTJ74C | deploy |
| humanmade-creator | GBI56T6KFJ6C4O7ASH3RGJAWIFDVSBJ73FGVO6PD5B2OSFSHOUBLSXUM | creador / owner de la obra 1 |
| humanmade-buyer | GCCSOCJFWQWUIILYPUNA3HX7MSQ5PR7EMOEWSMAMG7P7DQJQLODUR33E | compro la licencia 1 |
| humanmade-outsider | GD4WGSYEZ4WK2PQD2VIDGNQNQOB3A6HB7XH3ZFHJXAL3NDNT4U3JPFUS | terceros / negativos QA (10 000 XLM) |
| humanmade-pauper | GBKF5EX3HMTKYGRLFZCPVQPR3FRV4QKOP4FC5HTVLD6JK5H6SDUS4RU4 | fondos insuficientes (39 999 900 stroops = 3.99999 XLM, menos que el precio de 10 XLM) |

## Obra demo canonica para Inc 3

Obra **2** (limpia, sin comprar): usar esta en la demo. La obra 1 es evidencia de test alterada por el incidente QA-D-01 (v2, hash `abab...`, ai=true) y no sirve para la demo.

| Campo | Valor |
|---|---|
| work_id | 2 |
| owner | GBI56T6KFJ6C4O7ASH3RGJAWIFDVSBJ73FGVO6PD5B2OSFSHOUBLSXUM (humanmade-creator) |
| content_hash | d9b819e991839d02e3899e6b3e0d9e8a2d90c91f2b259cc5d0e0b103f9a47e2c |
| terms v1 hash | 1cc70ae542e19ff8c77e71717e86a8f7fad3e4bddf4a13de6675a28766820791 |
| terms file | docs/deployment/demo-terms-work-2-v1.json |
| precio | 100000000 stroops (10 XLM), ai_training_allowed=false, rights=true |
| register_work | 7ad0e398db4c9f626abeaf51cebbf89b4408372c3ae2390fe5a5a4eb63582aad (ledger 5951894) |
| declare_consent | d78939ec294d2aff2c0c82287078849db1c01c6d44e4749824c16dbc470f7f79 (ledger 5951895) |
| publish_terms | 7a969fe3eb1cd826230e7cf6bce6f9c4ffbaf2bcd8c4712c8b23cc0a9596f6a3 (ledger 5951896) |
