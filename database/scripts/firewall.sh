#!/usr/bin/env bash
# Firewall del CT de MariaDB: el puerto 3306 solo acepta conexiones de las IPs indicadas.
# Solo toca el tráfico al 3306 (cadena propia LINKSIGHT_DB); SSH y el resto no cambian.
# Ejecutar EN el CT de MariaDB como root.
#
#   firewall.sh            muestra el estado y las conexiones actuales al 3306
#   firewall.sh --apply    aplica las reglas (aborta si hay conexiones de IPs no permitidas)
#   firewall.sh --apply --force   aplica aunque haya conexiones de otras IPs
#   firewall.sh --remove   quita las reglas (vuelta atrás)
#
# DB_ALLOWED_IPS  IPs permitidas, separadas por espacios
#                 (por defecto: web 10.10.10.2, escáner 10.10.10.6, backup 10.10.10.10)
set -euo pipefail

: "${DB_ALLOWED_IPS:=10.10.10.2 10.10.10.6 10.10.10.10}"
: "${DB_PORT:=3306}"
CHAIN=LINKSIGHT_DB

log() { printf '[%s] %s\n' "$(date '+%F %T')" "$*"; }
die() { log "ERROR: $*" >&2; exit 1; }
[ "$(id -u)" = 0 ] || die "Ejecútalo como root."
command -v iptables >/dev/null || die "Falta iptables: apt install -y iptables"
for ip in $DB_ALLOWED_IPS; do
  [[ "$ip" =~ ^[0-9]{1,3}(\.[0-9]{1,3}){3}(/[0-9]{1,2})?$ ]] || die "IP no válida en DB_ALLOWED_IPS: '$ip'"
done

current_sources() {
  # IPs remotas con conexión establecida al puerto de MariaDB ahora mismo
  ss -Htn state established "( sport = :$DB_PORT )" 2>/dev/null \
    | awk '{print $NF}' | sed -E 's/^\[?(::ffff:)?//; s/\]?:[0-9]+$//' | sort -u
}

allowed() {
  local src=$1 ip
  [[ "$src" == 127.* || "$src" == "::1" ]] && return 0
  for ip in $DB_ALLOWED_IPS; do [ "$src" = "${ip%/32}" ] && return 0; done
  return 1
}

status() {
  if iptables -nL "$CHAIN" >/dev/null 2>&1; then
    log "Reglas activas:"; iptables -nvL "$CHAIN"
  else
    log "No hay reglas de LinkSight para el puerto $DB_PORT."
  fi
  log "Conexiones actuales al $DB_PORT:"
  local s; for s in $(current_sources); do
    if allowed "$s"; then echo "  $s  (permitida)"; else echo "  $s  (NO está en DB_ALLOWED_IPS)"; fi
  done
}

remove() {
  while iptables -C INPUT -p tcp --dport "$DB_PORT" -j "$CHAIN" 2>/dev/null; do
    iptables -D INPUT -p tcp --dport "$DB_PORT" -j "$CHAIN"
  done
  if iptables -nL "$CHAIN" >/dev/null 2>&1; then iptables -F "$CHAIN"; iptables -X "$CHAIN"; fi
  log "Reglas eliminadas: el puerto $DB_PORT vuelve a estar como antes."
}

apply() {
  local force=${1:-} bad=() s ip
  for s in $(current_sources); do allowed "$s" || bad+=("$s"); done
  if [ "${#bad[@]}" -gt 0 ] && [ "$force" != "--force" ]; then
    die "Hay conexiones activas desde IPs que se bloquearían: ${bad[*]}
Añádelas a DB_ALLOWED_IPS si son legítimas (p. ej. DB_ALLOWED_IPS=\"$DB_ALLOWED_IPS ${bad[*]}\")
o usa --force si sabes que no hacen falta."
  fi
  # La cadena se construye completa y luego se engancha: no hay ningún momento con el 3306 cerrado a la web.
  iptables -N "$CHAIN" 2>/dev/null || iptables -F "$CHAIN"
  iptables -A "$CHAIN" -i lo -j ACCEPT
  for ip in $DB_ALLOWED_IPS; do iptables -A "$CHAIN" -s "$ip" -j ACCEPT; done
  iptables -A "$CHAIN" -m limit --limit 6/min -j LOG --log-prefix "linksight-db-drop: "
  iptables -A "$CHAIN" -j DROP
  iptables -C INPUT -p tcp --dport "$DB_PORT" -j "$CHAIN" 2>/dev/null \
    || iptables -I INPUT 1 -p tcp --dport "$DB_PORT" -j "$CHAIN"
  log "Puerto $DB_PORT limitado a: $DB_ALLOWED_IPS (y localhost)."
  if command -v netfilter-persistent >/dev/null; then
    log "Para que sobreviva a reinicios:  netfilter-persistent save"
  else
    log "Para que sobreviva a reinicios:  apt install -y iptables-persistent && netfilter-persistent save"
  fi
  log "Vuelta atrás:  bash $0 --remove"
}

case "${1:-}" in
  "")       status ;;
  --apply)  apply "${2:-}"; status ;;
  --remove) remove ;;
  *)        die "Opción desconocida: $1" ;;
esac
