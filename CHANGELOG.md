# Changelog

Todas las modificaciones relevantes de LinkSight se documentan en este archivo.

## [Sin publicar]

### Añadido
- Integración con el escáner Nuclei + IA a través de MariaDB: perfil de escaneo (Express / Normal / Profundo), estado en vivo del análisis con refresco cada 10 s, página de resultados (resumen ejecutivo, contadores, hallazgos con evidencia y correcciones de la IA, falsos positivos aparte) y cancelación de análisis pendientes.
- Exportación del informe completo a Markdown y PDF.
- Migración `004_escaner_perfil.sql` (columna `analisis.perfil` y tipo «Otro hallazgo (Nuclei)»), idempotente.
- Securización de la base de datos ([docs/hardening/mariadb.md](docs/hardening/mariadb.md)):
  - Migración `005_vistas_invoker.sql`: las vistas usan `SQL SECURITY INVOKER`.
  - `database/conf/60-linksight-seguridad.cnf`: `local_infile=0`, sin enlaces simbólicos, `simple_password_check` y registro de auditoría (`server_audit`).
  - `database/scripts/firewall.sh`: el puerto 3306 solo acepta a la web, al escáner y al backup.
  - `database/scripts/backup.sh`: credenciales en `.my.cnf`, solo la base `linksight`, volcados diarios con retención, verificación y cifrado opcional en MEGA.
  - TLS opcional entre la API y MariaDB (`DB_SSL_CA`), con verificación del certificado.

### Cambiado
- El formulario ya no ofrece análisis estático ni el módulo de dependencias, que el escáner no procesa.
- Se reutiliza la autorización vigente del usuario para la misma URL en vez de crear una nueva en cada análisis.
- Las acciones privadas de la API comprueban que la sesión siga vigente en la tabla `sesiones`.
- `migrate.sh` da a `linksight_app` permisos tabla a tabla, solo los que usa la API, en vez de `SELECT, INSERT, UPDATE, DELETE` sobre toda la base: sin acceso a `schema_migraciones` y solo `INSERT` en `auditoria`.

### Seguridad
- `database/source-schema.sql` ya no crea el usuario `linksight_app` con una contraseña de ejemplo conocida.

## [0.1.0] - 2026-10-16

### Añadido
- Estructura inicial del proyecto.
- Documentación de arquitectura.
- Modelo de amenazas.

---
