# Dominio linksight.site y publicación de la web con Cloudflare Tunnel

## Qué se ha hecho

1. Se compró el dominio `linksight.site` en Hostinger.
2. Se añadió el dominio a Cloudflare con el plan Free.
3. En Hostinger se cambiaron los nameservers por los de Cloudflare, para que el DNS público del dominio lo gestione Cloudflare.
4. Se creó un contenedor LXC (`tunelcloudflare`, `10.10.10.16`) y se instaló cloudflared.
5. Se creó el túnel `linksight` desde el panel de Cloudflare y se conectó el contenedor con el token.
6. Se añadieron las rutas `linksight.site` y `www.linksight.site` hacia Nginx (`10.10.10.2:80`).
7. Se activó HTTPS con el certificado gratuito de Cloudflare.

## Por qué un túnel

El servidor está detrás del firewall del instituto y del router `linksightCT`, así que no tiene una IP pública propia a la que apuntar el dominio. Con Cloudflare Tunnel, el contenedor `tunelcloudflare` abre una conexión **de salida** hacia Cloudflare y la mantiene abierta. Cuando alguien entra en `linksight.site`, Cloudflare manda la petición por esa conexión y cloudflared la pasa a Nginx.

Ventajas:

- No hace falta abrir puertos ni hacer DNAT para la web.
- No se expone la IP del servidor.
- Cloudflare pone el certificado SSL, así que la web va por HTTPS sin configurar certificados en Nginx.

## 1. Compra del dominio

Se compró `linksight.site` en Hostinger por un año (registrado el 25/11/2026, caduca el 25/11/2027). Hostinger trae activada la protección de privacidad, así que los datos del titular no aparecen en el WHOIS.

Al comprarlo, el dominio usa los nameservers de Hostinger (`pixel.dns-parking.com` y `byte.dns-parking.com`) y apunta a una página de parking de Hostinger (`2.57.91.91`).

## 2. Dominio en Cloudflare

1. En Cloudflare: *Add a domain* → `linksight.site` → plan **Free**.
2. Cloudflare asignó dos nameservers: `alina.ns.cloudflare.com` y `ezra.ns.cloudflare.com`.

3. En hPanel de Hostinger: *Dominios → linksight.site → DNS / Nameservers → Cambiar nameservers*. Se quitaron los de Hostinger y se pusieron los dos de Cloudflare.
4. Se comprobó que el dominio no tenía DNSSEC activo (si no, Cloudflare no puede activar la zona).
5. En Cloudflare (*Overview*) se pulsó **Check nameservers now** y se esperó a que la zona pasara de **Pending** a **Active**.

## 3. Instalación de cloudflared (LXC tunelcloudflare)

El contenedor está en `vmbr1` con IP `10.10.10.16`, gateway `10.10.10.1` y DNS `10.10.10.15`. Sale a internet por el MASQUERADE del router.

```
mkdir -p --mode=0755 /usr/share/keyrings
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg | tee /usr/share/keyrings/cloudflare-main.gpg >/dev/null
echo 'deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared any main' | tee /etc/apt/sources.list.d/cloudflared.list
apt update && apt install -y cloudflared
```

Antes de seguir se comprobó que el contenedor llega a Nginx:

```
curl -I http://10.10.10.2
```

## 4. Creación del túnel

En el panel de Cloudflare: *Zero Trust → Networks → Tunnels → Create a tunnel → Cloudflared*, con el nombre `linksight`. El panel da un comando con un token para conectar el equipo.

El servicio de cloudflared lee el token de un fichero:

```
mkdir -p /etc/cloudflared
echo "TOKEN" > /etc/cloudflared/token
chmod 600 /etc/cloudflared/token
systemctl daemon-reload
systemctl enable --now cloudflared
```

Línea que ejecuta el servicio:

```
/usr/bin/cloudflared --no-autoupdate tunnel run --token-file /etc/cloudflared/token
```

ID del túnel: `82fb3687-f5da-4a02-b5f2-f4b3be127b53`. En el panel, el túnel aparece como **Healthy**.

## 5. Rutas del túnel

En el túnel: *Add a route → Published application*.

- `linksight.site` (subdominio vacío), tipo HTTP, URL `10.10.10.2:80`.
- `www.linksight.site`, tipo HTTP, URL `10.10.10.2:80`.

Al crear las rutas, Cloudflare crea los registros DNS del dominio:

```
CNAME  linksight.site  82fb3687-f5da-4a02-b5f2-f4b3be127b53.cfargotunnel.com  Proxied
CNAME  www             82fb3687-f5da-4a02-b5f2-f4b3be127b53.cfargotunnel.com  Proxied
```

El CNAME a `cfargotunnel.com` es lo que le dice a Cloudflare que el tráfico de ese nombre vaya por el túnel. Tiene que estar en **Proxied** (nube naranja).

## 6. Nginx (MV web)

```
sed -i 's/server_name .*/server_name linksight.site www.linksight.site;/' /etc/nginx/sites-available/default
nginx -t
systemctl reload nginx
```

## 7. HTTPS

El certificado lo pone Cloudflare (Universal SSL, cubre `linksight.site` y `*.linksight.site`). Entre Cloudflare y el contenedor el tráfico va cifrado por el túnel, y de cloudflared a Nginx va por HTTP dentro de la red interna.

En el panel de Cloudflare se configuró:

- *SSL/TLS → Overview*: modo **Full**.
- *SSL/TLS → Edge Certificates*: **Always Use HTTPS** y **Automatic HTTPS Rewrites** activados.

## Problemas que hubo

- **cloudflared no arrancaba** (`activating (auto-restart)` con `status=255`): no existía `/etc/cloudflared/token`. Se creó el fichero con el token del panel y se reinició el servicio.
- **Al entrar en la web salía la página de Hostinger**: al añadir el dominio, Cloudflare importó el registro A `2.57.91.91` (parking de Hostinger) y el CNAME de `www`, y no dejaban crear los del túnel. Se borraron los dos registros y se volvieron a crear las rutas, que generaron los CNAME del túnel.
- **`DNS_PROBE_FINISHED_NXDOMAIN` y respuesta `fd10:aec2:5dae::`**: la zona estaba en **Pending**, así que Cloudflare no aplicaba el proxy y el CNAME del túnel devolvía una IP privada. Se forzó la comprobación con *Check nameservers now* y se esperó a que la zona pasara a **Active**.

## Comprobación

Estado del túnel, desde `tunelcloudflare`:

```
systemctl status cloudflared
```

Nameservers e IPs del dominio, desde Windows:

```
nslookup -type=NS linksight.site 1.1.1.1
nslookup linksight.site alina.ns.cloudflare.com
```

Resultado:

```
linksight.site  nameserver = alina.ns.cloudflare.com
linksight.site  nameserver = ezra.ns.cloudflare.com

Nombre:  linksight.site
Addresses:  2606:4700:3033::ac43:a6b1
          2606:4700:3036::6815:bac
          104.21.11.172
          172.67.166.177
```

Las IPs son de Cloudflare, así que el dominio pasa por su proxy y por el túnel. La web carga desde fuera en `https://linksight.site`.

HTTPS:

```
curl -I http://linksight.site
curl -I https://linksight.site
```

El primero devuelve una redirección `301` a `https://` y el segundo `200`.

## Notas

- El DNS público lo gestiona Cloudflare y el interno BIND9 ([DNS interno con BIND9](./dns-bind9.md)). Cloudflare no consulta nunca a BIND9.
- El DNAT del puerto 80 del router no es necesario para la web, porque el túnel funciona con una conexión de salida. Se ha dejado igualmente, junto con el del puerto 3000 de Grafana.
- La red del instituto puede filtrar los dominios nuevos. Para probar la web desde fuera es mejor usar el móvil con datos.
- El estado del dominio se puede mirar en [lookup.icann.org](https://lookup.icann.org). `clientTransferProhibited` y `addPeriod` son normales en un dominio recién registrado.
- El token del túnel no se sube al repositorio.
