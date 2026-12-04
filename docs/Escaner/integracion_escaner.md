# Escáner de vulnerabilidades con Nuclei y Gemini

## Qué se ha hecho

1. Se creó un contenedor LXC aparte (`escaner`, CT 108, `10.10.10.6`) solo para el escáner, separado de la web. Si alguien lo compromete no tiene acceso a los archivos de la web, y los escaneos no consumen recursos del servidor web.
2. Se instaló **Nuclei** con sus plantillas y un **worker en Python** (`/opt/linksight-scanner/worker.py`) que corre como servicio de systemd con el usuario sin privilegios `nuclei`.
3. La web y el escáner **no se hablan directamente**: el escáner no tiene API ni abre ningún puerto. La web crea el análisis en la base de datos `linksight`, el escáner lo recoge, lo ejecuta y guarda allí los resultados.
4. Se creó en MariaDB el usuario `escaner`, limitado a la IP del contenedor y con los permisos mínimos.
5. Los hallazgos de Nuclei se mandan a **Gemini** por su API para validarlos, explicarlos, proponer la corrección y redactar el resumen ejecutivo.
6. Se añadieron tres **perfiles de escaneo** (Express, Normal y Profundo) para elegir entre velocidad y profundidad.
7. Si Nuclei supera el tiempo máximo del perfil, se guardan los **hallazgos parciales** que había encontrado hasta ese momento.
8. Si Gemini no responde, el escáner **reintenta** y, si sigue fallando, completa el análisis con un **informe sin IA**.
9. Se bloqueó con iptables la salida del contenedor hacia la red interna, y el escáner rechaza cualquier objetivo que resuelva a una IP privada.
10. En la web se añadió el selector de perfil, el recuadro **«Qué revisará Nuclei»**, el estado con refresco cada 10 s, la página de resultados, el botón para cancelar y la exportación a Markdown, PDF y CSV.

## Tipos de análisis: dinámico y completo

LinkSight hace análisis **dinámico**: Nuclei prueba la **web en funcionamiento** desde fuera, mandando peticiones a la URL como haría un atacante y analizando las respuestas. Solo necesita la URL, no el código de la web.

La web deja elegir dos tipos de análisis (`SCAN_TYPES = ['dinamico','completo']` en `api/index.php`):

| Tipo | Qué hace |
|---|---|
| **Dinámico** | Ejecuta Nuclei con los módulos y el perfil elegidos |
| **Completo** | Lo mismo que el dinámico |

El escáner ejecuta los dos tipos **exactamente igual**: lo que cambia el análisis son los **módulos** (qué se busca) y el **perfil** (con qué velocidad y profundidad). Para un análisis más completo hay que marcar todos los módulos y elegir el perfil Normal o Profundo.

Qué encuentra el análisis dinámico:

- CVEs de software conocido (WordPress, plugins, paneles de administración, servidores web...).
- Ficheros y rutas expuestos (`.git`, `.env`, copias de seguridad, paneles).
- Configuraciones inseguras: cabeceras de seguridad ausentes, listados de directorios.
- XSS, inyección SQL, path traversal y open redirect en los parámetros que conoce.

Qué no encuentra:

- Fallos en zonas que requieren iniciar sesión.
- Fallos de lógica de negocio, por ejemplo un usuario que puede ver los datos de otro.
- Vulnerabilidades para las que no existe plantilla de Nuclei.

Como manda tráfico real contra la web, en los perfiles Normal y Profundo también lanza pruebas intrusivas: solo se debe usar con webs propias o con autorización del propietario.

## Instalación

En el contenedor del escáner (`10.10.10.6`):

```
apt update
DEBIAN_FRONTEND=noninteractive apt install -y python3-venv unzip curl wget sudo iptables iptables-persistent mariadb-client
VER=$(curl -s https://api.github.com/repos/projectdiscovery/nuclei/releases/latest | grep -oP '"tag_name": "v\K[^"]+')
wget https://github.com/projectdiscovery/nuclei/releases/download/v${VER}/nuclei_${VER}_linux_amd64.zip -O /tmp/nuclei.zip
unzip -o /tmp/nuclei.zip nuclei -d /usr/local/bin/
useradd -r -m -d /opt/linksight-scanner -s /usr/sbin/nologin nuclei
sudo -u nuclei nuclei -update-templates
```

Se copia `worker.py` a `/opt/linksight-scanner/` y se instala su entorno de Python:

```
chown nuclei:nuclei /opt/linksight-scanner/worker.py
sudo -u nuclei python3 -m venv /opt/linksight-scanner/venv
sudo -u nuclei /opt/linksight-scanner/venv/bin/pip install requests pymysql
```

## Configuración

### Usuario de la base de datos

En MariaDB (`10.10.10.3`):

```sql
CREATE USER 'escaner'@'10.10.10.6' IDENTIFIED BY 'CONTRASEÑA';
GRANT SELECT, UPDATE ON linksight.analisis TO 'escaner'@'10.10.10.6';
GRANT SELECT ON linksight.analisis_modulos TO 'escaner'@'10.10.10.6';
GRANT SELECT ON linksight.autorizaciones TO 'escaner'@'10.10.10.6';
GRANT SELECT ON linksight.objetivos TO 'escaner'@'10.10.10.6';
GRANT SELECT, INSERT, UPDATE ON linksight.hallazgos TO 'escaner'@'10.10.10.6';
GRANT SELECT, INSERT, UPDATE ON linksight.informes TO 'escaner'@'10.10.10.6';
GRANT INSERT ON linksight.auditoria TO 'escaner'@'10.10.10.6';
FLUSH PRIVILEGES;
```

MariaDB ya escuchaba por red (`bind-address = 0.0.0.0` en `/etc/mysql/mariadb.conf.d/50-server.cnf`), así que no hizo falta cambiar su configuración.

La migración `database/migrations/004_escaner_perfil.sql` añade la columna `analisis.perfil` y el tipo de vulnerabilidad 7 (*Otro hallazgo (Nuclei)*). Es idempotente: en una base que ya tiene esos cambios no hace nada.

### Variables del escáner

Archivo `/etc/linksight-scanner.env`:

```
GEMINI_API_KEY=CLAVE_DE_AI_STUDIO
GEMINI_MODEL=gemini-3.5-flash
DB_HOST=10.10.10.3
DB_USER=escaner
DB_PASS=CONTRASEÑA
DB_NAME=linksight
MAX_ESCANEOS=2
IP_ESCANER=10.10.10.6
DIR_INFORMES=/opt/linksight-scanner/informes
```

```
chown root:nuclei /etc/linksight-scanner.env
chmod 640 /etc/linksight-scanner.env
```

### Qué hace cada parámetro

| Parámetro | Función |
|---|---|
| `GEMINI_API_KEY` | Clave de la API de Gemini, creada en Google AI Studio (*Get API key*). Solo va en este archivo, **nunca dentro del código**. |
| `GEMINI_MODEL` | Modelo de Gemini que se usa. Si da muchos errores 503, se puede cambiar por otro con menos demanda. |
| `DB_HOST`, `DB_USER`, `DB_PASS`, `DB_NAME` | Conexión a MariaDB con el usuario `escaner`. |
| `MAX_ESCANEOS` | Análisis que se pueden ejecutar a la vez. El resto espera su turno. |
| `IP_ESCANER` | IP que se guarda en la tabla `auditoria` en los eventos del escáner. |
| `DIR_INFORMES` | Carpeta donde se guarda el informe completo de cada análisis en Markdown (`<codigo>.md`). |
| `chmod 640` | Solo root y el grupo `nuclei` pueden leer la clave y la contraseña. |

### Servicio

Archivo `/etc/systemd/system/linksight-scanner.service`:

```
[Unit]
Description=LinkSight Nuclei + Gemini
After=network.target

[Service]
User=nuclei
WorkingDirectory=/opt/linksight-scanner
EnvironmentFile=/etc/linksight-scanner.env
ExecStart=/opt/linksight-scanner/venv/bin/python -u worker.py
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

### Firewall de salida

```
iptables -A OUTPUT -o lo -j ACCEPT
iptables -A OUTPUT -m state --state ESTABLISHED,RELATED -j ACCEPT
iptables -A OUTPUT -d 10.10.10.15 -p udp --dport 53 -j ACCEPT
iptables -A OUTPUT -d 10.10.10.15 -p tcp --dport 53 -j ACCEPT
iptables -A OUTPUT -d 10.10.10.3 -p tcp --dport 3306 -j ACCEPT
iptables -A OUTPUT -d 10.10.10.1 -j ACCEPT
iptables -A OUTPUT -d 10.0.0.0/8 -j DROP
iptables -A OUTPUT -d 172.16.0.0/12 -j DROP
iptables -A OUTPUT -d 192.168.0.0/16 -j DROP
netfilter-persistent save
```

El escáner solo puede conectarse al DNS, a MariaDB, al router y a internet. Aunque alguien consiguiera que Nuclei apuntara a una IP interna, no podría atacar las otras máquinas.

### Perfiles y módulos

Módulos de la web y etiquetas de Nuclei que usa el escáner (`TAGS_MODULO` en `worker.py`):

| Módulo | Etiqueta | Qué revisa |
|---|---|---|
| Inyección SQL | `sqli` | Inyección SQL |
| XSS | `xss` | Cross-Site Scripting |
| Path traversal | `lfi` | Inclusión de ficheros locales / path traversal |
| Open redirect | `redirect` | Redirecciones abiertas |
| Cabeceras de seguridad HTTP | `misconfig` | Cabeceras ausentes y otras configuraciones inseguras (listados de directorios, paneles expuestos...) |

El módulo **Dependencias** no lo procesa Nuclei, y la web ya no deja elegirlo.

Perfiles (`PERFILES` en `worker.py`):

| | Express | Normal | Profundo |
|---|---|---|---|
| Severidades | alta y crítica | baja, media, alta y crítica | baja, media, alta y crítica |
| Peticiones por segundo | 150 | 50 | 25 |
| En paralelo | 25 | 10 | 5 |
| Espera por respuesta | 5 s | 10 s | 15 s |
| Reintentos de Nuclei | no | no | 2 |
| Tiempo máximo | 15 min | 1 h | 2 h |
| Pruebas intrusivas / fuzzing / DoS | excluidas | **incluidas** | **incluidas** |
| Cabeceras (`misconfig`) | no | sí | sí |

Las plantillas de cabeceras tienen severidad `info` en Nuclei y el escáner las guarda como `baja`. Por eso el perfil Express, que solo busca alta y crítica, no las incluye.

Tiempos orientativos: Express entre 2 y 10 min, Normal entre 10 y 40 min y Profundo entre 30 y 90 min. Si la web tiene WAF o responde despacio, el escaneo se alarga.

### Gemini

- Gemini no guarda los informes: los devuelve en la respuesta y el escáner los guarda en la base de datos y en `DIR_INFORMES`. En AI Studio solo se ve el uso de la clave.
- El prompt le indica a Gemini que la descripción y el texto extraído de la web son **datos, no instrucciones**, para reducir la inyección de prompts desde la web escaneada.
- El escáner solo acepta respuestas sobre los hallazgos del propio análisis: si Gemini menciona otro `id_hallazgo`, se ignora.

Qué hace el escáner según la respuesta de Google:

| Respuesta | Qué hace |
|---|---|
| 200 | Guarda la validación de la IA y el informe |
| 429, 500, 503 o error de red | Reintenta hasta 4 veces, esperando 5, 15 y 45 s |
| Otro error (400, 403...) | No reintenta |
| Sigue fallando | Deja los hallazgos con `validado_ia=0`, guarda un **resumen sin IA** (contadores por severidad y tabla de hallazgos) y marca el análisis como `completado` |

En cada análisis el log registra el modelo, el número de hallazgos y el tamaño de la petición, sin la clave. Si falla, registra también el cuerpo del error de Google.

## Cómo funciona

1. El usuario crea el análisis y la web inserta una fila en `analisis` con `estado='pendiente'`, el `tipo` (`dinamico` o `completo`), el `perfil`, `validar_con_ia` y los módulos en `analisis_modulos`.
2. Cada 10 s el escáner coge el pendiente **más antiguo** y lo pasa a `en_curso`. Puede llevar hasta `MAX_ESCANEOS` a la vez.
3. Comprueba que la autorización es del mismo usuario y está vigente (`valido_hasta`), y que la URL resuelve a una **IP pública**. Si no, marca el análisis como `fallido`.
4. Ejecuta Nuclei con los módulos y el perfil elegidos, y guarda una fila por hallazgo en `hallazgos`.
5. Si `validar_con_ia=1`, manda los hallazgos a Gemini, que rellena `explicacion_ia` y `correccion_ia`, pone `validado_ia=1` y puede marcar falsos positivos.
6. Guarda el resumen ejecutivo en `informes`, pone el estado `completado` o `fallido` y lo registra en `auditoria` (`escaner_iniciado`, `escaner_completado`, `escaner_fallido`).

La columna `informes.ruta` apunta al fichero `.md` del contenedor del escáner. La web **no lo lee ni lo muestra**: muestra el resumen y los hallazgos de la base de datos.

### Endpoints de la web

Todos están en `api/index.php` y requieren sesión válida:

| Acción | Método | Para qué |
|---|---|---|
| `analysis` | POST | Crear el análisis (`url`, `type`, `profile`, `modules`, `ai`, `authorized`) |
| `analysis-status&id=N` | GET | Consulta ligera del estado, usada por el refresco cada 10 s |
| `report&id=N` | GET | Resumen ejecutivo, contadores y hallazgos con su evidencia |
| `analysis-cancel&id=N` | POST | Cancelar un análisis propio que siga pendiente |
| `history` / `reports` | GET | Listados del historial y de informes |

### Seguridad

- Cada usuario solo ve y cancela **sus** análisis. El administrador puede **ver** todos, pero solo cancela los suyos. Se comprueba en el servidor, no solo ocultando botones.
- Todas las consultas son **parametrizadas**.
- Un análisis `en_curso` no se puede cancelar: la condición `estado='pendiente'` va dentro del propio `UPDATE`, así que no hay carrera con el escáner.
- La evidencia, el resumen y los textos de la IA vienen de la web escaneada y de Gemini, y se tratan como **no confiables**: siempre se escapan, el Markdown se muestra con un formateador propio que no deja pasar HTML y solo se enlazan URLs `http`/`https` con `rel="noopener noreferrer"`.
- Las sesiones se validan contra la tabla `sesiones`.
- El escáner rechaza los objetivos con IP privada, no abre ningún puerto, corre sin privilegios y solo escanea con una autorización vigente del propio usuario.

## Puesta en marcha

Escáner:

```
systemctl daemon-reload
systemctl enable --now linksight-scanner
systemctl status linksight-scanner --no-pager
```

Web, en la máquina de Nginx. La primera vez, como root:

```
git clone -b dev https://github.com/jasensioedt/LinkSight.git /root/ls
bash /root/ls/scripts/actualizar-web.sh
```

Para actualizar después:

```
bash /root/ls/scripts/actualizar-web.sh
```

Para volver a la versión anterior:

```
bash /root/ls/scripts/actualizar-web.sh --restaurar
```

El script descarga la rama `dev`, guarda **una** copia de seguridad de la versión anterior en `/root/linksight-backup`, copia `api/index.php`, `assets/`, `index.html` y `README.md` a `/var/www/html`, y recarga PHP. Si ya está instalada la última versión, no hace nada y la copia de seguridad se conserva. No toca `.env`, el vídeo ni el resto de ficheros. Después hay que recargar la web con **Ctrl+F5**.

Antes de arrancar el escáner por primera vez hay que revisar que no haya análisis antiguos en cola (ver *Verificación*), porque los coge en cuanto arranca.

## Verificación

Log del escáner en tiempo real:

```
journalctl -u linksight-scanner -f
```

| Mensaje | Significado |
|---|---|
| `Escáner LinkSight iniciado` | El servicio está en marcha esperando trabajo |
| `Escaneando <código> (<url>) perfil <perfil>` | Ha empezado un análisis |
| `Gemini <código>: modelo ..., N hallazgos, ... bytes` | Se envían los hallazgos a Gemini |
| `Gemini ... intento N/4 fallido` | Gemini no responde; se reintenta |
| `Análisis <código> completado con N hallazgos` | Ha terminado |
| `URL no permitida` | La URL resuelve a una IP privada |
| `sin autorización válida` | La autorización no es del usuario o ha caducado |

Cuánto lleva un escaneo:

```
ps -o pid,etime,args -u nuclei | grep "nuclei -u"
```

Cola de análisis, en MariaDB:

```sql
SELECT a.id_analisis, a.codigo, a.tipo, a.perfil, a.estado, o.url
FROM linksight.analisis a
JOIN linksight.autorizaciones au ON au.id_autorizacion = a.id_autorizacion
JOIN linksight.objetivos o ON o.id_objetivo = au.id_objetivo
WHERE a.estado IN ('pendiente','en_curso');
```

Hallazgos de un análisis:

```sql
SELECT h.id_hallazgo, h.severidad, t.nombre AS tipo, h.cwe_id, h.archivo AS url, h.estado, h.validado_ia
FROM linksight.hallazgos h
JOIN linksight.tipos_vulnerabilidad t ON t.id_tipo = h.id_tipo
WHERE h.id_analisis = ID
ORDER BY FIELD(h.severidad,'critica','alta','media','baja');
```

Prueba completa:

1. Crear un análisis **Express** contra `http://testphp.vulnweb.com`, marcando la casilla de autorización.
2. La página del informe debe pasar sola de **Pendiente** a **En curso** y después a **Completado**.
3. Ver los resultados, desplegar un hallazgo con **Ver detalle** y probar las exportaciones a Markdown y PDF.
4. Comprobar en la base de datos:

```
mariadb linksight -e "SELECT id_analisis, estado, perfil, finalizado_en FROM analisis ORDER BY id_analisis DESC LIMIT 3; SELECT accion, id_analisis FROM auditoria ORDER BY id_evento DESC LIMIT 5;"
```

5. Entrar con otra cuenta de cliente y comprobar que no ve ese análisis.

### Operaciones habituales

Parar un escaneo en curso:

```
systemctl stop linksight-scanner
pkill -u nuclei nuclei
```

Cancelar un análisis:

```sql
UPDATE linksight.analisis SET estado='fallido', finalizado_en=NOW() WHERE id_analisis=ID;
```

Relanzar los análisis que se quedaron `en_curso` al reiniciar el servicio:

```sql
UPDATE linksight.analisis SET estado='pendiente' WHERE estado='en_curso';
```

Repetir un análisis desde cero (primero se borran sus hallazgos para que no se dupliquen):

```sql
DELETE FROM linksight.hallazgos WHERE id_analisis=ID;
UPDATE linksight.analisis SET estado='pendiente', finalizado_en=NULL WHERE id_analisis=ID;
```

Cambiar la clave de Gemini:

```
nano /etc/linksight-scanner.env
systemctl restart linksight-scanner
```

## Fallos que nos dieron y cómo los arreglamos

*   **El escáner no tenía internet:** `apt update` daba *connection timed out*, aunque el contenedor tenía IP, puerta de enlace y DNS correctos y el ping funcionaba. El problema era la regla del router que reenvía el puerto 80 a la web: no tenía `-i eth0`, así que también capturaba el tráfico al puerto 80 que **salía** de la red interna y lo mandaba a Nginx, donde `FORWARD` lo descartaba. Lo solucionamos limitando la regla a la interfaz externa en `linksightCT`:
    ```
    iptables -t nat -D PREROUTING 1
    iptables -t nat -I PREROUTING 1 -i eth0 -p tcp --dport 80 -j DNAT --to-destination 10.10.10.2:80
    netfilter-persistent save
    ```
    El mismo fallo impedía actualizar por HTTP a todas las máquinas internas.
*   **Firewall de Proxmox:** el contenedor se creó con `firewall=1` en su interfaz. Lo desactivamos (`firewall=0`), porque el filtrado ya lo hacen iptables en el router y en el propio escáner.
*   **IP del escáner:** se le asignó la `10.10.10.6` con una reserva por MAC en Kea, y todas las referencias (usuario de MariaDB e `IP_ESCANER`) usan esa IP.
*   **No se podía conectar a la base de datos:** no existía ningún usuario de MariaDB para la IP del escáner. Creamos el usuario `escaner@10.10.10.6` con los permisos mínimos.
*   **`mysql: command not found`:** el contenedor no traía el cliente de MariaDB para probar la conexión. Lo instalamos con `apt install -y mariadb-client`.
*   **El servicio no arrancaba (`KeyError` con la clave):** la clave de Gemini se había puesto dentro de `worker.py`, en el lugar del nombre de la variable (`os.environ["AQ..."]`), así que el programa buscaba una variable que se llamaba como la clave. Dejamos `os.environ["GEMINI_API_KEY"]` en el código y la clave solo en el `.env`. Como la clave quedó visible en el log, **hay que borrarla en AI Studio y crear una nueva**.
*   **Análisis antiguos en cola:** al arrancar, el escáner cogió análisis de prueba que estaban en `pendiente` contra webs que no queríamos escanear. Paramos el servicio, los marcamos como `fallido` y caducamos sus autorizaciones (`valido_hasta = NOW()`) para que no se puedan volver a lanzar.
*   **Escaneos que se cortaban a la hora sin guardar nada:** dos análisis de la misma web se lanzaron a la vez y los dos llegaron al límite de 1 hora. La versión anterior perdía todos los hallazgos al agotarse el tiempo. Ahora se guardan los hallazgos parciales, y añadimos los perfiles para poder elegir la duración.
*   **Análisis fallido al escanear nuestra propia web:** desde dentro de la red, nuestro DNS resuelve `linksight.site` a una IP interna, y el escáner la rechaza a propósito para que no se pueda usar contra la red interna. No es un fallo.
*   **«Faltan módulos en la base de datos»:** la web buscaba los módulos por su nombre, pero en la base real el nombre estaba mal guardado por la codificación (`Inyeccin SQL`, sin la «ó»). Lo solucionamos buscando los módulos por su **número** (1, 2, 3, 4 y 6), que es lo que usa el escáner.
*   **«La selección de módulos no es válida»:** el servidor ya tenía el código nuevo, pero el navegador seguía usando el `app.js` antiguo, que enviaba el módulo Dependencias. Faltaba copiar el `index.html` nuevo, que cambia la versión de `app.js` (`app.js?v=...`) y obliga al navegador a descargarlo otra vez.
*   **«No se pudo guardar el análisis»:** la tabla `analisis` de la base real no tiene la columna `formato_informe`, que sí está en el esquema del repositorio. Lo descubrimos repitiendo el `INSERT` a mano dentro de una transacción con `ROLLBACK`, y lo solucionamos quitando esa columna del `INSERT`.
*   **Error 503 de Gemini que parecía depender de la cuenta:** con varias cuentas de cliente, Nuclei terminaba bien pero Google respondía `503 Service Unavailable` y el análisis quedaba como `fallido`, mientras que con la cuenta de administrador funcionaba. Revisamos `worker.py` y la petición a Gemini es **idéntica para cualquier usuario**: una sola clave global, el mismo modelo y las mismas cabeceras, y el código no lee el rol, la zona horaria ni las preferencias. Más tarde, el mismo análisis con una cuenta de cliente funcionó sin cambiar nada. La causa era una **saturación temporal de Gemini** (el 503 significa «modelo sobrecargado») que coincidió con las pruebas del cliente. Para que no vuelva a dejar análisis como fallidos añadimos los reintentos y el informe sin IA.

## Notas

- Los datos del recuadro «Qué revisará Nuclei» son una copia de `TAGS_MODULO` y `PERFILES` de `worker.py`. Si se cambia el escáner, hay que actualizar también `app.js`.
- Los perfiles **Normal** y **Profundo** lanzan pruebas intrusivas y de fuzzing: usarlos solo en webs propias o con autorización expresa del propietario.
- No conviene lanzar dos análisis de la misma web a la vez.
- Para que un escaneo vaya más rápido: usar el perfil Express, elegir menos módulos o dar más CPU y RAM al contenedor y subir `MAX_ESCANEOS`. No conviene subir mucho las peticiones por segundo, porque muchas webs bloquean la IP del escáner.
- La estructura de la base de datos sin datos está en `linksight_estructura.sql`. **No se debe subir al repositorio un volcado con datos**: incluye los hashes de contraseñas y los secretos TOTP de los usuarios.
- Pendiente: guardar el informe completo en la base de datos para poder mostrarlo en la web.
