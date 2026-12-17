#!/bin/bash
# Check a running copy: ./test.sh https://... [tag]
B=$1; T=${2:-v0.3.1}; I=ferrite-x86_64.iso; G=https://github.com/Ferrite-Linux/ferrite/releases/download/$T
size() { curl -sIL $1 | tr -d '\r' | awk 'tolower($1)=="content-length:"{n=$2}END{print n}'; }
P0=$(size $G/$I.part0); P1=$(size $G/$I.part1)
code() { curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "$@"; }
echo "home        $(code $B/)"
echo "latest      $(code $B/$I)"
echo "unknown     $(code $B/nope)"
echo "no release  $(code $B/v9.9.9/$I)"
echo "past end    $(code -r 99999999999- $B/$T/$I)"
echo "POST        $(code -X POST $B/$T/$I)"
curl -sI $B/$T/$I | tr -d '\r' | grep -iE '^HTTP|length|disposition|ranges|etag'
E=$(curl -sI $B/$T/$I | tr -d '\r' | awk 'tolower($1)=="etag:"{print $2}')
echo "if-range ok/old: $(code -r 0-9 -H "If-Range: $E" $B/$T/$I) / $(curl -s -o /dev/null -m 10 -w '%{http_code}' -r 0-9 -H 'If-Range: "old"' $B/$T/$I)"
# the seam between the two parts, and the tail, against GitHub's own bytes
a=$( (curl -sL -r $((P0-1000))-$((P0-1)) $G/$I.part0; curl -sL -r 0-999 $G/$I.part1) | shasum -a 256)
b=$(curl -s -r $((P0-1000))-$((P0+999)) $B/$T/$I | shasum -a 256); [ "$a" = "$b" ] && echo "seam matches" || echo "SEAM DIFFERS"
L=1; while [ "$(curl -sIL -o /dev/null -w '%{http_code}' $G/$I.part$((L+1)))" = 200 ]; do L=$((L+1)); done
PL=$(size $G/$I.part$L)
a=$(curl -sL -r $((PL-5000))-$((PL-1)) $G/$I.part$L | shasum -a 256); b=$(curl -s -r -5000 $B/$T/$I | shasum -a 256); [ "$a" = "$b" ] && echo "tail matches" || echo "TAIL DIFFERS"
