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

// src/services/emailService.js (versión mejorada)
const { sendEmail } = require('../config/email');
const { getVencimientosProximos, getComisionesProximas } = require('./oracleService');
const {
    loadState,
    detectarCambios,
    esDiaResumenSemanal,
    actualizarEstado,
    getNivel
} = require('./alertStateManager');
const logger = require('../utils/logger');

/**
 * Generar HTML de alerta por cambios
 */
function generarHTMLCambios(cambios) {
    let html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"><title>Alerta SIGADE</title></head>
    <body style="font-family: Arial, sans-serif; margin: 20px;">
        <h1 style="color: #c0392b;">⚠️ Alerta SIGADE - Cambios Detectados</h1>
        <p><strong>Fecha:</strong> ${new Date().toLocaleString('es-ES')}</p>
    `;

    // Nuevos críticos
    if (cambios.nuevosCriticos.length > 0) {
        html += `
        <div style="background:#ffebee; padding:15px; border-radius:5px; margin:20px 0; border-left:4px solid #e74c3c;">
            <h3 style="color:#e74c3c;">🔴 Nuevos Vencimientos Críticos (≤7 días)</h3>
            <table style="border-collapse:collapse; width:100%; margin-top:10px;">
                <thead>
                    <tr style="background:#e74c3c; color:white;">
                        <th style="padding:8px;">Instrumento</th>
                        <th style="padding:8px;">Tramo</th>
                        <th style="padding:8px;">Fecha</th>
                        <th style="padding:8px; text-align:right;">Monto</th>
                        <th style="padding:8px;">Moneda</th>
                        <th style="padding:8px;">Días</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        cambios.nuevosCriticos.forEach(v => {
            html += `
                <tr>
                    <td style="padding:8px; border-bottom:1px solid #ddd;"><strong>${v.instrumento}</strong></td>
                    <td style="padding:8px; border-bottom:1px solid #ddd;">${v.tramo}</td>
                    <td style="padding:8px; border-bottom:1px solid #ddd;">${v.fecha}</td>
                    <td style="padding:8px; border-bottom:1px solid #ddd; text-align:right;">${Number(v.monto).toLocaleString('es-ES', {minimumFractionDigits: 2})}</td>
                    <td style="padding:8px; border-bottom:1px solid #ddd;">${v.moneda}</td>
                    <td style="padding:8px; border-bottom:1px solid #ddd; color:#e74c3c; font-weight:bold;">${v.dias} días</td>
                </tr>
            `;
        });
        
        html += `</tbody></table></div>`;
    }

    // Cambios de categoría
    if (cambios.cambiosCategoria.length > 0) {
        html += `
        <div style="background:#fff3e0; padding:15px; border-radius:5px; margin:20px 0; border-left:4px solid #f39c12;">
            <h3 style="color:#f39c12;">🟠 Cambios de Categoría</h3>
            <table style="border-collapse:collapse; width:100%; margin-top:10px;">
                <thead>
                    <tr style="background:#f39c12; color:white;">
                        <th style="padding:8px;">Instrumento</th>
                        <th style="padding:8px;">Tramo</th>
                        <th style="padding:8px;">Fecha</th>
                        <th style="padding:8px;">De</th>
                        <th style="padding:8px;">A</th>
                        <th style="padding:8px;">Días</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        cambios.cambiosCategoria.forEach(v => {
            const colorDe = v.nivelAnterior === 'CRITICO' ? '#e74c3c' : v.nivelAnterior === 'ALTO' ? '#f39c12' : '#3498db';
            const colorA = v.nivelActual === 'CRITICO' ? '#e74c3c' : v.nivelActual === 'ALTO' ? '#f39c12' : '#3498db';
            
            html += `
                <tr>
                    <td style="padding:8px; border-bottom:1px solid #ddd;"><strong>${v.instrumento}</strong></td>
                    <td style="padding:8px; border-bottom:1px solid #ddd;">${v.tramo}</td>
                    <td style="padding:8px; border-bottom:1px solid #ddd;">${v.fecha}</td>
                    <td style="padding:8px; border-bottom:1px solid #ddd;"><span style="background:${colorDe}; color:white; padding:2px 8px; border-radius:3px;">${v.nivelAnterior}</span></td>
                    <td style="padding:8px; border-bottom:1px solid #ddd;"><span style="background:${colorA}; color:white; padding:2px 8px; border-radius:3px;">${v.nivelActual}</span></td>
                    <td style="padding:8px; border-bottom:1px solid #ddd;">${v.diasActual} días</td>
                </tr>
            `;
        });
        
        html += `</tbody></table></div>`;
    }

    html += `
        <p style="margin-top:30px; color:#7f8c8d; font-size:12px;">
            Mensaje automático del Sistema de Alertas SIGADE - Caja Autónoma de Amortización
        </p>
    </body>
    </html>`;

    return html;
}

/**
 * Generar HTML de resumen semanal
 */
function generarHTMLResumenSemanal(vencimientos, comisiones) {
    const criticos = vencimientos.filter(v => v[6] <= 7).length;
    const altos = vencimientos.filter(v => v[6] > 7 && v[6] <= 30).length;
    const medios = vencimientos.filter(v => v[6] > 30 && v[6] <= 60).length;
    const bajos = vencimientos.filter(v => v[6] > 60).length;

    let html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"><title>Resumen Semanal SIGADE</title></head>
    <body style="font-family: Arial, sans-serif; margin: 20px;">
        <h1 style="color: #2c3e50;">📊 Resumen Semanal SIGADE</h1>
        <p><strong>Fecha:</strong> ${new Date().toLocaleString('es-ES')}</p>
        
        <div style="background:#ecf0f1; padding:15px; border-radius:5px; margin:20px 0;">
            <h3>📈 Resumen de Vencimientos</h3>
            <p>
                <span style="background:#e74c3c; color:white; padding:5px 10px; border-radius:3px;">CRÍTICO: ${criticos}</span>
                <span style="background:#f39c12; color:white; padding:5px 10px; border-radius:3px;">ALTO: ${altos}</span>
                <span style="background:#3498db; color:white; padding:5px 10px; border-radius:3px;">MEDIO: ${medios}</span>
                <span style="background:#95a5a6; color:white; padding:5px 10px; border-radius:3px;">BAJO: ${bajos}</span>
            </p>
            <p><strong>Total:</strong> ${vencimientos.length} vencimientos, ${comisiones.length} comisiones</p>
        </div>

        <h2>Top 10 Vencimientos Más Urgentes</h2>
        <table style="border-collapse:collapse; width:100%;">
            <thead>
                <tr style="background:#2c3e50; color:white;">
                    <th style="padding:8px;">Instrumento</th>
                    <th style="padding:8px;">Tramo</th>
                    <th style="padding:8px;">Fecha</th>
                    <th style="padding:8px; text-align:right;">Monto</th>
                    <th style="padding:8px;">Moneda</th>
                    <th style="padding:8px;">Días</th>
                </tr>
            </thead>
            <tbody>
    `;

    vencimientos.slice(0, 10).forEach(v => {
        const [inst, tramo, fecha, monto, moneda, nombre, dias] = v;
        const color = dias <= 7 ? '#e74c3c' : dias <= 30 ? '#f39c12' : '#3498db';
        
        html += `
            <tr>
                <td style="padding:8px; border-bottom:1px solid #ddd;"><strong>${inst}</strong></td>
                <td style="padding:8px; border-bottom:1px solid #ddd;">${tramo}</td>
                <td style="padding:8px; border-bottom:1px solid #ddd;">${fecha}</td>
                <td style="padding:8px; border-bottom:1px solid #ddd; text-align:right;">${Number(monto).toLocaleString('es-ES', {minimumFractionDigits: 2})}</td>
                <td style="padding:8px; border-bottom:1px solid #ddd;">${moneda}</td>
                <td style="padding:8px; border-bottom:1px solid #ddd; color:${color}; font-weight:bold;">${dias} días</td>
            </tr>
        `;
    });

    html += `
            </tbody>
        </table>
        <p style="margin-top:30px; color:#7f8c8d; font-size:12px;">
            Mensaje automático del Sistema de Alertas SIGADE - Caja Autónoma de Amortización
        </p>
    </body>
    </html>`;

    return html;
}

/**
 * Enviar alerta inteligente (solo si hay cambios o es resumen semanal)
 */
async function enviarAlertaInteligente() {
    try {
        logger.info('Iniciando alerta inteligente...');
        
        // Cargar estado anterior
        const estadoAnterior = loadState();
        
        // Obtener datos actuales
        const vencimientos = await getVencimientosProximos();
        const comisiones = await getComisionesProximas();
        
        // Detectar cambios
        const cambios = detectarCambios(vencimientos, estadoAnterior);
        
        // Verificar si es día de resumen semanal (lunes)
        const esResumenSemanal = esDiaResumenSemanal();
        
        // Decidir si enviar
        if (!cambios.hayCambios && !esResumenSemanal) {
            logger.info('Sin cambios significativos. No se envía alerta.');
            return 'Sin cambios - alerta omitida';
        }
        
        // Generar HTML según el tipo
        let html, asunto;
        
        if (esResumenSemanal) {
            html = generarHTMLResumenSemanal(vencimientos, comisiones);
            asunto = `📊 Resumen Semanal SIGADE - ${vencimientos.length} vencimientos (${new Date().toLocaleDateString('es-ES')})`;
            logger.info('Enviando resumen semanal...');
        } else {
            html = generarHTMLCambios(cambios);
            asunto = `⚠️ Alerta SIGADE - ${cambios.nuevosCriticos.length} nuevos críticos, ${cambios.cambiosCategoria.length} cambios (${new Date().toLocaleDateString('es-ES')})`;
            logger.info(`Enviando alerta de cambios: ${cambios.nuevosCriticos.length} críticos, ${cambios.cambiosCategoria.length} cambios categoría`);
        }
        
        // Enviar email
        await sendEmail({
            to: process.env.EMAIL_TO,
            subject: asunto,
            html: html
        });
        
        // Actualizar estado
        actualizarEstado(vencimientos);
        
        const resultado = esResumenSemanal 
            ? `Resumen semanal enviado: ${vencimientos.length} vencimientos`
            : `Alerta enviada: ${cambios.nuevosCriticos.length} nuevos críticos, ${cambios.cambiosCategoria.length} cambios`;
        
        logger.info(resultado);
        return resultado;
        
    } catch (error) {
        logger.error('Error en enviarAlertaInteligente:', error.message);
        throw error;
    }
}

module.exports = {
    enviarAlertaInteligente,
    generarHTMLCambios,
    generarHTMLResumenSemanal
};
