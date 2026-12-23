#!/bin/zsh
# rueda.sh calidad imagen|sonido procesos [más opciones]: reparte los cortes y espera a que acaben
cd ${0:A:h}/..; mkdir -p trailer/montaje; C=$1; Q=$2; N=$3; shift 3; for p in $(seq 0 $((N-1))); do node trailer/rueda.mjs $C $Q --p $p/$N $@ > trailer/montaje/_$C$Q$p.log 2>&1 & done; wait; cat trailer/montaje/_$C$Q?.log | grep -E "MAL|FALTA" ; grep -hc "fot\.\|pico" trailer/montaje/_$C$Q?.log | paste -sd+ - | bc
