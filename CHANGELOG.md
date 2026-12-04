# Changelog

Todas las modificaciones relevantes de LinkSight se documentan en este archivo.

## [Sin publicar]

### Añadido
- Integración con el escáner Nuclei + IA a través de MariaDB: perfil de escaneo (Express / Normal / Profundo), estado en vivo del análisis con refresco cada 10 s, página de resultados (resumen ejecutivo, contadores, hallazgos con evidencia y correcciones de la IA, falsos positivos aparte) y cancelación de análisis pendientes.
- Exportación del informe completo a Markdown y PDF.
- Migración `004_escaner_perfil.sql` (columna `analisis.perfil` y tipo «Otro hallazgo (Nuclei)»), idempotente.

### Cambiado
- El formulario ya no ofrece análisis estático ni el módulo de dependencias, que el escáner no procesa.
- Se reutiliza la autorización vigente del usuario para la misma URL en vez de crear una nueva en cada análisis.
- Las acciones privadas de la API comprueban que la sesión siga vigente en la tabla `sesiones`.

## [0.1.0] - 2026-10-16

### Añadido
- Estructura inicial del proyecto.
- Documentación de arquitectura.
- Modelo de amenazas.

---
