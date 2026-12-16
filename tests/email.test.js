/**
 * email.test.js - Tests para el servicio de email
 */

const { describe, it } = require('node:test');
const assert = require('node:assert');
require('dotenv').config();

describe('Servicio Email', () => {
    it('debería verificar conexión SMTP', async () => {
        const { verifyConnection } = require('../src/config/email');
        const ok = await verifyConnection();
        assert(ok, 'La conexión SMTP debe ser exitosa');
    });
    
    it('debería generar HTML de alerta', async () => {
        const { generarHTMLAlerta } = require('../src/services/emailService');
        const html = generarHTMLAlerta([], []);
        assert(html.includes('SIGADE'), 'El HTML debe contener SIGADE');
        assert(html.includes('Alerta'), 'El HTML debe contener Alerta');
        console.log('✅ HTML generado correctamente');
    });
});