/**
 * oracleService.js - Servicios de consulta a Oracle SIGADE
 * 
 * Consulta TODOS los instrumentos y tramos de la base de datos
 */

const { getConnection } = require('../config/database');
const logger = require('../utils/logger');

/**
 * Obtener todos los vencimientos de Principal e Intereses próximos
 * (Sin filtro de instrumento ni tramo - cubre toda la base de datos)
 */
async function getVencimientosProximos(dias = 90) {
    let connection;
    try {
        connection = await getConnection();
        
        const query = `
            SELECT 
                v.LO_NO AS INSTRUMENTO,
                v.TRA_NO AS TRAMO,
                TO_CHAR(v.D_SCH, 'DD/MM/YYYY') AS FECHA_VENCIMIENTO,
                v.AMT_UNPAID AS MONTO_PENDIENTE,
                l.CU_BASE AS MONEDA,
                l.NAME AS NOMBRE_PRESTAMO,
                TRUNC(v.D_SCH) - TRUNC(SYSDATE) AS DIAS_RESTANTES,
                v.CD_SCH_PMT_STAT AS ESTADO
            FROM DMFAS.SCH_DEBT_SERV_PMTS v
            JOIN DMFAS.LOANS l ON v.LO_NO = l.LO_NO
            WHERE v.AMT_UNPAID > 0
              AND v.D_SCH >= TRUNC(SYSDATE)
              AND v.D_SCH <= TRUNC(SYSDATE) + :dias
              AND v.CD_SCH_PMT_STAT = '1'
            ORDER BY v.D_SCH ASC
        `;
        
        const result = await connection.execute(query, { dias });
        logger.info(`Consultados ${result.rows.length} vencimientos próximos`);
        
        return result.rows;
    } catch (error) {
        logger.error('Error en getVencimientosProximos:', error.message);
        throw error;
    } finally {
        if (connection) {
            try { await connection.close(); } catch (e) {}
        }
    }
}

/**
 * Obtener todas las comisiones próximas
 * (Sin filtro de instrumento ni tramo)
 */
async function getComisionesProximas(dias = 90) {
    let connection;
    try {
        connection = await getConnection();
        
        const query = `
            SELECT 
                s.TRA_LO_NO AS INSTRUMENTO,
                s.TRA_NO AS TRAMO,
                TO_CHAR(s.D_SCH, 'DD/MM/YYYY') AS FECHA_VENCIMIENTO,
                s.AMT_UNPAID AS MONTO_PENDIENTE,
                s.CU_PMT AS MONEDA,
                l.NAME AS NOMBRE_PRESTAMO,
                TRUNC(s.D_SCH) - TRUNC(SYSDATE) AS DIAS_RESTANTES,
                s.CD_SCH_PMT_STAT AS ESTADO
            FROM DMFAS.SCH_COM_PMTS s
            JOIN DMFAS.LOANS l ON s.TRA_LO_NO = l.LO_NO
            WHERE s.AMT_UNPAID > 0
              AND s.D_SCH >= TRUNC(SYSDATE)
              AND s.D_SCH <= TRUNC(SYSDATE) + :dias
              AND s.CD_SCH_PMT_STAT = '1'
            ORDER BY s.D_SCH ASC
        `;
        
        const result = await connection.execute(query, { dias });
        logger.info(`Consultadas ${result.rows.length} comisiones próximas`);
        
        return result.rows;
    } catch (error) {
        logger.error('Error en getComisionesProximas:', error.message);
        throw error;
    } finally {
        if (connection) {
            try { await connection.close(); } catch (e) {}
        }
    }
}

/**
 * Obtener resumen estadístico
 */
async function getResumen(dias = 90) {
    let connection;
    try {
        connection = await getConnection();
        
        const query = `
            SELECT 
                COUNT(*) AS TOTAL,
                SUM(CASE WHEN TRUNC(v.D_SCH) - TRUNC(SYSDATE) <= 7 THEN 1 ELSE 0 END) AS CRITICOS,
                SUM(CASE WHEN TRUNC(v.D_SCH) - TRUNC(SYSDATE) BETWEEN 8 AND 30 THEN 1 ELSE 0 END) AS ALTOS,
                SUM(CASE WHEN TRUNC(v.D_SCH) - TRUNC(SYSDATE) BETWEEN 31 AND 60 THEN 1 ELSE 0 END) AS MEDIOS,
                SUM(CASE WHEN TRUNC(v.D_SCH) - TRUNC(SYSDATE) BETWEEN 61 AND 90 THEN 1 ELSE 0 END) AS BAJOS,
                SUM(v.AMT_UNPAID) AS MONTO_TOTAL
            FROM DMFAS.SCH_DEBT_SERV_PMTS v
            WHERE v.AMT_UNPAID > 0
              AND v.D_SCH >= TRUNC(SYSDATE)
              AND v.D_SCH <= TRUNC(SYSDATE) + :dias
              AND v.CD_SCH_PMT_STAT = '1'
        `;
        
        const result = await connection.execute(query, { dias });
        return result.rows[0];
    } catch (error) {
        logger.error('Error en getResumen:', error.message);
        throw error;
    } finally {
        if (connection) {
            try { await connection.close(); } catch (e) {}
        }
    }
}

module.exports = {
    getVencimientosProximos,
    getComisionesProximas,
    getResumen
};