-- 005 · Seguridad: las vistas se ejecutan con los permisos de quien las consulta.
-- Por defecto una vista es SQL SECURITY DEFINER y, como las crea migrate.sh con root, cualquiera
-- que tuviera SELECT sobre la vista leería los datos con los permisos de root. Con INVOKER, quien
-- consulta la vista necesita también permiso sobre las tablas que usa.
-- La definición de cada vista es idéntica a la de 001; solo cambia SQL SECURITY.

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_historial AS
SELECT a.id_analisis,
       a.codigo,
       a.id_usuario,
       o.url                      AS objetivo,
       a.tipo,
       a.estado,
       a.creado_en                AS fecha,
       COUNT(h.id_hallazgo)       AS hallazgos,
       ELT(MIN(h.severidad + 0), 'critica', 'alta', 'media', 'baja') AS severidad_max
FROM analisis a
JOIN autorizaciones au ON au.id_autorizacion = a.id_autorizacion
JOIN objetivos o       ON o.id_objetivo      = au.id_objetivo
LEFT JOIN hallazgos h  ON h.id_analisis      = a.id_analisis
GROUP BY a.id_analisis, a.codigo, a.id_usuario, o.url, a.tipo, a.estado, a.creado_en;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_panel_contadores AS
SELECT
  (SELECT COUNT(*) FROM analisis WHERE estado = 'completado')                        AS analisis_realizados,
  (SELECT COUNT(*) FROM analisis WHERE creado_en >= NOW() - INTERVAL 7 DAY)           AS analisis_esta_semana,
  (SELECT COUNT(*) FROM hallazgos WHERE severidad = 'critica')                       AS criticas,
  (SELECT COUNT(*) FROM hallazgos WHERE severidad = 'critica' AND estado = 'abierto') AS criticas_sin_corregir,
  (SELECT COUNT(*) FROM dependencias)                                                 AS dependencias_vulnerables;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_hallazgos_por_severidad_30d AS
SELECT h.severidad, COUNT(*) AS total
FROM hallazgos h
JOIN analisis a ON a.id_analisis = h.id_analisis
WHERE a.creado_en >= NOW() - INTERVAL 30 DAY
GROUP BY h.severidad;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_tipos_vulnerabilidad AS
SELECT t.nombre, COUNT(h.id_hallazgo) AS total
FROM tipos_vulnerabilidad t
LEFT JOIN hallazgos h ON h.id_tipo = t.id_tipo
GROUP BY t.id_tipo, t.nombre
ORDER BY total DESC;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_perfil_estadisticas AS
SELECT u.id_usuario,
       (SELECT COUNT(*) FROM analisis a WHERE a.id_usuario = u.id_usuario AND a.estado = 'completado') AS analisis_realizados,
       (SELECT COUNT(*) FROM informes i JOIN analisis a ON a.id_analisis = i.id_analisis
         WHERE a.id_usuario = u.id_usuario) AS informes_generados,
       (SELECT COUNT(*) FROM hallazgos h JOIN analisis a ON a.id_analisis = h.id_analisis
         WHERE a.id_usuario = u.id_usuario AND h.severidad = 'critica' AND h.estado = 'corregido') AS criticos_corregidos,
       u.ultimo_acceso
FROM usuarios u;
