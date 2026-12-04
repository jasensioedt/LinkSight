# Certificados para TLS hacia MariaDB

Coloca aquí `ca.pem`: el certificado **público** de la CA que firmó el certificado de MariaDB
(ver `docs/hardening/mariadb.md`, apartado TLS). Se monta en el contenedor de la API como
`/etc/linksight/certs/ca.pem` y se activa con `DB_SSL_CA=/etc/linksight/certs/ca.pem` en `.env`.

Nunca pongas aquí claves privadas (`*-key.pem`): el `.gitignore` las excluye igualmente.
