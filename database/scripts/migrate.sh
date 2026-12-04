#!/usr/bin/env bash
# Aplica las migraciones pendientes de db/migrations/*.sql, en orden, una sola vez cada una,
# y deja al usuario de la aplicación con privilegios mínimos (tabla a tabla).
#
#   migrate.sh                     aplica lo pendiente
#   migrate.sh --status            lista aplicadas / pendientes
#   migrate.sh --baseline VERSION  marca como aplicadas (sin ejecutarlas) todas hasta VERSION.
#                                  Úsalo UNA vez si la BD ya existía antes de este sistema:
#                                  p. ej.  --baseline 002_profile_drafts_demo
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

MIGRATIONS_DIR="${MIGRATIONS_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../migrations" && pwd)}"
DB="$MYSQL_DATABASE"
MODE="run"; BASELINE=""
case "${1:-}" in
  --status)   MODE="status" ;;
  --baseline) MODE="baseline"; BASELINE="${2:?Indica la versión, p. ej. 002_profile_drafts_demo}" ;;
  "")         ;;
  *)          die "Opción desconocida: $1" ;;
esac

wait_for_db
sql -e "CREATE DATABASE IF NOT EXISTS \`$DB\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
sql "$DB" -e "CREATE TABLE IF NOT EXISTS schema_migraciones (
  version     VARCHAR(100) NOT NULL,
  checksum    CHAR(64)     NOT NULL,
  aplicada_en DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"

shopt -s nullglob
files=("$MIGRATIONS_DIR"/*.sql)
[ "${#files[@]}" -gt 0 ] || die "No hay migraciones en $MIGRATIONS_DIR"

n_applied=$(sql -N -B "$DB" -e "SELECT COUNT(*) FROM schema_migraciones")
has_roles=$(sql -N -B -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$DB' AND table_name='roles'")
if [ "$MODE" = "run" ] && [ "$n_applied" = 0 ] && [ "$has_roles" != 0 ]; then
  die "La base '$DB' ya tiene tablas pero no hay historial de migraciones.
Si ya contiene 001 y 002, ejecuta una vez:  migrate.sh --baseline 002_profile_drafts_demo"
fi

pending=0
for f in "${files[@]}"; do
  version="$(basename "$f" .sql)"
  checksum="$(sha256sum "$f" | cut -d' ' -f1)"
  old="$(sql -N -B "$DB" -e "SELECT checksum FROM schema_migraciones WHERE version='$version'")"

  if [ -n "$old" ]; then
    [ "$old" = "$checksum" ] || die "La migración $version ya estaba aplicada pero el fichero ha cambiado. No se editan migraciones antiguas: crea una nueva."
    [ "$MODE" = "status" ] && log "aplicada   $version"
    continue
  fi

  case "$MODE" in
    status)   log "PENDIENTE  $version"; pending=$((pending+1)) ;;
    baseline) [[ "$version" > "$BASELINE" ]] && continue
              sql "$DB" -e "INSERT INTO schema_migraciones (version, checksum) VALUES ('$version','$checksum')"
              log "marcada como aplicada: $version" ;;
    run)      log "aplicando $version ..."
              sql "$DB" < "$f" || die "Falló $version. MySQL no revierte DDL: revisa el estado a mano antes de reintentar."
              sql "$DB" -e "INSERT INTO schema_migraciones (version, checksum) VALUES ('$version','$checksum')"
              log "OK $version"; pending=$((pending+1)) ;;
  esac
done

if [ "$MODE" = "run" ]; then
  # Mínimo privilegio: permisos tabla a tabla, solo lo que usa web/api/index.php.
  # Si añades una tabla o la API empieza a usar otra operación, añádela aquí.
  # Sin acceso a: schema_migraciones, UPDATE/DELETE en auditoria, escritura en catálogos
  # (roles, modulos, tipos_vulnerabilidad) ni en lo que escribe el escáner (hallazgos, informes, dependencias).
  APP_GRANTS=(
    "SELECT                         roles"
    "SELECT, INSERT, UPDATE         usuarios"
    "SELECT, INSERT, UPDATE         preferencias"
    "SELECT, INSERT, UPDATE, DELETE sesiones"
    "SELECT, INSERT                 objetivos"
    "SELECT, INSERT                 autorizaciones"
    "SELECT, INSERT, UPDATE         analisis"
    "SELECT                         modulos"
    "SELECT, INSERT                 analisis_modulos"
    "SELECT                         tipos_vulnerabilidad"
    "SELECT                         hallazgos"
    "SELECT                         dependencias"
    "SELECT                         informes"
    "INSERT                         auditoria"
    "SELECT, INSERT, UPDATE, DELETE borradores_analisis"
    "SELECT, INSERT, UPDATE, DELETE informes_demo"
    "SELECT                         v_perfil_estadisticas"
  )
  if [ -n "${MYSQL_USER:-}" ]; then
    check_ident "$MYSQL_USER"
    exists=$(sql -N -B -e "SELECT COUNT(*) FROM mysql.user WHERE User='$MYSQL_USER' AND Host='$MYSQL_APP_HOST'")
    [ "$exists" != 0 ] || die "No existe el usuario '$MYSQL_USER'@'$MYSQL_APP_HOST'. Créalo primero (ver web/README.md) o ajusta MYSQL_APP_HOST."
    # Antes de quitar nada, comprueba que existen todas las tablas: si faltara una, el GRANT fallaría
    # después del REVOKE y la web se quedaría sin acceso.
    for g in "${APP_GRANTS[@]}"; do
      table="${g##* }"; check_ident "$table"
      [ "$(sql -N -B -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$DB' AND table_name='$table'")" != 0 ] \
        || die "No existe la tabla o vista '$DB.$table'; no se han cambiado los permisos de '$MYSQL_USER'."
    done
    # Todo en una sola llamada para que la app no se quede sin permisos entre el REVOKE y los GRANT.
    grants="REVOKE ALL PRIVILEGES, GRANT OPTION FROM '$MYSQL_USER'@'$MYSQL_APP_HOST';"
    for g in "${APP_GRANTS[@]}"; do
      table="${g##* }"; privs="${g% *}"; privs="${privs%"${privs##*[! ]}"}"
      grants+=" GRANT $privs ON \`$DB\`.\`$table\` TO '$MYSQL_USER'@'$MYSQL_APP_HOST';"
    done
    sql -e "$grants" || die "No se pudieron aplicar los permisos de '$MYSQL_USER'. Revísalos con: SHOW GRANTS FOR '$MYSQL_USER'@'$MYSQL_APP_HOST'"
    log "Privilegios de '$MYSQL_USER'@'$MYSQL_APP_HOST': por tabla (${#APP_GRANTS[@]} objetos), ver APP_GRANTS en migrate.sh"
  fi
  log "Migraciones terminadas ($pending nuevas)."
fi
