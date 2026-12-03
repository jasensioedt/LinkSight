#!/usr/bin/env bash
# Actualiza la web de LinkSight en la máquina de Nginx (10.10.10.2) desde GitHub.
#
# Primera vez (como root):
#   git clone -b dev https://github.com/jasensioedt/LinkSight.git /root/ls
#
# Uso:
#   bash /root/ls/scripts/actualizar-web.sh              descarga y aplica la última versión de dev
#   bash /root/ls/scripts/actualizar-web.sh --forzar     vuelve a copiar aunque no haya cambios
#   bash /root/ls/scripts/actualizar-web.sh --restaurar  vuelve a la versión anterior
#
# Solo copia la web (api/index.php, assets/, index.html, README.md). No toca .env,
# el vídeo ni ningún otro fichero. Guarda UNA copia de seguridad (la versión anterior)
# en /root/linksight-backup; si no hay nada nuevo que instalar, no hace nada y la copia
# se conserva.
#
# Todo va dentro de main(): bash lo lee entero antes de ejecutarlo, así el git reset
# puede actualizar este mismo script sin romper la ejecución en curso.

main() {
  set -euo pipefail
  local repo web rama backup marca modo
  repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
  web="${LINKSIGHT_WEB:-/var/www/html}"
  rama="${LINKSIGHT_RAMA:-dev}"
  backup="${LINKSIGHT_BACKUP:-/root/linksight-backup}"
  marca="${LINKSIGHT_MARCA:-/root/.linksight-version}"
  modo="${1:-}"

  [ -d "$web" ] || { echo "No existe $web" >&2; exit 1; }

  if [ "$modo" = "--restaurar" ]; then
    [ -f "$backup/index.html" ] || { echo "No hay copia de seguridad en $backup" >&2; exit 1; }
    cp "$backup/index.html" "$web/index.html"
    cp -a "$backup/api/." "$web/api/"
    cp "$backup/app.js" "$web/assets/app.js"
    cp "$backup/VERSION" "$marca"
    recargar_php
    echo "Restaurada la versión anterior: $(cat "$marca")"
    exit 0
  fi

  echo "Descargando la rama $rama..."
  git -C "$repo" fetch -q origin "$rama"
  git -C "$repo" checkout -q "$rama" 2>/dev/null || git -C "$repo" checkout -q -b "$rama" "origin/$rama"
  git -C "$repo" reset -q --hard "origin/$rama"

  local nueva anterior
  nueva="$(git -C "$repo" log -1 --format='%h %s')"
  anterior="$(cat "$marca" 2>/dev/null || echo 'desconocida')"
  if [ "$nueva" = "$anterior" ] && [ "$modo" != "--forzar" ]; then
    echo "Ya tienes la última versión: $nueva"
    echo "No se ha copiado nada; la copia de seguridad no se ha tocado."
    exit 0
  fi

  echo "Guardando copia de seguridad de la versión actual en $backup..."
  rm -rf "$backup"
  mkdir -p "$backup"
  cp -a "$web/index.html" "$backup/" 2>/dev/null || true
  cp -a "$web/api" "$backup/" 2>/dev/null || mkdir -p "$backup/api"
  cp -a "$web/assets/app.js" "$backup/" 2>/dev/null || true
  echo "$anterior" > "$backup/VERSION"

  echo "Copiando la web a $web..."
  mkdir -p "$web/api" "$web/assets"
  cp "$repo/web/api/index.php" "$web/api/index.php"
  cp "$repo"/web/assets/* "$web/assets/"
  cp "$repo/web/index.html" "$repo/web/README.md" "$web/"
  chown -R www-data:www-data "$web/api" "$web/assets" "$web/index.html" "$web/README.md" 2>/dev/null || true

  echo "$nueva" > "$marca"
  recargar_php
  echo "Instalada: $nueva"
  echo "Anterior (en copia de seguridad): $anterior"
  echo "Recarga la web con Ctrl+F5."
}

recargar_php() {
  systemctl reload 'php*-fpm.service' 2>/dev/null || true
}

main "$@"
