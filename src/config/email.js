/**
 * email.js - Configuración del servicio de email (Mailcow)
 */

const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD
    }
});

/**
 * Verificar configuración de email
 */
async function verifyConnection() {
    try {
        await transporter.verify();
        logger.info('✅ Conexión SMTP verificada');
        return true;
    } catch (error) {
        logger.error('❌ Error en configuración SMTP:', error.message);
        return false;
    }
}

async function sendEmail({ to, subject, html, text }) {
    try {
        const info = await transporter.sendMail({
            from: `"SIGADE Alertas" <${process.env.EMAIL_FROM}>`,
            to: to || process.env.EMAIL_TO,
            bcc: process.env.SMTP_USER,   // ← copia a tu propio buzón
            subject: subject,
            html: html,
            text: text
        });
        logger.info(`✅ Email enviado: ${info.messageId}`);
        return info;
    } catch (error) {
        logger.error('❌ Error al enviar email:', error.message);
        throw error;
    }
}

module.exports = {
    sendEmail,
    verifyConnection,
    transporter
};