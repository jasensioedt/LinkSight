# DNS interno con BIND9

## Qué se ha hecho

1. Se creó un contenedor LXC para el DNS en `vmbr1`, con IP `10.10.10.15/24` y gateway `10.10.10.1`.
2. Se instaló BIND9 y se configuró como DNS de la red interna.
3. Se creó la zona directa `linksight.site` y la zona inversa `10.10.10.in-addr.arpa`.
4. Se configuraron los reenviadores (`1.1.1.1` y `8.8.8.8`) para que también resuelva los dominios de internet.
5. Se cambió el DNS de las máquinas de la red para que usen `10.10.10.15`.

La zona se llama igual que el dominio público (`linksight.site`). Desde la red interna, BIND9 responde con la IP privada de la web (`10.10.10.2`), y desde internet responde Cloudflare. Los dos DNS son independientes: BIND9 está en una IP privada y solo atiende a la red `10.10.10.0/24`.

## 1. Instalación

```
apt update
apt install -y bind9 bind9-utils dnsutils
```

## 2. Opciones

Fichero `/etc/bind/named.conf.options`:

```
options {
    directory "/var/cache/bind";
    listen-on { 127.0.0.1; 10.10.10.15; };
    listen-on-v6 { none; };
    allow-query { localhost; 10.10.10.0/24; };
    recursion yes;
    allow-recursion { localhost; 10.10.10.0/24; };
    forwarders { 1.1.1.1; 8.8.8.8; };
    dnssec-validation auto;
};
```

- `listen-on`: el servicio solo escucha en localhost y en la IP del contenedor.
- `allow-query`: solo responde a la red interna.
- `recursion` y `allow-recursion`: resuelve dominios externos, pero solo para la red interna.
- `forwarders`: las consultas que no son de la zona se reenvían a Cloudflare y Google.

## 3. Zonas

Fichero `/etc/bind/named.conf.local`:

```
zone "linksight.site" {
    type master;
    file "/etc/bind/db.linksight.site";
};

zone "10.10.10.in-addr.arpa" {
    type master;
    file "/etc/bind/db.10.10.10";
};
```

### Zona directa

Fichero `/etc/bind/db.linksight.site`:

```
$TTL 604800
@   IN  SOA ns1.linksight.site. admin.linksight.site. (
        2026112505
        604800
        86400
        2419200
        604800 )
@       IN  NS  ns1.linksight.site.
@       IN  A   10.10.10.2
ns1     IN  A   10.10.10.15
router  IN  A   10.10.10.1
web     IN  A   10.10.10.2
tunnel  IN  A   10.10.10.16
www     IN  CNAME web
```

### Zona inversa

Fichero `/etc/bind/db.10.10.10`:

```
$TTL 604800
@   IN  SOA ns1.linksight.site. admin.linksight.site. (
        2026112505
        604800
        86400
        2419200
        604800 )
@   IN  NS  ns1.linksight.site.
1   IN  PTR router.linksight.site.
2   IN  PTR web.linksight.site.
15  IN  PTR ns1.linksight.site.
16  IN  PTR tunnel.linksight.site.
```

La zona directa tiene `linksight.site` y `web` apuntando a la web (`10.10.10.2`), `www` como alias de `web`, y un registro para el DNS (`ns1`), el router y el túnel.

## 4. Arranque

```
named-checkconf
named-checkzone linksight.site /etc/bind/db.linksight.site
named-checkzone 10.10.10.in-addr.arpa /etc/bind/db.10.10.10
systemctl restart named
systemctl enable named
```

Cada vez que se cambia una zona hay que subir el serial (formato `AAAAMMDDNN`) y recargar:

```
rndc reload
```

## 5. Clientes

En las máquinas con netplan (MV web):

```
      nameservers:
        addresses: [10.10.10.15]
        search: [linksight.site]
```

```
netplan apply
```

En los contenedores:

```
echo -e "nameserver 10.10.10.15\nsearch linksight.site" > /etc/resolv.conf
```

## Comprobación

Desde cualquier máquina de la red interna:

```
dig @10.10.10.15 linksight.site
dig @10.10.10.15 www.linksight.site
dig @10.10.10.15 -x 10.10.10.2
dig @10.10.10.15 google.com
```

Resultado: `linksight.site` y `www.linksight.site` devuelven `10.10.10.2`, la inversa devuelve `web.linksight.site` y `google.com` se resuelve a través de los reenviadores.

## Notas

- Al principio el DNS iba a ir en el router (`10.10.10.1`) con el dominio `linksight.local`, pero al final se puso en un contenedor propio y con el mismo nombre que el dominio público.
- Como el DNS no está en el router, no hace falta abrir el puerto 53 en el INPUT de `linksightCT`. El tráfico DNS va entre máquinas de la misma red y no pasa por el router.
- Si se añade una máquina nueva a la red, hay que crear su registro A en la zona directa y su PTR en la inversa.
