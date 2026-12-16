// test-email.js - Prueba aislada de envío de email
require('dotenv').config();
const nodemailer = require('nodemailer');

console.log('🔧 Configuración detectada:');
console.log('  SMTP Host:', process.env.SMTP_HOST);
console.log('  SMTP Port:', process.env.SMTP_PORT);
console.log('  SMTP User:', process.env.SMTP_USER);
console.log('  Email From:', process.env.EMAIL_FROM);
console.log('  Email To:', process.env.EMAIL_TO);
console.log('');

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD
    }
});

async function probar() {
    try {
        // 1. Verificar conexión
        console.log('1️⃣ Verificando conexión SMTP...');
        await transporter.verify();
        console.log('   ✅ Conexión SMTP OK');
        
        // 2. Enviar email de prueba
        console.log('2️⃣ Enviando email de prueba...');
        const info = await transporter.sendMail({
            from: `"SIGADE Test" <${process.env.EMAIL_FROM}>`,
            to: process.env.EMAIL_TO,
            subject: '🧪 Prueba de SIGADE Alertas',
            html: `
                <h2>Prueba de envío</h2>
                <p>Este es un email de prueba del sistema SIGADE Alertas.</p>
                <p>Si recibes este mensaje, la configuración SMTP es correcta.</p>
                <p><strong>Fecha:</strong> ${new Date().toLocaleString('es-ES')}</p>
            `
        });
        
        console.log('   ✅ Email enviado correctamente');
        console.log('   Message ID:', info.messageId);
        console.log('   Response:', info.response);
        
    } catch (error) {
        console.error('   ❌ Error:', error.message);
        console.error('   Code:', error.code);
        console.error('   Command:', error.command);
        console.error('   Response:', error.response);
    }
}

probar();