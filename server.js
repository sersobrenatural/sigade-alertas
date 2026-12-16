/**
 * server.js - Punto de entrada de la aplicación SIGADE Alertas
 * 
 * Este archivo inicializa el servidor Express y establece la conexión
 * inicial con la base de datos Oracle de SIGADE.
 */

require('dotenv').config();
const app = require('./src/app');
const { testConnection } = require('./src/config/database');
const logger = require('./src/utils/logger');

const PORT = process.env.APP_PORT || 3000;

async function startServer() {
    try {
        // Verificar conexión a Oracle antes de iniciar
        logger.info('Verificando conexión a Oracle...');
        await testConnection();
        logger.info('✅ Conexión a Oracle establecida correctamente');

        // Iniciar servidor HTTP
        app.listen(PORT, () => {
            logger.info(`🚀 Servidor SIGADE Alertas corriendo en: http://localhost:${PORT}`);
            logger.info(`📧 Servidor SMTP: ${process.env.SMTP_HOST}:${process.env.SMTP_PORT}`);
            logger.info(`🔗 Oracle: ${process.env.ORACLE_HOST}:${process.env.ORACLE_PORT}/${process.env.ORACLE_SID}`);
            logger.info(`📊 Ambiente: ${process.env.NODE_ENV || 'development'}`);
        });
    } catch (error) {
        logger.error('❌ Error al iniciar el servidor:', error.message);
        process.exit(1);
    }
}

// Manejo de errores no capturados
process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
    logger.error('Uncaught Exception:', error.message);
    process.exit(1);
});

// Iniciar
startServer();