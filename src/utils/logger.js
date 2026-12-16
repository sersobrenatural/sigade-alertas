/**
 * logger.js - Sistema de logging profesional
 */

const LOG_LEVELS = {
    error: 0,
    warn: 1,
    info: 2,
    debug: 3
};

const currentLevel = LOG_LEVELS[process.env.LOG_LEVEL || 'info'];

const logger = {
    error: (message, ...args) => {
        if (currentLevel >= LOG_LEVELS.error) {
            console.error(`[${new Date().toISOString()}] ❌ ERROR: ${message}`, ...args);
        }
    },
    warn: (message, ...args) => {
        if (currentLevel >= LOG_LEVELS.warn) {
            console.warn(`[${new Date().toISOString()}] ⚠️ WARN: ${message}`, ...args);
        }
    },
    info: (message, ...args) => {
        if (currentLevel >= LOG_LEVELS.info) {
            console.log(`[${new Date().toISOString()}] ℹ️ INFO: ${message}`, ...args);
        }
    },
    debug: (message, ...args) => {
        if (currentLevel >= LOG_LEVELS.debug) {
            console.log(`[${new Date().toISOString()}] 🔍 DEBUG: ${message}`, ...args);
        }
    }
};

module.exports = logger;