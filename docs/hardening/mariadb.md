# Securización de la base de datos (MariaDB)

Guía para aplicar en producción las medidas de seguridad de la base de datos de LinkSight **sin cortar el servicio**.
Cada paso es independiente, se puede aplicar por separado y tiene su **comprobación** y su **vuelta atrás**.
Hazlos en orden y comprueba que la web funciona (iniciar sesión, panel, crear un análisis) antes de pasar al siguiente.

| Paso | Qué protege | Dónde | Riesgo de corte |
|---|---|---|---|
| 0. Copia previa | Poder volver atrás | CT backups | Ninguno |
| 1. Permisos mínimos de la app y vistas `INVOKER` | Limita el daño de una inyección SQL o de credenciales robadas | CT MariaDB | Muy bajo (probado) |
| 2. Limpieza de cuentas | Cuentas anónimas y `root` remoto | CT MariaDB | Ninguno |
| 3. Configuración endurecida | `LOAD DATA LOCAL`, contraseñas débiles, auditoría | CT MariaDB | Muy bajo |
| 4. Firewall del puerto 3306 | Nadie más que web, escáner y backup llega a MariaDB | CT MariaDB | Bajo (el script aborta si fuera a cortar algo) |
| 5. TLS | Credenciales y datos viajan cifrados por la red | MariaDB + web + escáner + backup | Medio: hazlo por fases |
| 6. Backups seguros | Contraseña en `ps`, base `mysql` en MEGA sin cifrar, una única copia | CT backups | Bajo |
| 7. (Opcional) Cifrado en reposo | Robo del disco o de los ficheros de datos | CT MariaDB | Medio |

Los scripts de `database/` se ejecutan desde una copia del repositorio (rama `dev`) en el CT de MariaDB:

```sh
# primera vez, como root en el CT de MariaDB
git clone -b dev https://github.com/jasensioedt/LinkSight.git /root/ls
# las siguientes veces
git -C /root/ls pull
```

En esta guía, `cd /root/ls/database` sustituye a `cd Web/linksight/database`.

---

## 0. Copia previa

Antes de empezar, lanza una copia a mano desde el CT de backups (`/root/backups.sh`) y comprueba que el fichero tiene contenido.

---

## 1. Permisos mínimos de la app y vistas `INVOKER`

Hasta ahora `linksight_app` tenía `SELECT, INSERT, UPDATE, DELETE` sobre **toda** la base. Ahora `migrate.sh` le da solo lo que usa la API, tabla a tabla (lista `APP_GRANTS` del script):

- No puede leer ni tocar `schema_migraciones`.
- Sobre `auditoria` solo puede hacer `INSERT` (ni leer, ni modificar, ni borrar).
- No puede escribir en los catálogos (`roles`, `modulos`, `tipos_vulnerabilidad`) ni en lo que genera el escáner (`hallazgos`, `informes`, `dependencias`).
- No puede hacer `DROP`, `ALTER` ni leer la base `mysql`.

La migración `005_vistas_invoker.sql` cambia las vistas a `SQL SECURITY INVOKER`: quien consulta una vista ya no lo hace con los permisos de `root`, sino con los suyos.

```sh
cd /root/ls/database
bash scripts/migrate.sh --status      # debe salir PENDIENTE 005_vistas_invoker
bash scripts/migrate.sh
```

El script comprueba antes que el usuario y todas las tablas existen; si falta algo, se detiene **sin tocar** los permisos actuales.

Si `--status` o la ejecución dicen *«La base 'linksight' ya tiene tablas pero no hay historial de migraciones»* (base creada a mano), no se ha tocado nada.
Marca como ya aplicadas las migraciones hasta la 004 y vuelve a lanzarlo:

```sh
bash scripts/migrate.sh --baseline 004_escaner_perfil
bash scripts/migrate.sh            # aplica solo la 005 y los permisos
```

**Comprobación**

```sql
SHOW GRANTS FOR 'linksight_app'@'10.10.10.2';   -- una línea por tabla, ninguna con linksight.*
SELECT table_name, security_type FROM information_schema.views WHERE table_schema='linksight';  -- todas INVOKER
```

Entra en la web y recorre panel, historial, nuevo análisis, informe, borradores, ajustes y perfil.
Si algo falla con un error 500, el log de PHP en `10.10.10.2` (`journalctl -u 'php*-fpm' -n 50` o `/var/log/nginx/error.log`) dirá `command denied ... for table 'X'`.

**Vuelta atrás**

```sql
GRANT SELECT, INSERT, UPDATE, DELETE ON linksight.* TO 'linksight_app'@'10.10.10.2';
```

(Las vistas `INVOKER` no hace falta revertirlas: con los permisos amplios también funcionan.)

---

## 2. Limpieza de cuentas

```sql
-- No debe devolver filas: cuentas anónimas o root accesible desde otra máquina
SELECT user, host FROM mysql.user
WHERE user = '' OR (user = 'root' AND host NOT IN ('localhost','127.0.0.1','::1'));
```

Si aparece alguna, `mariadb-secure-installation` las elimina (contesta *Y* a quitar usuarios anónimos, root remoto y la base `test`; a *Switch to unix_socket authentication* puedes contestar *n* si ya entras con `sudo mariadb`).

Revisa también que cada cuenta de servicio solo exista para su IP:

```sql
SELECT user, host FROM mysql.user ORDER BY user;
-- esperado: linksight_app@10.10.10.2, escaner@10.10.10.6, backup@10.10.10.10, root@localhost, mariadb.sys@localhost
```

Si alguna tiene `host = '%'`, créala para su IP concreta y borra la de `%`.

Las contraseñas de las cuentas de servicio deberían ser largas y aleatorias (`openssl rand -base64 32`). Para cambiar una:
`ALTER USER 'escaner'@'10.10.10.6' IDENTIFIED BY '...';` y actualiza su fichero de entorno (`.env` de la web, `/etc/linksight-scanner.env`, `/root/.my.cnf` del backup).

---

## 3. Configuración endurecida

El fichero [`database/conf/60-linksight-seguridad.cnf`](../../database/conf/60-linksight-seguridad.cnf) activa:

- `local_infile=0`: un cliente no puede leer ficheros con `LOAD DATA LOCAL INFILE`.
- `symbolic_links=0`: sin tablas enlazadas fuera del directorio de datos.
- `simple_password_check`: las **nuevas** contraseñas de cuentas de MariaDB deben tener 16+ caracteres con mayúsculas, minúsculas, número y símbolo. Las cuentas existentes no se ven afectadas.
- `server_audit`: registra conexiones (también las fallidas), cambios de esquema y de permisos en `/var/log/mysql/server_audit.log`, rotando 10 ficheros de 10 MB. No registra las consultas normales, así que no guarda datos personales.

Todas las opciones llevan el prefijo `loose-`: si alguna no existe en la versión instalada, MariaDB arranca igualmente.

```sh
install -m 644 /root/ls/database/conf/60-linksight-seguridad.cnf /etc/mysql/mariadb.conf.d/
install -d -o mysql -g adm -m 750 /var/log/mysql
mariadbd --help --verbose >/dev/null && echo "configuración válida"
systemctl restart mariadb && systemctl is-active mariadb
```

**Comprobación**

```sql
SELECT plugin_name, plugin_status FROM information_schema.plugins
WHERE plugin_name IN ('SERVER_AUDIT','simple_password_check');            -- ACTIVE las dos
SHOW VARIABLES WHERE variable_name IN ('local_infile','have_symlink');    -- OFF / DISABLED
```

`tail /var/log/mysql/server_audit.log` debe mostrar las conexiones de la web.

**Vuelta atrás**: `rm /etc/mysql/mariadb.conf.d/60-linksight-seguridad.cnf && systemctl restart mariadb`.

### 3.1 `skip_name_resolve` (opcional)

Evita búsquedas DNS inversas en cada conexión (más rápido y no depende del DNS). Solo es seguro si ninguna cuenta usa un nombre de host:

```sql
-- Si devuelve filas, NO lo actives (esas cuentas dejarían de poder entrar)
-- (haz antes el paso 2: las cuentas anónimas también saldrían aquí)
SELECT user, host FROM mysql.user
WHERE is_role = 'N' AND host NOT IN ('localhost','127.0.0.1','::1','%') AND host NOT REGEXP '^[0-9.%/:]+$';
```

Si no devuelve nada, quita el `#` de `skip_name_resolve` en el `.cnf` y reinicia.

---

## 4. Firewall del puerto 3306

Ahora MariaDB escucha en todas las interfaces (`bind-address = 0.0.0.0`) y cualquier equipo de la red interna puede intentar conectarse.
[`database/scripts/firewall.sh`](../../database/scripts/firewall.sh) deja el 3306 abierto solo para la web (`10.10.10.2`), el escáner (`10.10.10.6`), el backup (`10.10.10.10`) y localhost.
**Solo toca el puerto 3306**: el SSH y el resto del tráfico no cambian.

```sh
cd /root/ls/database
bash scripts/firewall.sh            # estado y conexiones actuales al 3306
bash scripts/firewall.sh --apply    # aborta si hay conexiones activas desde IPs que no están en la lista
```

Si alguna IP legítima no está en la lista (por ejemplo, si la web sale con otra IP), el script lo dice y no aplica nada. Añádela:
`DB_ALLOWED_IPS="10.10.10.2 10.10.10.6 10.10.10.10 OTRA_IP" bash scripts/firewall.sh --apply`.

Para que se mantenga tras reiniciar el CT: `apt install -y iptables-persistent && netfilter-persistent save`.

**Comprobación**: la web funciona; `iptables -nvL LINKSIGHT_DB` muestra los paquetes aceptados; los intentos bloqueados quedan en el log del kernel con el prefijo `linksight-db-drop:`.

**Vuelta atrás**: `bash scripts/firewall.sh --remove` (y `netfilter-persistent save` si lo habías guardado).

### 4.1 `bind-address` (opcional)

Con el firewall ya no es imprescindible. Si quieres que MariaDB escuche solo en la IP interna, mira primero a qué IP se conectan los clientes:

```sh
ss -tn state established '( sport = :3306 )'   # columna "Local Address": la IP del CT que usan los clientes
```

Si todas las conexiones llegan a `10.10.10.3`, quita el `#` de `bind-address = 10.10.10.3` en el `.cnf` y reinicia. Si alguna llega a otra IP (el README de la web menciona `192.168.111.49`), no lo cambies.

---

## 5. TLS (cifrado en la red)

Ahora las contraseñas y los datos viajan sin cifrar entre la web, el escáner, el backup y MariaDB. Se activa **por fases**, para no cortar nada:

1. El servidor **ofrece** TLS (los clientes sin TLS siguen funcionando).
2. Cada cliente pasa a usar TLS, de uno en uno.
3. Al final, MariaDB **exige** TLS.

### 5.1 Certificados (en el CT de MariaDB)

```sh
install -d -o mysql -g mysql -m 750 /etc/mysql/ssl && cd /etc/mysql/ssl
# CA propia (guarda ca-key.pem fuera del servidor cuando termines)
openssl req -x509 -newkey rsa:3072 -nodes -days 3650 -subj "/CN=LinkSight DB CA" -keyout ca-key.pem -out ca.pem
# Certificado del servidor. El SAN debe contener la IP que pone DB_HOST en los clientes.
openssl req -newkey rsa:3072 -nodes -subj "/CN=10.10.10.3" -keyout server-key.pem -out server.csr
printf "subjectAltName=IP:10.10.10.3\n" > san.ext        # añade ",IP:192.168.111.49" si algún cliente usa esa IP
openssl x509 -req -in server.csr -CA ca.pem -CAkey ca-key.pem -CAcreateserial -days 825 -extfile san.ext -out server-cert.pem
chown mysql:mysql *.pem && chmod 600 *-key.pem
```

En el `.cnf`, quita el `#` de `ssl_ca`, `ssl_cert`, `ssl_key` y `tls_version` (**no** de `require_secure_transport`) y reinicia.
Comprueba con `SHOW VARIABLES LIKE 'have_ssl';` (debe salir `YES`). La web sigue funcionando sin cambios.

### 5.2 Web (10.10.10.2, PHP-FPM)

El código ya viene preparado (se instala con `scripts/actualizar-web.sh`) y **no hace nada** mientras no definas `DB_SSL_CA`.

```sh
# en 10.10.10.2, como root
install -d -m 755 /etc/linksight
install -m 644 ca.pem /etc/linksight/ca.pem          # solo el certificado público de la CA
# Busca dónde está definida DB_PASSWORD (normalmente el pool de PHP-FPM):
grep -rn "DB_PASSWORD" /etc/php/*/fpm/pool.d/ /etc/environment 2>/dev/null
```

En ese mismo fichero, junto a `env[DB_PASSWORD] = ...`, añade:

```ini
env[DB_SSL_CA] = /etc/linksight/ca.pem
```

y recarga: `systemctl reload 'php*-fpm'`.

La API verifica el certificado del servidor. Si la ruta está mal, devuelve 503 y lo deja en el log de PHP (`LinkSight database TLS: DB_SSL_CA no es legible`).
**Vuelta atrás**: borra la línea `env[DB_SSL_CA]` y `systemctl reload 'php*-fpm'`.

(Si usas el despliegue con Docker de `web/compose.yaml`: copia la CA a `web/certs/ca.pem`, pon `DB_SSL_CA=/etc/linksight/certs/ca.pem` en `.env` y `docker compose up -d`.)

### 5.3 Escáner y backup

- **Escáner** (`pymysql`): añade `ssl={"ca": "/etc/linksight-scanner/ca.pem"}` a `pymysql.connect(...)` y copia `ca.pem` a esa ruta.
- **Backup**: añade `ssl-ca=/root/ca.pem` en la sección `[client]` de `/root/.my.cnf`.

### 5.4 Exigir TLS

Cuando los tres clientes funcionen con TLS, exígelo usuario a usuario. Comprueba la web, el escáner y la copia después de cada uno:

```sql
ALTER USER 'linksight_app'@'10.10.10.2' REQUIRE SSL;
ALTER USER 'escaner'@'10.10.10.6'       REQUIRE SSL;
ALTER USER 'backup'@'10.10.10.10'       REQUIRE SSL;
```

Si algo falla: `ALTER USER '...'@'...' REQUIRE NONE;`.
Por último, puedes quitar el `#` de `require_secure_transport = ON` en el `.cnf` para rechazar cualquier conexión TCP sin TLS.

---

## 6. Backups seguros

[`database/scripts/backup.sh`](../../database/scripts/backup.sh) sustituye a `/root/backups.sh` y corrige:

| Antes | Ahora |
|---|---|
| `mysqldump -p'CONTRASEÑA'`: visible en `ps` y escrita en el script | Credenciales en `/root/.my.cnf` con `chmod 600` (el script se niega si tiene otros permisos) |
| `--all-databases`: incluye la base `mysql` con los hashes de todas las cuentas | Solo la base `linksight` (las cuentas se recrean con esta guía y `web/README.md`) |
| Un único `todas_las_bases.sql` que se sobrescribe cada día | Un `linksight_FECHA.sql.gz` por día, se conservan 14 días |
| Si el volcado sale incompleto, se sube igualmente | Comprueba que el volcado terminó bien antes de subir nada |
| Se sube a MEGA sin cifrar | Opcional: remoto `crypt` de rclone (los ficheros llegan cifrados a MEGA) |

### 6.1 Cambiar al script nuevo (en el CT de backups)

```sh
cat > /root/.my.cnf <<'EOF'
[client]
host=10.10.10.3
user=backup
password=LA_CONTRASEÑA_ACTUAL_DEL_USUARIO_BACKUP
EOF
chmod 600 /root/.my.cnf
install -m 700 backup.sh /root/backup_linksight.sh
/root/backup_linksight.sh                   # prueba manual: debe terminar en "Copia terminada."
```

Si funciona, cambia la línea de `crontab -e`:

```text
0 3 * * * /root/backup_linksight.sh >> /var/log/backups.log 2>&1
```

Guarda el script antiguo unos días y bórralo cuando veas que el nuevo funciona: tiene la contraseña escrita dentro.

### 6.2 Recortar los permisos del usuario `backup`

**Solo después** de que el script nuevo funcione (el antiguo usa `--all-databases` y fallaría):

```sql
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'backup'@'10.10.10.10';
GRANT SELECT, SHOW VIEW, TRIGGER, LOCK TABLES, EVENT ON linksight.* TO 'backup'@'10.10.10.10';
```

Vuelve a lanzar `/root/backup_linksight.sh` para comprobarlo.
**Vuelta atrás**: `GRANT SELECT, SHOW VIEW, TRIGGER, LOCK TABLES, EVENT, PROCESS ON *.* TO 'backup'@'10.10.10.10';`.

### 6.3 Cifrar lo que se sube a MEGA

```sh
rclone config
#  n) New remote  → name: megacifrado  → type: crypt
#  remote: mega:CopiasCifradas
#  filename_encryption: standard  → directory_name_encryption: true
#  password: g (genera una) → password2: g
```

**Guarda las dos contraseñas de `crypt` fuera de este CT** (gestor de contraseñas). Sin ellas no se puede restaurar.
Después añade a la línea del cron: `RCLONE_REMOTE=megacifrado: /root/backup_linksight.sh ...`.
Cuando haya una copia cifrada buena, borra la carpeta antigua `CopiasDatos` de MEGA, que no está cifrada.

### 6.4 Probar la restauración (una vez al mes)

En una máquina de pruebas, nunca sobre producción:

```sh
gzip -dc linksight_AAAA-MM-DD_HHMM.sql.gz | sed 's/`linksight`/`linksight_restore`/g' | mariadb
mariadb -e "SELECT COUNT(*) FROM linksight_restore.usuarios; DROP DATABASE linksight_restore;"
```

---

## 7. (Opcional) Cifrado en reposo

Protege los ficheros de datos, los logs y los temporales si alguien se lleva el disco o una copia del CT. **Si se pierde la clave, se pierden los datos**: guarda una copia de la clave fuera del servidor.

```sh
install -d -o mysql -g mysql -m 700 /etc/mysql/encryption
openssl rand -hex 32 | sed 's/^/1;/' > /etc/mysql/encryption/keyfile
chown mysql:mysql /etc/mysql/encryption/keyfile && chmod 400 /etc/mysql/encryption/keyfile
```

Añade al `.cnf`:

```ini
plugin_load_add               = file_key_management
loose-file_key_management_filename = /etc/mysql/encryption/keyfile
loose-innodb_encrypt_tables   = ON
loose-innodb_encrypt_log      = ON
loose-innodb_encryption_threads = 2
loose-encrypt_tmp_files       = ON
loose-encrypt_binlog          = ON
```

Reinicia y comprueba con `SELECT NAME, ENCRYPTION_SCHEME FROM information_schema.INNODB_TABLESPACES_ENCRYPTION WHERE NAME LIKE 'linksight/%';` (`1` = cifrada; el cifrado de las tablas existentes se hace en segundo plano).
Los backups con `mariadb-dump` no cambian: salen en claro, así que cífralos con el paso 6.3.

---

## Pendiente (requiere cambios en la aplicación o en el escáner)

- **`usuarios.totp_secreto` en claro.** La API todavía no usa TOTP. Cuando se implemente, cifra el secreto en la aplicación (por ejemplo, `sodium_crypto_secretbox` con una clave en `.env`), no en la base de datos.
- **Retención de IPs.** `auditoria` y `sesiones` guardan IPs. `sesiones` se purga sola (evento de la migración 003). Para `auditoria`, define un plazo (por ejemplo, 1 año) y archiva los eventos antiguos con `root`.
- **Permisos del escáner fuera del repositorio.** `escaner@10.10.10.6` se creó a mano y la documentación del escáner consulta columnas (`hallazgos.cwe_id`) y tablas (`tipos_vulnerabilidad`) que no aparecen en sus `GRANT` ni en las migraciones. Conviene llevar su esquema y sus permisos al repositorio (una migración `006` y una lista como `APP_GRANTS`) antes de recortarlos.
