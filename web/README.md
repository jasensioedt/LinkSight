# LinkSight

Despliegue para la topología actual de Proxmox:

- Host de Nginx: `10.10.10.2`
- MariaDB: `10.10.10.3:3306`
- Nginx sirve el frontend en el puerto `8080` y envía `/api/` al contenedor PHP por la red privada de Compose.
- El contenedor PHP no publica ningún puerto al exterior; se conecta directamente a MariaDB.

## Preparar MariaDB

Importa una sola vez `database/init/001-schema.sql` en el CT de base de datos si todavía no has creado las tablas. En una instalación existente, aplica también `database/init/002-profile-drafts-demo.sql` una sola vez; añade las notas de análisis y las tablas de borradores e informes simulados. En una base nueva, importa ambos archivos en orden. El SQL original está conservado en `database/source-schema.sql`; no lo importes además del esquema adaptado.

En MariaDB crea un usuario limitado al host Docker `10.10.10.2`. Usa como contraseña el valor de `DB_PASSWORD` en `.env`:

```sql
CREATE USER 'linksight_app'@'10.10.10.2' IDENTIFIED BY 'MISMA_CLAVE_QUE_EN_ENV';
GRANT SELECT, INSERT, UPDATE, DELETE ON linksight.* TO 'linksight_app'@'10.10.10.2';
FLUSH PRIVILEGES;
```

MariaDB debe escuchar en la IP `192.168.111.49` y el firewall debe permitir el puerto `3306` desde `10.10.10.2`. Comprueba también que haya ruta entre esos dos hosts. No abras el puerto a toda la red. Con la red bridge normal de Docker, MariaDB suele ver como origen la IP del host Docker; si el firewall registra otra IP, crea el usuario para esa IP concreta en vez de usar `%`.

## Configurar y arrancar en `10.10.10.2`

Copia la carpeta `linksight` al host `10.10.10.2`, incluyendo `.env` de forma privada. Si aún no tienes `.env`, copia `.env.example`. Comprueba que `DB_HOST`, `DB_USER` y `DB_PASSWORD` coincidan con MariaDB. La plantilla ya apunta a `192.168.111.49`.

Desde esa carpeta ejecuta:

```sh
docker compose pull frontend
docker compose build --pull api
docker compose up -d
```

La web quedará en `http://10.10.10.2:8080`. Si el puerto `8080` ya está ocupado, cambia `WEB_PORT` en `.env`. La API solo se alcanza mediante el proxy Nginx como `/api/...`.

Si un proxy TLS de confianza termina HTTPS antes de llegar al contenedor Nginx, establece `APP_FORCE_HTTPS=true`; para acceso HTTP directo déjalo en `false`.

## Qué incluye

- `compose.yaml`: solo los contenedores `frontend` (Nginx) y `api` (PHP/Apache); no crea otra base de datos.
- `nginx/default.conf`: archivos estáticos, cabeceras y proxy de `/api/` hacia `api:80`.
- `api/index.php`, `php-security.ini`: API PHP conectada a MariaDB externa.
- `index.html`, `assets/`: frontend y recursos de LinkSight.

## Integración con el escáner (Nuclei + IA)

La web no habla con el escáner: solo escribe y lee la base de datos `linksight`.

- `POST ?action=analysis` crea el análisis como `pendiente` con `tipo` (`dinamico`/`completo`), `perfil` (`express`/`normal`/`profundo`) y sus módulos (1–4 y 6). Reutiliza la autorización vigente del usuario para esa URL o crea una nueva si confirma que tiene permiso.
- `GET ?action=analysis-status&id=N` es la consulta ligera que usa la pantalla de informe para refrescarse cada 10 s mientras el análisis está pendiente o en curso.
- `GET ?action=report&id=N` devuelve el resumen ejecutivo (`informes`), los contadores por severidad (sin falsos positivos) y los hallazgos con su evidencia. Nunca expone `informes.ruta`: ese fichero vive en el contenedor del escáner.
- `POST ?action=analysis-cancel&id=N` cancela un análisis propio solo si sigue `pendiente` (queda `fallido` y se registra en `auditoria`).

Cada usuario solo ve sus análisis; el administrador puede consultarlos todos, pero solo cancela los suyos. Todas las acciones privadas exigen que la sesión siga vigente en la tabla `sesiones`. El texto que llega del escáner y de la IA se escapa siempre en el navegador; el Markdown se muestra con un formateador propio que no deja pasar HTML.
