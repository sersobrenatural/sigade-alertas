// scheduler.js - Ejecutado por Task Scheduler cada día a las 07:00
require('dotenv').config();

// Importar y esperar la inicialización del pool de Oracle
const { testConnection } = require('./src/config/database');
const { enviarAlertaInteligente } = require('./src/services/emailService');

async function main() {
    console.log(`[${new Date().toISOString()}] Iniciando scheduler de alertas...`);
    
    try {
        // Esperar a que el pool de Oracle esté listo
        console.log('Verificando conexión a Oracle...');
        await testConnection();
        console.log('✅ Conexión a Oracle establecida');
        
        // Ejecutar la alerta inteligente
        const resultado = await enviarAlertaInteligente();
        console.log(`[${new Date().toISOString()}] ✅ ${resultado}`);
        process.exit(0);
    } catch (err) {
        console.error(`[${new Date().toISOString()}] ❌ Error: ${err.message}`);
        process.exit(1);
    }
}

main();