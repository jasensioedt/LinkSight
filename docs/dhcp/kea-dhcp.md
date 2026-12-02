# Servidor DHCP con Kea

## Esquema

```
WAN (vmbr0, 192.168.111.0/24)
        |
      eth0
   [ linksightCT - iptables + Kea DHCP ]
      eth1  (10.10.10.1/24)
        |
   LAN interna (vmbr1, 10.10.10.0/24)
        |
   Web, BD, Bastion, Grafana, DNS, Backups, túnel Cloudflare
```

## Qué se ha hecho

1. Se instaló Kea DHCPv4 en el contenedor `linksightCT`, el mismo que hace de router y firewall de la red interna.
2. Se configuró Kea para escuchar solo en `eth1`, la interfaz de la LAN interna (`vmbr1`), y no repartir IPs hacia la WAN.
3. Se definió la subred `10.10.10.0/24` con un pool de direcciones, gateway y servidor DNS.
4. Se añadieron reservas por MAC para que cada máquina del proyecto reciba siempre la misma IP.
5. Se guardan las concesiones en un fichero CSV persistente.

## Instalación

```
apt update
apt install kea-dhcp4-server
```

## Configuración

Archivo `/etc/kea/kea-dhcp4.conf`:

```json
{
  "Dhcp4": {
    "interfaces-config": {
      "interfaces": ["eth1"]
    },
    "lease-database": {
      "type": "memfile",
      "persist": true,
      "name": "/var/lib/kea/kea-leases4.csv"
    },
    "valid-lifetime": 3600,
    "subnet4": [
      {
        "id": 1,
        "subnet": "10.10.10.0/24",
        "pools": [
          { "pool": "10.10.10.2 - 10.10.10.20" }
        ],
        "option-data": [
          { "name": "routers", "data": "10.10.10.1" },
          { "name": "domain-name-servers", "data": "10.10.10.15" }
        ],
        "reservations": [
          { "hw-address": "bc:24:11:95:6e:9f", "ip-address": "10.10.10.2", "hostname": "Web" },
          { "hw-address": "bc:24:11:46:28:73", "ip-address": "10.10.10.3", "hostname": "BD" },
          { "hw-address": "bc:24:11:0e:ef:6e", "ip-address": "10.10.10.4", "hostname": "Bastion" },
          { "hw-address": "bc:24:11:D5:6D:03", "ip-address": "10.10.10.10", "hostname": "Backups" },
          { "hw-address": "bc:24:11:76:CB:0B", "ip-address": "10.10.10.5", "hostname": "Grafana" },
          { "hw-address": "bc:24:11:13:9B:CF", "ip-address": "10.10.10.15", "hostname": "DNS" },
          { "hw-address": "bc:24:11:B0:22:7E", "ip-address": "10.10.10.16", "hostname": "tunel cloudflare" }
        ]
      }
    ]
  }
}
```

### Qué hace cada parámetro

| Parámetro | Función |
|---|---|
| `interfaces: ["eth1"]` | Kea solo atiende peticiones DHCP de la red interna. |
| `lease-database` (`memfile`, `persist: true`) | Guarda las concesiones en `/var/lib/kea/kea-leases4.csv` para que se conserven tras reiniciar el servicio. |
| `valid-lifetime: 3600` | Cada concesión dura 1 hora; los clientes la renuevan antes de que caduque. |
| `subnet: 10.10.10.0/24` | Red interna a la que da servicio. |
| `pool: 10.10.10.2 - 10.10.10.20` | Rango de IPs que se pueden asignar. |
| `routers: 10.10.10.1` | Gateway que reciben los clientes (la `eth1` del contenedor). |
| `domain-name-servers: 10.10.10.15` | Servidor DNS que reciben los clientes. |
| `reservations` | IP fija para cada máquina según su dirección MAC. |

## Reservas

| Máquina | MAC | IP |
|---|---|---|
| Web | `bc:24:11:95:6e:9f` | `10.10.10.2` |
| BD | `bc:24:11:46:28:73` | `10.10.10.3` |
| Bastion | `bc:24:11:0e:ef:6e` | `10.10.10.4` |
| Grafana | `bc:24:11:76:CB:0B` | `10.10.10.5` |
| Backups | `bc:24:11:D5:6D:03` | `10.10.10.10` |
| DNS | `bc:24:11:13:9B:CF` | `10.10.10.15` |
| Túnel Cloudflare | `bc:24:11:B0:22:7E` | `10.10.10.16` |

La MAC de cada máquina se consulta en Proxmox, en *Hardware → Network Device* (MV) o *Network* (CT).

## Puesta en marcha

Comprobar la sintaxis antes de arrancar:

```
kea-dhcp4 -t /etc/kea/kea-dhcp4.conf
```

Activar y reiniciar el servicio:

```
systemctl enable kea-dhcp4-server
systemctl restart kea-dhcp4-server
systemctl status kea-dhcp4-server --no-pager
```

## Verificación

Concesiones entregadas:

```
cat /var/lib/kea/kea-leases4.csv
```

Logs del servicio:

```
journalctl -u kea-dhcp4-server -n 30 --no-pager
```

En un cliente, renovar la IP y comprobarla:

```
dhclient -r && dhclient
ip -br a
ip r
```
