// src/services/alertStateManager.js
const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

const STATE_FILE = path.join(__dirname, '../../alerts_state.json');

/**
 * Cargar estado anterior desde archivo
 */
function loadState() {
    try {
        if (fs.existsSync(STATE_FILE)) {
            const data = fs.readFileSync(STATE_FILE, 'utf8');
            return JSON.parse(data);
        }
    } catch (error) {
        logger.error('Error al cargar estado:', error.message);
    }
    return { lastCheck: null, vencimientos: [], lastAlertDate: null };
}

/**
 * Guardar estado actual
 */
function saveState(state) {
    try {
        fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
    } catch (error) {
        logger.error('Error al guardar estado:', error.message);
    }
}

/**
 * Clasificar vencimiento por urgencia
 */
function getNivel(dias) {
    if (dias <= 7) return 'CRITICO';
    if (dias <= 30) return 'ALTO';
    if (dias <= 60) return 'MEDIO';
    return 'BAJO';
}

function detectarCambios(vencimientosActuales, estadoAnterior) {
    const cambios = {
        nuevosCriticos: [],
        cambiosCategoria: [],
        totalActuales: vencimientosActuales.length,
        totalAnteriores: estadoAnterior.vencimientos.length,
        hayCambios: false
    };

    // Si es la primera ejecución, convertir arrays a objetos
    if (!estadoAnterior.lastCheck) {
        cambios.hayCambios = true;
        cambios.nuevosCriticos = vencimientosActuales
            .filter(v => v[6] <= 7)
            .map(v => ({
                instrumento: v[0],
                tramo: v[1],
                fecha: v[2],
                monto: v[3],
                moneda: v[4],
                nombre: v[5],
                dias: v[6]
            }));
        return cambios;
    }

    // Crear mapa de vencimientos anteriores por ID
    const mapaAnterior = new Map();
    estadoAnterior.vencimientos.forEach(v => {
        const key = `${v[0]}-${v[1]}-${v[2]}`; // instrumento-tramo-fecha
        mapaAnterior.set(key, v);
    });

    // Comparar cada vencimiento actual
    vencimientosActuales.forEach(vActual => {
        const [inst, tramo, fecha, monto, moneda, nombre, dias] = vActual;
        const key = `${inst}-${tramo}-${fecha}`;
        const vAnterior = mapaAnterior.get(key);

        if (!vAnterior) {
            // Nuevo vencimiento - convertir a objeto
            if (dias <= 7) {
                cambios.nuevosCriticos.push({
                    instrumento: inst,
                    tramo,
                    fecha,
                    monto,
                    moneda,
                    nombre,
                    dias
                });
            }
        } else {
            // Vencimiento existente - verificar cambio de categoría
            const diasAnterior = vAnterior[6];
            const nivelAnterior = getNivel(diasAnterior);
            const nivelActual = getNivel(dias);

            if (nivelAnterior !== nivelActual) {
                cambios.cambiosCategoria.push({
                    instrumento: inst,
                    tramo,
                    fecha,
                    monto,
                    moneda,
                    nombre,
                    diasAnterior,
                    diasActual: dias,
                    nivelAnterior,
                    nivelActual
                });
            }
        }
    });

    // Hay cambios si hay nuevos críticos o cambios de categoría
    cambios.hayCambios = cambios.nuevosCriticos.length > 0 || cambios.cambiosCategoria.length > 0;

    return cambios;
}
/**
 * Verificar si es día de resumen semanal (lunes)
 */
function esDiaResumenSemanal() {
    const hoy = new Date();
    return hoy.getDay() === 1; // 1 = lunes
}

/**
 * Actualizar estado después de enviar alerta
 */
function actualizarEstado(vencimientosActuales) {
    const estado = {
        lastCheck: new Date().toISOString(),
        vencimientos: vencimientosActuales,
        lastAlertDate: new Date().toISOString()
    };
    saveState(estado);
    return estado;
}

module.exports = {
    loadState,
    saveState,
    detectarCambios,
    esDiaResumenSemanal,
    actualizarEstado,
    getNivel
};