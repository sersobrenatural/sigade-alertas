/**
 * app.js - Lógica del Dashboard SIGADE
 */

let tabActual = 'vencimientos';
let datosVencimientos = [];
let datosComisiones = [];

/**
 * Cargar todos los datos desde la API
 */
async function cargarDatos() {
    mostrarLoading(true);
    
    try {
        // Verificar salud del servidor
        const healthRes = await fetch('/api/health');
        const health = await healthRes.json();
        actualizarStatus(health.success);
        
        // Cargar vencimientos
        const dias = document.getElementById('filtro-dias').value || 90;
        const vencRes = await fetch(`/api/vencimientos?dias=${dias}`);
        const vencData = await vencRes.json();
        
        if (vencData.success) {
            datosVencimientos = vencData.data;
            actualizarCards(vencData.data);
            renderizarTabla('vencimientos', vencData.data);
        }
        
        // Cargar comisiones
        const comRes = await fetch(`/api/comisiones?dias=${dias}`);
        const comData = await comRes.json();
        
        if (comData.success) {
            datosComisiones = comData.data;
            renderizarTabla('comisiones', comData.data);
        }
        
        mostrarToast('Datos actualizados correctamente', 'success');
        
    } catch (error) {
        mostrarToast(`Error: ${error.message}`, 'error');
        actualizarStatus(false);
    } finally {
        mostrarLoading(false);
    }
}

/**
 * Renderizar tabla con filtros
 */
function renderizarTabla(tipo, data) {
    const tbody = document.getElementById(`cuerpo-${tipo}`);
    const filtro = document.getElementById('filtro-instrumento').value.toLowerCase();
    
    const dataFiltrada = filtro 
        ? data.filter(row => 
            String(row[0]).toLowerCase().includes(filtro) ||
            String(row[5]).toLowerCase().includes(filtro)
          )
        : data;
    
    if (dataFiltrada.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7">
                    <div class="empty-state">
                        <div class="empty-state-icon">✅</div>
                        <p>No hay ${tipo === 'vencimientos' ? 'vencimientos' : 'comisiones'} en este período</p>
                    </div>
                </td>
            </tr>`;
        return;
    }
    
    tbody.innerHTML = dataFiltrada.map(row => {
        const [inst, tramo, fecha, monto, moneda, nombre, dias] = row;
        const badge = getBadge(dias);
        
        return `
            <tr>
                <td>${inst}</td>
                <td>${tramo}</td>
                <td>${nombre || 'N/A'}</td>
                <td>${fecha}</td>
                <td class="right">${Number(monto).toLocaleString('es-ES', {minimumFractionDigits: 2})}</td>
                <td><strong>${moneda}</strong></td>
                <td>${badge}</td>
            </tr>`;
    }).join('');
}

/**
 * Generar badge de urgencia según días
 */
function getBadge(dias) {
    if (dias <= 7) return `<span class="badge badge-critico">🔴 ${dias} días</span>`;
    if (dias <= 30) return `<span class="badge badge-alto">🟠 ${dias} días</span>`;
    if (dias <= 60) return `<span class="badge badge-medio">🔵 ${dias} días</span>`;
    return `<span class="badge badge-bajo">🟢 ${dias} días</span>`;
}

/**
 * Actualizar KPI cards
 */
function actualizarCards(vencimientos) {
    document.getElementById('total').textContent = vencimientos.length;
    document.getElementById('criticos').textContent = vencimientos.filter(v => v[6] <= 7).length;
    document.getElementById('altos').textContent = vencimientos.filter(v => v[6] > 7 && v[6] <= 30).length;
    document.getElementById('medios').textContent = vencimientos.filter(v => v[6] > 30 && v[6] <= 60).length;
    document.getElementById('bajos').textContent = vencimientos.filter(v => v[6] > 60).length;
}

/**
 * Cambiar tab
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
    mostrarToast('Enviando alerta por email...', 'info');
    
    try {
        const res = await fetch('/api/enviar-alerta', { method: 'POST' });
        const data = await res.json();
        
        if (data.success) {
            mostrarToast(`✅ ${data.mensaje}`, 'success');
        } else {
            mostrarToast(`❌ ${data.error}`, 'error');
        }
    } catch (error) {
        mostrarToast(`Error: ${error.message}`, 'error');
    }
}

/**
 * Helpers de UI
 */
function mostrarLoading(show) {
    document.getElementById('loading').style.display = show ? 'block' : 'none';
}

function mostrarToast(texto, tipo = 'info') {
    const container = document.getElementById('mensaje');
    const toast = document.createElement('div');
    toast.className = `toast ${tipo}`;
    toast.innerHTML = texto;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

function actualizarStatus(ok) {
    const status = document.getElementById('status');
    status.className = `status-badge ${ok ? 'ok' : 'error'}`;
    status.querySelector('.status-text').textContent = ok ? 'Conectado a Oracle' : 'Sin conexión';
}

/**
 * Event Listeners
 */
document.addEventListener('DOMContentLoaded', () => {
    cargarDatos();
    
    // Filtro en tiempo real
    document.getElementById('filtro-instrumento').addEventListener('input', () => {
        renderizarTabla('vencimientos', datosVencimientos);
        renderizarTabla('comisiones', datosComisiones);
    });
    
    // Cambio de días
    document.getElementById('filtro-dias').addEventListener('change', cargarDatos);
    
    // Tabs
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => cambiarTab(tab.dataset.tab));
    });
});