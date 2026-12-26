#!/bin/bash
# bots.sh <type> <graines...> : plusieurs vraies parties de suite
k=$1; shift; for s in "$@"; do UQ=${UQ:-8} timeout 200 python3 bot2.py $k rnd 2 $s 190; done
