#!/usr/bin/env bash
# Crea (si faltan) identidades testnet y las fondea con Friendbot. Nunca muestra secretos.
source "$(dirname "$0")/_common.sh"
require_testnet
for a in $ALIASES; do
  if stellar keys address "$a" >/dev/null 2>&1; then echo "existe: $a"; else
    stellar keys generate "$a" --network "$NET" --fund && echo "creada y fondeada: $a"
  fi
  echo "  $a = $(addr "$a")"
done
# humanmade-pauper: Friendbot da 10000 XLM; se envian 9996 XLM (99_960_000_000 stroops) a deployer
# para dejarla con ~4 XLM (< precio 10 XLM, suficiente para fee+reserva). Solo si aun tiene > 100 XLM.
bal=$(stellar contract invoke --id "$(stellar contract id asset --asset native --network $NET)" --network "$NET" --source humanmade-deployer --send=no -- balance --id "$(addr humanmade-pauper)" | tr -d '"')
echo "pauper balance SAC (stroops): $bal"
if [ "${#bal}" -gt 10 ]; then
  stellar tx new payment --source-account humanmade-pauper --destination "$(addr humanmade-deployer)" --asset native --amount 99960000000 --network "$NET"
  echo "pauper reducida"
fi
