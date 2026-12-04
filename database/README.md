# Base de datos de LinkSight (MariaDB en el CT 10.10.10.3)

```
migrations/   001 … 005  (historial del esquema; 005 = vistas con SQL SECURITY INVOKER)
seeds/        demo.sql (datos de demostración, solo pruebas)
scripts/      migrate.sh · seed.sh · firewall.sh (puerto 3306) · backup.sh (CT de backups)
conf/         60-linksight-seguridad.cnf (configuración endurecida de MariaDB)
```

Se ejecuta **en el CT de MariaDB, como root** (entra por el socket local, sin contraseña).

```sh
cd Web/linksight/database
bash scripts/migrate.sh            # aplica lo que falte y deja a linksight_app solo con los permisos que usa, tabla a tabla
bash scripts/migrate.sh --status   # qué está aplicado
bash scripts/seed.sh               # datos de demo (solo pruebas)
```

Variables opcionales: `MYSQL_USER` (def. `linksight_app`), `MYSQL_APP_HOST` (def. `10.10.10.2`), `MYSQL_DATABASE` (def. `linksight`).
El usuario de la app debe existir antes (ver README de la web).

**Base ya creada a mano con 001 y 002:** una sola vez `bash scripts/migrate.sh --baseline 002_profile_drafts_demo`.

**Cambiar el esquema:** crea `migrations/004_nombre.sql` solo con el cambio y ejecuta `migrate.sh`.
No edites migraciones ya aplicadas (el script lo detecta y se niega).

La 003 necesita `event_scheduler=ON` (`SET GLOBAL event_scheduler=ON;` y, para que sobreviva a reinicios,
`event_scheduler=ON` en `[mysqld]` de `/etc/mysql/mariadb.conf.d/50-server.cnf`).

**Permisos de la app:** `migrate.sh` da a `linksight_app` solo lo que usa la API (lista `APP_GRANTS` del script).
Si añades una tabla o la API empieza a hacer otra operación sobre una tabla, añádela a esa lista; si no, la API dará
`command denied` (error 500, visible en `docker compose logs api`).

**Seguridad:** firewall, TLS, configuración endurecida y backups seguros, paso a paso y con vuelta atrás, en
[docs/hardening/mariadb.md](../docs/hardening/mariadb.md).
