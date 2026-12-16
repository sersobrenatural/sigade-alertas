/**
 * oracle.test.js - Tests para el servicio de Oracle
 */

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
require('dotenv').config();

describe('Servicio Oracle', () => {
    let oracleService;
    
    before(() => {
        oracleService = require('../src/services/oracleService');
    });
    
    it('debería obtener vencimientos próximos', async () => {
        const data = await oracleService.getVencimientosProximos(90);
        assert(Array.isArray(data), 'El resultado debe ser un array');
        console.log(`✅ Obtenidos ${data.length} vencimientos`);
    });
    
    it('debería obtener comisiones próximas', async () => {
        const data = await oracleService.getComisionesProximas(90);
        assert(Array.isArray(data), 'El resultado debe ser un array');
        console.log(`✅ Obtenidas ${data.length} comisiones`);
    });
    
    it('debería obtener resumen estadístico', async () => {
        const resumen = await oracleService.getResumen(90);
        assert(resumen, 'El resumen no debe ser nulo');
        assert('TOTAL' in resumen, 'El resumen debe tener TOTAL');
        console.log('✅ Resumen obtenido:', resumen);
    });
});