#!/usr/bin/env bash
# Copia de seguridad de LinkSight. Se ejecuta en el CT de backups (10.10.10.10) desde cron.
# Sustituye a /root/backups.sh (docs/backups/backups-rclone.md) con estas mejoras:
#   - La contraseña no va en la línea de comandos: se lee de BACKUP_CNF (chmod 600).
#   - Solo vuelca la base linksight (no la base mysql con los hashes de todas las cuentas).
#   - Un volcado comprimido por día, con retención; ya no se sobrescribe la única copia.
#   - Comprueba que el volcado está completo antes de subir nada.
#   - Ficheros solo legibles por root.
#   - Cifrado opcional en MEGA con un remoto "crypt" de rclone (RCLONE_REMOTE).
#
# Variables (todas opcionales):
#   BACKUP_CNF      fichero con las credenciales de MariaDB   (def. /root/.my.cnf)
#   BACKUP_DIR      carpeta local                             (def. /root/backup_linksight)
#   DB_NAME         base a volcar                             (def. linksight)
#   RETENTION_DAYS  días de volcados que se conservan          (def. 14)
#   WEB_SRC         origen rsync de la web, vacío = no copiar (def. root@10.10.10.2:/var/www/html/)
#   RCLONE_REMOTE   destino rclone, vacío = no subir          (def. mega:CopiasDatos)
#                   Recomendado: un remoto crypt de rclone, p. ej. megacifrado:
#   LOG_FILE        log que vigila el aviso de Discord        (def. /var/log/backups.log)
#                   Al lanzarlo a mano desde una terminal, la salida se ve y además se añade
#                   a LOG_FILE. Desde cron (salida ya redirigida) no se toca, para no duplicar.
set -euo pipefail
umask 077

LOG_FILE=${LOG_FILE-/var/log/backups.log}
if [ -t 1 ] && [ -n "$LOG_FILE" ]; then
  exec > >(tee -a "$LOG_FILE") 2>&1
fi

: "${BACKUP_CNF:=/root/.my.cnf}"
: "${BACKUP_DIR:=/root/backup_linksight}"
: "${DB_NAME:=linksight}"
: "${RETENTION_DAYS:=14}"
# Sin ":" a propósito: definidas pero vacías desactivan ese paso.
WEB_SRC=${WEB_SRC-root@10.10.10.2:/var/www/html/}
RCLONE_REMOTE=${RCLONE_REMOTE-mega:CopiasDatos}

log() { printf '[%s] %s\n' "$(date '+%F %T')" "$*"; }
die() { log "ERROR: $*" >&2; exit 1; }

[ -r "$BACKUP_CNF" ] || die "No encuentro $BACKUP_CNF (credenciales de MariaDB: [client] host, user y password, con chmod 600)."
perm=$(stat -c '%a' "$BACKUP_CNF"); [[ "$perm" =~ ^[46]00$ ]] || die "$BACKUP_CNF tiene permisos $perm: ejecuta chmod 600 $BACKUP_CNF"
[[ "$DB_NAME" =~ ^[A-Za-z0-9_]+$ ]] || die "DB_NAME no válido: '$DB_NAME'"
[[ "$RETENTION_DAYS" =~ ^[0-9]+$ ]] || die "RETENTION_DAYS no válido: '$RETENTION_DAYS'"
if command -v mariadb-dump >/dev/null; then DUMP=mariadb-dump; else DUMP=mysqldump; fi

mkdir -p "$BACKUP_DIR/db" "$BACKUP_DIR/web"
chmod 700 "$BACKUP_DIR" "$BACKUP_DIR/db"

# 1. Volcado (a un fichero temporal: si falla, no queda un .sql.gz a medias con nombre bueno)
out="$BACKUP_DIR/db/${DB_NAME}_$(date +%F_%H%M).sql.gz"
tmp="$out.part"
trap 'rm -f "$tmp"' EXIT
log "Volcando $DB_NAME ..."
"$DUMP" --defaults-extra-file="$BACKUP_CNF" --single-transaction --no-tablespaces \
        --routines --events --triggers --databases "$DB_NAME" | gzip -9 > "$tmp"
# mysqldump escribe esta línea al final solo si ha terminado bien
gzip -dc "$tmp" | tail -n 1 | grep -q '^-- Dump completed' || die "El volcado está incompleto; no se sube nada."
mv "$tmp" "$out"
log "OK $(basename "$out") ($(du -h "$out" | cut -f1))"

# 2. Retención local (rclone sync replica lo mismo en el destino)
find "$BACKUP_DIR/db" -maxdepth 1 -name "${DB_NAME}_*.sql.gz" -mtime +"$RETENTION_DAYS" -print -delete \
  | sed 's/^/  borrado por antigüedad: /'

# 3. Ficheros de la web
if [ -n "$WEB_SRC" ]; then
  log "Copiando la web desde $WEB_SRC ..."
  rsync -a --delete "$WEB_SRC" "$BACKUP_DIR/web/"
fi

# 4. Subida
if [ -n "$RCLONE_REMOTE" ]; then
  log "Subiendo a $RCLONE_REMOTE ..."
  rclone sync "$BACKUP_DIR/" "$RCLONE_REMOTE"
fi
log "Copia terminada."
