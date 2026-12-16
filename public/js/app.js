/**
 * app.js - Lógica del frontend del Dashboard SIGADE
 */

let tabActual = 'vencimientos';

/**
 * Cargar todos los datos (vencimientos y comisiones)
 */
async function cargarDatos() {
    mostrarLoading(true);
    limpiarMensaje();
    
    try {
        // Verificar estado del servidor
        const healthRes = await fetch('/api/health');
        const health = await healthRes.json();
        actualizarStatus(health.success);
        
        // Cargar vencimientos
        const vencRes = await fetch('/api/vencimientos');
        const vencData = await vencRes.json();
        
        if (vencData.success) {
            actualizarCards(vencData.data);
            renderizarTabla('vencimientos', vencData.data);
        }
        
        // Cargar comisiones
        const comRes = await fetch('/api/comisiones');
        const comData = await comRes.json();
        
        if (comData.success) {
            renderizarTabla('comisiones', comData.data);
        }
        
    } catch (error) {
        mostrarMensaje(`❌ Error al cargar datos: ${error.message}`, 'error');
        actualizarStatus(false);
    } finally {
        mostrarLoading(false);
    }
}

/**
 * Renderizar tabla de vencimientos o comisiones
 */
function renderizarTabla(tipo, data) {
    const tbody = document.getElementById(`cuerpo-${tipo}`);
    const tabla = document.getElementById(`tabla-${tipo}`);
    tbody.innerHTML = '';
    
    if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:30px; color:#7f8c8d;">✅ No hay registros en este período</td></tr>';
        tabla.style.display = 'table';
        return;
    }
    
    data.forEach(row => {
        const [inst, tramo, fecha, monto, moneda, nombre, dias] = row;
        let clase = 'normal';
        if (dias <= 7) clase = 'critico';
        else if (dias <= 30) clase = 'alto';
        else if (dias <= 60) clase = 'medio';
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${inst}</strong></td>
            <td>${tramo}</td>
            <td>${nombre || 'N/A'}</td>
            <td>${fecha}</td>
            <td class="right">${Number(monto).toLocaleString('es-ES', {minimumFractionDigits: 2})}</td>
            <td>${moneda}</td>
            <td class="${clase}">${dias} días</td>
        `;
        tbody.appendChild(tr);
    });
    
    tabla.style.display = 'table';
}

/**
 * Actualizar las cards del resumen
 */
function actualizarCards(vencimientos) {
    document.getElementById('total').textContent = vencimientos.length;
    document.getElementById('criticos').textContent = vencimientos.filter(v => v[6] <= 7).length;
    document.getElementById('altos').textContent = vencimientos.filter(v => v[6] > 7 && v[6] <= 30).length;
    document.getElementById('medios').textContent = vencimientos.filter(v => v[6] > 30 && v[6] <= 60).length;
}

/**
 * Cambiar entre tabs
 */
function cambiarTab(tab) {
    tabActual = tab;
    
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    
    document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
    document.getElementById(`tab-${tab}`).classList.remove('hidden');
}

/**
 * Enviar alerta por email
 */
async function enviarAlerta() {
    mostrarMensaje('⏳ Enviando alerta por email...', 'info');
    
    try {
        const res = await fetch('/api/enviar-alerta', { method: 'POST' });
        const data = await res.json();
        
        if (data.success) {
            mostrarMensaje(`✅ ${data.mensaje}`, 'success');
        } else {
            mostrarMensaje(`❌ ${data.error}`, 'error');
        }
    } catch (error) {
        mostrarMensaje(`❌ Error: ${error.message}`, 'error');
    }
}

/**
 * Helpers de UI
 */
function mostrarLoading(show) {
    document.getElementById('loading').style.display = show ? 'block' : 'none';
}

function mostrarMensaje(texto, tipo) {
    const msg = document.getElementById('mensaje');
    msg.innerHTML = `<div class="${tipo}">${texto}</div>`;
    setTimeout(() => { msg.innerHTML = ''; }, 10000);
}

function limpiarMensaje() {
    document.getElementById('mensaje').innerHTML = '';
}

function actualizarStatus(ok) {
    const status = document.getElementById('status');
    status.textContent = ok ? '✅ Conectado' : '❌ Desconectado';
    status.className = `status ${ok ? 'ok' : 'error'}`;
}

// Cargar datos al iniciar
document.addEventListener('DOMContentLoaded', cargarDatos);