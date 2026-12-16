// scheduler.js - Ejecutado por Task Scheduler cada día a las 7:00 AM
require('dotenv').config();
const { enviarAlertaInteligente } = require('./src/services/emailService');

console.log(`[${new Date().toISOString()}] Iniciando scheduler de alertas...`);

enviarAlertaInteligente()
    .then(msg => {
        console.log(`[${new Date().toISOString()}] ✅ ${msg}`);
        process.exit(0);
    })
    .catch(err => {
        console.error(`[${new Date().toISOString()}] ❌ Error: ${err.message}`);
        process.exit(1);
    });