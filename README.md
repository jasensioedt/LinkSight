<div align="center">

<img src="./web/assets/linksight.png" alt="Logo de LinkSight" width="380">

### Auditoría de seguridad web y administración de sistemas

[![PHP](https://img.shields.io/badge/PHP-777BB4?style=flat-square&logo=php&logoColor=white)](#)
[![Nginx](https://img.shields.io/badge/Nginx-009639?style=flat-square&logo=nginx&logoColor=white)](#)
[![MariaDB](https://img.shields.io/badge/MariaDB-003545?style=flat-square&logo=mariadb&logoColor=white)](#)
[![Rclone](https://img.shields.io/badge/Rclone-5575AA?style=flat-square)](#)

**Una aplicación web para gestionar solicitudes de auditoría y centralizar la documentación del proyecto.**

</div>

---

## 📌 Sobre el proyecto

LinkSight es un proyecto para gestionar auditorías de seguridad web. La aplicación permite crear solicitudes de análisis y almacenar sus datos en MariaDB.

El repositorio también incluye documentación sobre el alcance, la arquitectura, el modelo de amenazas, el bastión, el hardening y las copias de seguridad.

> **Uso responsable:** utiliza LinkSight únicamente para analizar sistemas propios o aquellos para los que tengas autorización explícita. La ejecución automática de análisis todavía no está implementada.

## 📚 Documentación

| Documento | Contenido |
|---|---|
| [Alcance de detección](./docs/alcance.md) | Objetivos, tipos de problemas contemplados y limitaciones. |
| [Arquitectura de red](./docs/arquitectura/arquitectura.md) | Diseño de red y equipos del proyecto. |
| [Modelo de amenazas](./docs/amenazas.md) | Riesgos considerados en el proyecto. |
| [Hardening](./docs/hardening/hardening.md) | Medidas de configuración segura. |
| [Instalación del bastión](./docs/bastion/instalacion_bastion.md) | Preparación del bastión. |
| [Arquitectura del software](./docs/arquitectura/ArquitecturaSW.md) | Documentación de la arquitectura del software. |
| [Despliegue de la aplicación](./web/README.md) | Documentación técnica del despliegue y la configuración de la aplicación. |
| [Copias de seguridad con Rclone](./docs/backups/backups-rclone.md) | Documentación de las copias de seguridad. |
| [Red interna con LXC + iptables](./docs/arquitectura/red_interna.md) | Diseño de la red interna, NAT y reenvío de tráfico entre el contenedor LXC y la MV Nginx. |
| [Logs automáticos de Proxmox a Discord](./docs/logs/logs_automaticos.md) | Notificaciones automáticas de los logs de backup mediante webhooks de Discord. |
| [Monitorización con Grafana y Prometheus](./docs/grafana/monitorizacion.md) | Monitorización de los recursos de Proxmox y estadísticas del firewall iptables (paquetes bloqueados, DNAT y tráfico). |
| [Servidor DHCP con Kea](./docs/dhcp/kea-dhcp.md) | Asignación de IPs de la red interna `10.10.10.0/24` con reservas por MAC para cada máquina. |
| [DNS interno con BIND9](./docs/dns/bind9_dns.md) | Servidor DNS de la red interna con las zonas directa e inversa de `linksight.site`. |
| [Dominio y Cloudflare Tunnel](./docs/cloudflare/tunel_cloudflare.md) | Compra del dominio `linksight.site` en Hostinger y publicación de la web con HTTPS mediante un túnel de Cloudflare. |
| [Escáner de vulnerabilidades](./docs/Escaner/integracion_escaner.md) | Contenedor del escáner con Nuclei y generación de informes con Gemini. |

## 🧰 Tecnologías

| Componente | Tecnología |
|---|---|
| Interfaz web | HTML |
| API | PHP |
| Servidor web y proxy | Nginx |
| Base de datos | MariaDB |
| Copias de seguridad | Rclone |

## 🚀 Despliegue

Consulta la [documentación de despliegue](./web/README.md) para ver la información técnica de configuración de la aplicación.

## 🗂️ Estructura del repositorio

```text
LinkSight/
├── database/                   # Esquema, migraciones, seeds y scripts de MariaDB
├── docs/                       # Documentación técnica
│   ├── arquitectura/           # Arquitectura de red y del software
│   ├── backups/                # Copias de seguridad con Rclone
│   ├── bastion/                # Instalación del bastión
│   ├── cloudflare/             # Dominio y túnel de Cloudflare
│   ├── dhcp/                   # Servidor DHCP con Kea
│   ├── diseno/                 # Material de diseño
│   ├── dns/                    # DNS interno con BIND9
│   ├── Escaner/                # Escáner de vulnerabilidades
│   ├── grafana/                # Monitorización con Grafana y Prometheus
│   ├── hardening/              # Configuración segura
│   ├── logs/                   # Logs automáticos a Discord
│   └── img/                    # Logos e imágenes de la documentación
├── web/                        # Aplicación y archivos de despliegue
├── CHANGELOG.md
└── README.md
```

## 👥 Autores

- **Joel Asensio Chavarría** — [@jasensioedt](https://github.com/jasensioedt)
- **Aleix Nicolás** — [@aleixnic](https://github.com/aleixnic)
