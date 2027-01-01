#!/bin/bash
# Sets up the house's own server on a fresh Debian (12, 13) or Ubuntu (24.04 or newer) machine, as root:
#   curl -fsSL https://akibaki123.github.io/crossroads/server/setup.sh | bash
# Everything comes from the system's own packages, and server.js and run.sh from beside this file. Running it again mends or renews it; what the houses remember stays. There is no password or key in it.
set -euo pipefail
FROM=${FROM:-https://akibaki123.github.io/crossroads/server}
say() { echo; echo ">>> $*"; }
main() {
  [ "$(id -u)" = 0 ] || { echo "Prvo ukucaj: sudo -i   pa opet ovu istu liniju."; exit 1; }
  command -v apt-get >/dev/null || { echo "Treba Debian ili Ubuntu."; exit 1; }
  say "1/4 Programi (minut ili dva)"
  export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a
  apt-get update -q >/dev/null
  apt-get install -y -q --no-install-recommends nodejs node-ws caddy curl ca-certificates unattended-upgrades >/dev/null
  node -e 'if (+process.versions.node.split(".")[0] < 18) { console.error("Sistem je prestar: uzmi Debian 12 ili 13, ili Ubuntu 24.04."); process.exit(1) }'
  say "2/4 Server"
  id igraonica >/dev/null 2>&1 || useradd --system --home-dir /opt/igraonica --shell /usr/sbin/nologin igraonica
  mkdir -p /opt/igraonica /var/lib/igraonica
  T=$(mktemp -d); for f in server.js run.sh; do curl -fsSL "$FROM/$f" -o "$T/$f"; done; node --check "$T/server.js"
  install -m 644 "$T/server.js" /opt/igraonica/server.js; install -m 755 "$T/run.sh" /opt/igraonica/run.sh; rm -rf "$T" /opt/igraonica/next.js /opt/igraonica/tried /opt/igraonica/bad.js
  chown -R igraonica: /opt/igraonica /var/lib/igraonica
  cat > /etc/systemd/system/igraonica.service <<U
[Unit]
Description=Igraonica
After=network-online.target
Wants=network-online.target
StartLimitIntervalSec=0
[Service]
User=igraonica
Environment=PORT=8080 DATA=/var/lib/igraonica UPDATE=$FROM/server.js NODE_PATH=/usr/share/nodejs:/usr/lib/nodejs
ExecStart=/opt/igraonica/run.sh
Restart=always
RestartSec=2
LimitNOFILE=8192
MemoryMax=400M
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
ReadWritePaths=/opt/igraonica /var/lib/igraonica
[Install]
WantedBy=multi-user.target
U
  say "3/4 Adresa"
  # the number the world sees: this machine's own, unless that is a private one
  IP=$(ip -4 route get 1.1.1.1 2>/dev/null | sed -n 's/.* src \([0-9.]*\).*/\1/p' | head -1)
  case "$IP" in ''|10.*|192.168.*|127.*|169.254.*|172.1[6-9].*|172.2[0-9].*|172.3[01].*|100.6[4-9].*|100.[7-9][0-9].*|100.1[01][0-9].*|100.12[0-7].*) IP=$(curl -4fsS --max-time 15 https://icanhazip.com | tr -d ' \n');; esac
  echo "$IP" | grep -Eq '^[0-9]{1,3}(\.[0-9]{1,3}){3}$' || { echo "Ne mogu da nađem broj (IP) ovog servera."; exit 1; }
  D=${IP//./-}; NAMES=${NAMES:-"$D.sslip.io $D.nip.io"}
  { for n in $NAMES; do printf '%s {\n\treverse_proxy 127.0.0.1:8080\n}\n' "$n"; done; } > /etc/caddy/Caddyfile
  if command -v ufw >/dev/null && ufw status | grep -q 'Status: active'; then ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; fi
  systemctl daemon-reload; systemctl enable -q igraonica caddy; systemctl restart igraonica caddy
  say "4/4 Čekam sertifikat (do dva minuta)"
  for _ in $(seq 24); do
    for n in $NAMES; do if curl -fsS --max-time 5 "https://$n/" 2>/dev/null | grep -q Igraonica; then echo; echo "GOTOVO. Pošalji Claudeu samo ovo:"; echo; echo "    $IP"; echo; exit 0; fi; done
    sleep 5
  done
  echo; echo "Server radi, ali adresa još nije spremna. Pošalji Claudeu $IP i ovo ispod:"; systemctl is-active igraonica caddy || true; journalctl -u caddy -n 200 --no-pager 2>/dev/null | grep -i error | tail -n 4 | cut -c1-300 || true; exit 1
}
main   # (everything in one function: a line cut off in the middle runs nothing)
