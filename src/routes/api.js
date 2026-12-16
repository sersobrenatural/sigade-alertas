/**
 * api.js - Rutas de la API REST
 */

const express = require('express');
const router = express.Router();
const oracleService = require('../services/oracleService');
const emailService = require('../services/emailService');
const logger = require('../utils/logger');

/**
 * GET /api/vencimientos
 * Obtener todos los vencimientos próximos (todos los instrumentos y tramos)
 */
router.get('/vencimientos', async (req, res) => {
    try {
        const dias = parseInt(req.query.dias) || parseInt(process.env.ALERT_DAYS) || 90;
        const data = await oracleService.getVencimientosProximos(dias);
        
        res.json({ 
            success: true, 
            count: data.length,
            dias: dias,
            data 
        });
    } catch (error) {
        logger.error('Error en /api/vencimientos:', error.message);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

/**
 * GET /api/comisiones
 * Obtener todas las comisiones próximas (todos los instrumentos y tramos)
 */
router.get('/comisiones', async (req, res) => {
    try {
        const dias = parseInt(req.query.dias) || parseInt(process.env.ALERT_DAYS) || 90;
        const data = await oracleService.getComisionesProximas(dias);
        
        res.json({ 
            success: true, 
            count: data.length,
            dias: dias,
            data 
        });
    } catch (error) {
        logger.error('Error en /api/comisiones:', error.message);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

/**
 * GET /api/resumen
 * Obtener resumen estadístico
 */
router.get('/resumen', async (req, res) => {
    try {
        const dias = parseInt(req.query.dias) || parseInt(process.env.ALERT_DAYS) || 90;
        const resumen = await oracleService.getResumen(dias);
        
        res.json({ 
            success: true, 
            data: resumen 
        });
    } catch (error) {
        logger.error('Error en /api/resumen:', error.message);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// POST /api/enviar-alerta
router.post('/enviar-alerta', async (req, res) => {
    try {
        const resultado = await emailService.enviarAlertaInteligente();
        res.json({ 
            success: true, 
            mensaje: resultado 
        });
    } catch (error) {
        logger.error('Error en /api/enviar-alerta:', error.message);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

/**
 * GET /api/health
 * Verificar estado del sistema
 */
router.get('/health', async (req, res) => {
    try {
        const { getConnection } = require('../config/database');
        const connection = await getConnection();
        await connection.close();
        
        res.json({ 
            success: true, 
            status: 'ok',
            timestamp: new Date().toISOString(),
            database: 'connected'
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            status: 'error',
            error: error.message
        });
    }
});

/**
 * GET /api/config
 * Devuelve la configuración del sistema (SIN credenciales sensibles)
 */
router.get('/config', (req, res) => {
    res.json({
        success: true,
        config: {
            // Base de datos (sin password)
            database: {
                host: process.env.ORACLE_HOST,
                port: process.env.ORACLE_PORT,
                sid: process.env.ORACLE_SID,
                user: process.env.ORACLE_USER
            },
            // Email (sin password)
            email: {
                smtpHost: process.env.SMTP_HOST,
                smtpPort: process.env.SMTP_PORT,
                smtpUser: process.env.SMTP_USER,
                emailTo: process.env.EMAIL_TO,
                emailFrom: process.env.EMAIL_FROM
            },
            // Aplicación
            app: {
                port: process.env.APP_PORT,
                alertDays: process.env.ALERT_DAYS,
                env: process.env.NODE_ENV,
                nodeVersion: process.version,
                appVersion: 'v1.0.0'
            }
        }
    });
});

module.exports = router;