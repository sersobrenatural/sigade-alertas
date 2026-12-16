/**
 * database.js - Configuración y pool de conexiones a Oracle
 */

const oracledb = require('oracledb');
const logger = require('../utils/logger');

// Configuración de conexión (Thin Mode - no requiere Instant Client)
const dbConfig = {
    user: process.env.ORACLE_USER,
    password: process.env.ORACLE_PASSWORD,
    connectString: `${process.env.ORACLE_HOST}:${process.env.ORACLE_PORT}/${process.env.ORACLE_SID}`
};

// Configurar pool de conexiones
const poolConfig = {
    poolMin: 2,
    poolMax: 10,
    poolIncrement: 1,
    poolTimeout: 60
};

/**
 * Crear pool de conexiones al iniciar
 */
async function createPool() {
    try {
        await oracledb.createPool({ ...dbConfig, ...poolConfig });
        logger.info('✅ Pool de conexiones Oracle creado');
    } catch (error) {
        logger.error('❌ Error al crear pool de conexiones:', error.message);
        throw error;
    }
}

/**
 * Obtener conexión del pool
 */
async function getConnection() {
    try {
        const connection = await oracledb.getConnection();
        return connection;
    } catch (error) {
        logger.error('Error al obtener conexión:', error.message);
        throw error;
    }
}

/**
 * Probar conexión (usado al iniciar)
 */
async function testConnection() {
    let connection;
    try {
        connection = await oracledb.getConnection(dbConfig);
        const result = await connection.execute('SELECT 1 FROM DUAL');
        logger.info('Conexión a Oracle verificada:', result.rows);
        return true;
    } finally {
        if (connection) await connection.close();
    }
}

/**
 * Cerrar pool al detener la aplicación
 */
async function closePool() {
    try {
        await oracledb.getPool().close(10);
        logger.info('Pool de conexiones cerrado');
    } catch (error) {
        logger.error('Error al cerrar pool:', error.message);
    }
}

// Inicializar pool al cargar el módulo
createPool().catch(err => {
    logger.error('Error inicializando pool:', err.message);
});

module.exports = {
    getConnection,
    testConnection,
    closePool,
    dbConfig
};