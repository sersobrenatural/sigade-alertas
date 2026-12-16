/**
 * emailService.js - Servicio de envío de alertas por email
 */

const { sendEmail } = require('../config/email');
const { getVencimientosProximos, getComisionesProximas } = require('./oracleService');
const logger = require('../utils/logger');

/**
 * Generar HTML del reporte de alertas
 */
function generarHTMLAlerta(vencimientos, comisiones) {
    const criticos = vencimientos.filter(v => v[6] <= 7).length;
    const altos = vencimientos.filter(v => v[6] > 7 && v[6] <= 30).length;
    const medios = vencimientos.filter(v => v[6] > 30 && v[6] <= 60).length;
    const bajos = vencimientos.filter(v => v[6] > 60).length;

    const filasVencimientos = vencimientos.map(v => {
        const [inst, tramo, fecha, monto, moneda, nombre, dias] = v;
        let color = '#27ae60';
        let clase = 'normal';
        if (dias <= 7) { color = '#e74c3c'; clase = 'critico'; }
        else if (dias <= 30) { color = '#f39c12'; clase = 'alto'; }
        else if (dias <= 60) { color = '#3498db'; clase = 'medio'; }
        
        return `<tr class="${clase}">
            <td>${inst}</td>
            <td>${tramo}</td>
            <td>${nombre || 'N/A'}</td>
            <td>${fecha}</td>
            <td style="text-align:right;">${Number(monto).toLocaleString('es-ES', {minimumFractionDigits: 2})}</td>
            <td>${moneda}</td>
            <td style="color:${color}; font-weight:bold;">${dias} días</td>
        </tr>`;
    }).join('');

    const filasComisiones = comisiones.map(v => {
        const [inst, tramo, fecha, monto, moneda, nombre, dias] = v;
        let color = '#27ae60';
        if (dias <= 7) color = '#e74c3c';
        else if (dias <= 30) color = '#f39c12';
        else if (dias <= 60) color = '#3498db';
        
        return `<tr>
            <td>${inst}</td>
            <td>${tramo}</td>
            <td>${nombre || 'N/A'}</td>
            <td>${fecha}</td>
            <td style="text-align:right;">${Number(monto).toLocaleString('es-ES', {minimumFractionDigits: 2})}</td>
            <td>${moneda}</td>
            <td style="color:${color}; font-weight:bold;">${dias} días</td>
        </tr>`;
    }).join('');

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Alerta SIGADE</title>
        <style>
            body { font-family: Arial, sans-serif; margin: 20px; color: #333; }
            h1 { color: #c0392b; border-bottom: 2px solid #c0392b; padding-bottom: 10px; }
            h2 { color: #2c3e50; margin-top: 30px; }
            .resumen { background:#ecf0f1; padding:15px; border-radius:5px; margin:20px 0; }
            .badge { display: inline-block; padding: 5px 10px; border-radius: 3px; color: white; margin: 2px; }
            .critico { background:#e74c3c; }
            .alto { background:#f39c12; }
            .medio { background:#3498db; }
            .bajo { background:#95a5a6; }
            table { border-collapse:collapse; width:100%; margin-top:10px; }
            th { background:#2c3e50; color:white; padding:10px; text-align:left; }
            td { padding:8px; border-bottom:1px solid #ddd; }
            tr:hover { background:#f5f5f5; }
            .footer { margin-top:30px; color:#7f8c8d; font-size:12px; border-top:1px solid #ddd; padding-top:10px; }
        </style>
    </head>
    <body>
        <h1>⚠️ Alerta SIGADE - Vencimientos Próximos</h1>
        <p><strong>Fecha de generación:</strong> ${new Date().toLocaleString('es-ES')}</p>
        
        <div class="resumen">
            <h3>📊 Resumen Principal e Intereses</h3>
            <p>
                <span class="badge critico">CRÍTICO (≤7 días): ${criticos}</span>
                <span class="badge alto">ALTO (≤30 días): ${altos}</span>
                <span class="badge medio">MEDIO (≤60 días): ${medios}</span>
                <span class="badge bajo">BAJO (≤90 días): ${bajos}</span>
            </p>
            <p><strong>Total de vencimientos:</strong> ${vencimientos.length}</p>
        </div>

        <h2>Vencimientos de Principal e Intereses</h2>
        ${vencimientos.length > 0 ? `
        <table>
            <thead>
                <tr>
                    <th>Instrumento</th>
                    <th>Tramo</th>
                    <th>Nombre</th>
                    <th>Fecha</th>
                    <th style="text-align:right;">Monto</th>
                    <th>Moneda</th>
                    <th>Días</th>
                </tr>
            </thead>
            <tbody>${filasVencimientos}</tbody>
        </table>
        ` : '<p>No hay vencimientos próximos en este período.</p>'}

        <h2>Comisiones</h2>
        ${comisiones.length > 0 ? `
        <table>
            <thead>
                <tr>
                    <th>Instrumento</th>
                    <th>Tramo</th>
                    <th>Nombre</th>
                    <th>Fecha</th>
                    <th style="text-align:right;">Monto</th>
                    <th>Moneda</th>
                    <th>Días</th>
                </tr>
            </thead>
            <tbody>${filasComisiones}</tbody>
        </table>
        ` : '<p>No hay comisiones próximas en este período.</p>'}

        <div class="footer">
            <p>Este es un mensaje automático del <strong>Sistema de Alertas SIGADE</strong>.</p>
            <p>Caja Autónoma de Amortización de la Deuda Pública</p>
            <p>Para más información, contacte al administrador del sistema.</p>
        </div>
    </body>
    </html>`;
}

/**
 * Enviar alerta diaria por email
 */
async function enviarAlertaDiaria() {
    try {
        logger.info('Iniciando envío de alerta diaria...');
        
        const vencimientos = await getVencimientosProximos();
        const comisiones = await getComisionesProximas();
        
        const total = vencimientos.length + comisiones.length;
        
        if (total === 0) {
            const msg = 'No hay vencimientos ni comisiones próximos en los próximos 90 días.';
            logger.info(msg);
            return msg;
        }

        const html = generarHTMLAlerta(vencimientos, comisiones);
        
        await sendEmail({
            to: process.env.EMAIL_TO,
            subject: `⚠️ Alerta SIGADE - ${total} vencimientos próximos (${new Date().toLocaleDateString('es-ES')})`,
            html: html
        });
        
        const resultado = `Alerta enviada: ${vencimientos.length} vencimientos, ${comisiones.length} comisiones`;
        logger.info(resultado);
        return resultado;
    } catch (error) {
        logger.error('Error en enviarAlertaDiaria:', error.message);
        throw error;
    }
}

module.exports = {
    enviarAlertaDiaria,
    generarHTMLAlerta
};