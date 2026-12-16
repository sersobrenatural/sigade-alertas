# SIGADE Alertas - Sistema de Alertas Tempranas

Sistema de monitoreo y alertas automáticas para vencimientos de deuda pública, integrado con SIGADE/DMFAS.

## 🎯 Características

- ✅ Dashboard web en tiempo real
- ✅ Monitoreo de **TODOS** los instrumentos y tramos
- ✅ Alertas automáticas por email (diarias)
- ✅ Clasificación por criticidad (Crítico, Alto, Medio, Bajo)
- ✅ Soporte para Principal/Intereses y Comisiones
- ✅ Conexión directa a Oracle 19c (SIGADE/DMFAS)
- ✅ Integración con Mailcow (servidor de correo institucional)

## 📋 Requisitos

- Node.js >= 20.0.0
- Acceso a la base de datos Oracle de SIGADE (puerto 1521)
- Servidor SMTP (Mailcow)

## 🚀 Instalación

1. Clonar el repositorio:
```bash
git clone https://github.com/sersobrenatural/sigade-alertas.git
cd sigade-alertas