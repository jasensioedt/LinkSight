-- 004 · Integración con el escáner (Nuclei + Gemini).
-- Documenta en el repo cambios que ya se aplicaron a mano en la BD de producción.
-- Es idempotente: en una base que ya los tenga no cambia nada.

-- Perfil de escaneo que elige el usuario al crear el análisis.
--   express  : solo altas y críticas, sin cabeceras (máx. 15 min)
--   normal   : completo estándar (máx. 1 h)
--   profundo : lento y con reintentos, para webs con WAF (máx. 2 h)
ALTER TABLE analisis
  ADD COLUMN IF NOT EXISTS perfil ENUM('express','normal','profundo') NOT NULL DEFAULT 'normal' AFTER estado;

-- Tipo genérico para hallazgos de Nuclei que no encajan en los anteriores.
INSERT IGNORE INTO tipos_vulnerabilidad (id_tipo, nombre, categoria)
  VALUES (7, 'Otro hallazgo (Nuclei)', 'nuclei');
