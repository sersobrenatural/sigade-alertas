/**
 * app.js - Lógica completa del Dashboard SIGADE con navegación SPA
 */

// Estado global de la aplicación
const state = {
    vistaActual: 'dashboard',
    tabActual: 'vencimientos',
    datosVencimientos: [],
    datosComisiones: [],
    historialAlertas: [],
    filtroInstrumento: '',
    filtroDias: 90,
    startTime: Date.now()
};

// ============================================================
// NAVEGACIÓN ENTRE VISTAS
// ============================================================

/**
 * Cambiar a una vista específica
 */
function cambiarVista(vista) {
    // Ocultar todas las vistas
    document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    
    // Desactivar todos los nav-items
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    
    // Mostrar vista seleccionada
    const viewElement = document.getElementById(`view-${vista}`);
    if (viewElement) {
        viewElement.classList.remove('hidden');
        viewElement.classList.add('active');
    }
    
    // Activar nav-item correspondiente
    const navItem = document.querySelector(`[data-view="${vista}"]`);
    if (navItem) navItem.classList.add('active');
    
    // Actualizar título y subtítulo
    actualizarTituloVista(vista);
    
    // Guardar estado
    state.vistaActual = vista;
    
    // Cargar datos específicos de la vista
    cargarDatosVista(vista);
    
    // Actualizar URL (sin recargar)
    history.pushState({ vista }, '', `#${vista}`);
}

/**
 * Actualizar título según la vista
 */
function actualizarTituloVista(vista) {
    const titulos = {
        dashboard: { titulo: 'Panel de Control', sub: 'Caja Autónoma de Amortización de la Deuda Pública' },
        vencimientos: { titulo: 'Vencimientos', sub: 'Listado completo de vencimientos de principal e intereses' },
        comisiones: { titulo: 'Comisiones', sub: 'Listado completo de comisiones por instrumento' },
        historial: { titulo: 'Historial de Alertas', sub: 'Registro de alertas enviadas por el sistema' },
        configuracion: { titulo: 'Configuración', sub: 'Parámetros del sistema y conexiones' }
    };
    
    const config = titulos[vista] || titulos.dashboard;
    document.getElementById('view-title').textContent = config.titulo;
    document.getElementById('view-subtitle').textContent = config.sub;
}

/**
 * Cargar datos específicos de cada vista
 */
async function cargarDatosVista(vista) {
    switch (vista) {
        case 'dashboard':
            await cargarDashboard();
            break;
        case 'vencimientos':
            await cargarVistaVencimientos();
            break;
        case 'comisiones':
            await cargarVistaComisiones();
            break;
        case 'historial':
            renderizarHistorial();
            break;
        case 'configuracion':
            cargarConfiguracion();
            break;
    }
}

// ============================================================
// VISTA: DASHBOARD
// ============================================================

async function cargarDashboard() {
    mostrarLoading('loading-dashboard', true);
    
    try {
        const dias = state.filtroDias;
        
        // Verificar salud
        const healthRes = await fetch('/api/health');
        const health = await healthRes.json();
        actualizarStatus(health.success);
        
        // Cargar vencimientos
        const vencRes = await fetch(`/api/vencimientos?dias=${dias}`);
        const vencData = await vencRes.json();
        
        if (vencData.success) {
            state.datosVencimientos = vencData.data;
            actualizarCards(vencData.data);
            renderizarTabla('vencimientos', vencData.data, 'cuerpo-vencimientos');
        }
        
        // Cargar comisiones
        const comRes = await fetch(`/api/comisiones?dias=${dias}`);
        const comData = await comRes.json();
        
        if (comData.success) {
            state.datosComisiones = comData.data;
            renderizarTabla('comisiones', comData.data, 'cuerpo-comisiones');
        }
        
        mostrarToast('Datos actualizados correctamente', 'success');
        
    } catch (error) {
        mostrarToast(`Error: ${error.message}`, 'error');
        actualizarStatus(false);
    } finally {
        mostrarLoading('loading-dashboard', false);
    }
}

// ============================================================
// VISTA: VENCIMIENTOS
// ============================================================

async function cargarVistaVencimientos() {
    mostrarLoading('loading-vencimientos', true);
    
    try {
        // Cargar TODOS los vencimientos (365 días para tener histórico completo)
        const res = await fetch('/api/vencimientos?dias=365');
        const data = await res.json();
        
        if (data.success) {
            state.datosVencimientos = data.data;
            renderizarTablaVencimientosCompleta(data.data);
            actualizarStatsVencimientos(data.data);
        }
        
    } catch (error) {
        mostrarToast(`Error al cargar vencimientos: ${error.message}`, 'error');
    } finally {
        mostrarLoading('loading-vencimientos', false);
    }
}

function renderizarTablaVencimientosCompleta(data) {
    const tbody = document.getElementById('cuerpo-todos-vencimientos');
    const filtro = document.getElementById('filtro-venc-inst').value.toLowerCase();
    
    const dataFiltrada = filtro 
        ? data.filter(row => 
            String(row[0]).toLowerCase().includes(filtro) ||
            String(row[5]).toLowerCase().includes(filtro)
          )
        : data;
    
    if (dataFiltrada.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9">
                    <div class="empty-state">
                        <div class="empty-state-icon">📭</div>
                        <p>No hay vencimientos que coincidan con el filtro</p>
                    </div>
                </td>
            </tr>`;
        return;
    }
    
    tbody.innerHTML = dataFiltrada.map(row => {
        const [inst, tramo, fecha, montoProg, moneda, nombre, dias] = row;
        const montoPendiente = row[6] || 0;
        const estado = montoPendiente > 0 ? 'pendiente' : 'pagado';
        const badge = getBadgeEstado(estado);
        const urgencia = getBadge(dias);
        
        return `
            <tr class="${estado}">
                <td><strong>${inst}</strong></td>
                <td>${tramo}</td>
                <td>${nombre || 'N/A'}</td>
                <td>${fecha}</td>
                <td class="right">${Number(montoProg).toLocaleString('es-ES', {minimumFractionDigits: 2})}</td>
                <td class="right">${Number(montoPendiente).toLocaleString('es-ES', {minimumFractionDigits: 2})}</td>
                <td><strong>${moneda}</strong></td>
                <td>${badge}</td>
                <td>${urgencia}</td>
            </tr>`;
    }).join('');
}

function actualizarStatsVencimientos(data) {
    document.getElementById('venc-total').textContent = data.length;
    
    const montoTotal = data.reduce((sum, row) => sum + (row[6] || 0), 0);
    document.getElementById('venc-monto-total').textContent = 
        montoTotal.toLocaleString('es-ES', {minimumFractionDigits: 2});
    
    const instrumentosUnicos = new Set(data.map(row => row[0])).size;
    document.getElementById('venc-instrumentos').textContent = instrumentosUnicos;
}

// ============================================================
// VISTA: COMISIONES
// ============================================================

async function cargarVistaComisiones() {
    mostrarLoading('loading-comisiones', true);
    
    try {
        const res = await fetch('/api/comisiones?dias=365');
        const data = await res.json();
        
        if (data.success) {
            state.datosComisiones = data.data;
            renderizarTablaComisionesCompleta(data.data);
            actualizarStatsComisiones(data.data);
        }
        
    } catch (error) {
        mostrarToast(`Error al cargar comisiones: ${error.message}`, 'error');
    } finally {
        mostrarLoading('loading-comisiones', false);
    }
}

function renderizarTablaComisionesCompleta(data) {
    const tbody = document.getElementById('cuerpo-todas-comisiones');
    const filtroInst = document.getElementById('filtro-com-inst').value.toLowerCase();
    const filtroMoneda = document.getElementById('filtro-com-moneda').value;
    
    let dataFiltrada = data;
    
    if (filtroInst) {
        dataFiltrada = dataFiltrada.filter(row => 
            String(row[0]).toLowerCase().includes(filtroInst) ||
            String(row[5]).toLowerCase().includes(filtroInst)
        );
    }
    
    if (filtroMoneda !== 'todas') {
        dataFiltrada = dataFiltrada.filter(row => row[4] === filtroMoneda);
    }
    
    if (dataFiltrada.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7">
                    <div class="empty-state">
                        <div class="empty-state-icon">📭</div>
                        <p>No hay comisiones que coincidan con los filtros</p>
                    </div>
                </td>
            </tr>`;
        return;
    }
    
    tbody.innerHTML = dataFiltrada.map(row => {
        const [inst, tramo, fecha, monto, moneda, nombre, dias] = row;
        const urgencia = getBadge(dias);
        
        return `
            <tr>
                <td><strong>${inst}</strong></td>
                <td>${tramo}</td>
                <td>${nombre || 'N/A'}</td>
                <td>${fecha}</td>
                <td class="right">${Number(monto).toLocaleString('es-ES', {minimumFractionDigits: 2})}</td>
                <td><strong>${moneda}</strong></td>
                <td>${urgencia}</td>
            </tr>`;
    }).join('');
}

function actualizarStatsComisiones(data) {
    document.getElementById('com-total').textContent = data.length;
    
    const montoTotal = data.reduce((sum, row) => sum + (row[3] || 0), 0);
    document.getElementById('com-monto-total').textContent = 
        montoTotal.toLocaleString('es-ES', {minimumFractionDigits: 2});
    
    const monedasUnicas = new Set(data.map(row => row[4])).size;
    document.getElementById('com-monedas').textContent = monedasUnicas;
}

// ============================================================
// VISTA: HISTORIAL ALERTAS
// ============================================================

function renderizarHistorial() {
    const lista = document.getElementById('historial-lista');
    const vacio = document.getElementById('historial-vacio');
    
    if (state.historialAlertas.length === 0) {
        vacio.classList.remove('hidden');
        lista.innerHTML = '';
        return;
    }
    
    vacio.classList.add('hidden');
    
    lista.innerHTML = state.historialAlertas.map(alerta => `
        <div class="alert-item ${alerta.tipo}">
            <div class="alert-icon">${alerta.tipo === 'success' ? '✅' : '❌'}</div>
            <div class="alert-content">
                <div class="alert-title">${alerta.titulo}</div>
                <div class="alert-message">${alerta.mensaje}</div>
                <div class="alert-meta">
                    <span>🕐 ${alerta.fecha}</span>
                    <span>📊 ${alerta.detalles}</span>
                </div>
            </div>
        </div>
    `).join('');
}

function agregarAlertaHistorial(tipo, titulo, mensaje, detalles) {
    const alerta = {
        tipo,
        titulo,
        mensaje,
        detalles,
        fecha: new Date().toLocaleString('es-ES')
    };
    
    state.historialAlertas.unshift(alerta);
    
    // Mantener solo las últimas 50 alertas
    if (state.historialAlertas.length > 50) {
        state.historialAlertas = state.historialAlertas.slice(0, 50);
    }
    
    // Actualizar contador en configuración
    document.getElementById('cfg-alertas-enviadas').textContent = state.historialAlertas.length;
    document.getElementById('cfg-ultima-alerta').textContent = alerta.fecha;
}

function limpiarHistorial() {
    if (confirm('¿Estás seguro de que quieres limpiar el historial de alertas?')) {
        state.historialAlertas = [];
        renderizarHistorial();
        document.getElementById('cfg-alertas-enviadas').textContent = '0';
        document.getElementById('cfg-ultima-alerta').textContent = 'Nunca';
        mostrarToast('Historial limpiado correctamente', 'success');
    }
}

// ============================================================
// VISTA: CONFIGURACIÓN
// ============================================================

/**
 * VISTA: Configuración - Carga datos dinámicamente desde la API
 */
async function cargarConfiguracion() {
    try {
        // Obtener configuración desde el backend (que lee el .env)
        const res = await fetch('/api/config');
        const data = await res.json();
        
        if (!data.success) {
            mostrarToast('Error al cargar configuración', 'error');
            return;
        }
        
        const cfg = data.config;
        
        // Base de datos
        document.getElementById('cfg-db-host').textContent = cfg.database.host;
        document.getElementById('cfg-db-port').textContent = cfg.database.port;
        document.getElementById('cfg-db-sid').textContent = cfg.database.sid;
        document.getElementById('cfg-db-user').textContent = cfg.database.user;
        
        const dbStatus = document.getElementById('cfg-db-status');
        dbStatus.innerHTML = '<span class="status-dot ok"></span> Conectado';
        dbStatus.className = 'config-status ok';
        
        // Email (destinatarios desde .env)
        document.getElementById('cfg-smtp-host').textContent = cfg.email.smtpHost;
        document.getElementById('cfg-smtp-port').textContent = cfg.email.smtpPort;
        document.getElementById('cfg-smtp-user').textContent = cfg.email.smtpUser;
        document.getElementById('cfg-smtp-to').textContent = cfg.email.emailTo;
        
        // Aplicación
        document.getElementById('cfg-app-port').textContent = cfg.app.port;
        document.getElementById('cfg-alert-days').textContent = cfg.app.alertDays + ' días';
        document.getElementById('cfg-app-env').textContent = cfg.app.env;
        
        // Estadísticas
        const uptime = Math.floor((Date.now() - state.startTime) / 1000);
        const horas = Math.floor(uptime / 3600);
        const minutos = Math.floor((uptime % 3600) / 60);
        document.getElementById('cfg-uptime').textContent = `${horas}h ${minutos}m`;
        document.getElementById('cfg-node-version').textContent = cfg.app.nodeVersion;
        
    } catch (error) {
        console.error('Error al cargar configuración:', error);
        mostrarToast(`Error al cargar configuración: ${error.message}`, 'error');
    }
}

// ============================================================
// FUNCIONES AUXILIARES
// ============================================================

function getBadge(dias) {
    if (dias <= 7) return `<span class="badge badge-critico">🔴 ${dias} días</span>`;
    if (dias <= 30) return `<span class="badge badge-alto">🟠 ${dias} días</span>`;
    if (dias <= 60) return `<span class="badge badge-medio">🔵 ${dias} días</span>`;
    return `<span class="badge badge-bajo">🟢 ${dias} días</span>`;
}

function getBadgeEstado(estado) {
    if (estado === 'pendiente') return '<span class="badge badge-alto">Pendiente</span>';
    return '<span class="badge badge-bajo">Pagado</span>';
}

function renderizarTabla(tipo, data, tbodyId) {
    const tbody = document.getElementById(tbodyId);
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
                <td><strong>${inst}</strong></td>
                <td>${tramo}</td>
                <td>${nombre || 'N/A'}</td>
                <td>${fecha}</td>
                <td class="right">${Number(monto).toLocaleString('es-ES', {minimumFractionDigits: 2})}</td>
                <td><strong>${moneda}</strong></td>
                <td>${badge}</td>
            </tr>`;
    }).join('');
}

function actualizarCards(vencimientos) {
    document.getElementById('total').textContent = vencimientos.length;
    document.getElementById('criticos').textContent = vencimientos.filter(v => v[6] <= 7).length;
    document.getElementById('altos').textContent = vencimientos.filter(v => v[6] > 7 && v[6] <= 30).length;
    document.getElementById('medios').textContent = vencimientos.filter(v => v[6] > 30 && v[6] <= 60).length;
    document.getElementById('bajos').textContent = vencimientos.filter(v => v[6] > 60).length;
}

function cambiarTab(tab) {
    state.tabActual = tab;
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
    document.getElementById(`tab-${tab}`).classList.remove('hidden');
}

async function enviarAlerta() {
    mostrarToast('Enviando alerta por email...', 'info');
    
    try {
        const res = await fetch('/api/enviar-alerta', { method: 'POST' });
        const data = await res.json();
        
        if (data.success) {
            mostrarToast(`✅ ${data.mensaje}`, 'success');
            agregarAlertaHistorial('success', 'Alerta enviada', data.mensaje, 'Email SMTP');
        } else {
            mostrarToast(`❌ ${data.error}`, 'error');
            agregarAlertaHistorial('error', 'Error al enviar', data.error, 'SMTP');
        }
    } catch (error) {
        mostrarToast(`Error: ${error.message}`, 'error');
        agregarAlertaHistorial('error', 'Error de conexión', error.message, 'Network');
    }
}

function recargarVista() {
    cargarDatosVista(state.vistaActual);
}

function mostrarLoading(id, show) {
    const el = document.getElementById(id);
    if (el) el.style.display = show ? 'block' : 'none';
}

function mostrarToast(texto, tipo = 'info') {
    const container = document.getElementById('toast-container');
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

// ============================================================
// INICIALIZACIÓN
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
    // Navegación del sidebar
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const vista = item.dataset.view;
            cambiarVista(vista);
        });
    });
    
    // Tabs del dashboard
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => cambiarTab(tab.dataset.tab));
    });
    
    // Filtros del dashboard
    document.getElementById('filtro-instrumento').addEventListener('input', () => {
        renderizarTabla('vencimientos', state.datosVencimientos, 'cuerpo-vencimientos');
        renderizarTabla('comisiones', state.datosComisiones, 'cuerpo-comisiones');
    });
    
    document.getElementById('filtro-dias').addEventListener('change', (e) => {
        state.filtroDias = parseInt(e.target.value);
        cargarDashboard();
    });
    
    // Filtros de vencimientos
    document.getElementById('filtro-venc-inst').addEventListener('input', () => {
        renderizarTablaVencimientosCompleta(state.datosVencimientos);
    });
    
    // Filtros de comisiones
    document.getElementById('filtro-com-inst').addEventListener('input', () => {
        renderizarTablaComisionesCompleta(state.datosComisiones);
    });
    
    document.getElementById('filtro-com-moneda').addEventListener('change', () => {
        renderizarTablaComisionesCompleta(state.datosComisiones);
    });
    
    // Cargar vista inicial (desde URL o dashboard por defecto)
    const hash = window.location.hash.replace('#', '');
    const vistaInicial = ['dashboard', 'vencimientos', 'comisiones', 'historial', 'configuracion'].includes(hash) 
        ? hash 
        : 'dashboard';
    
    cambiarVista(vistaInicial);
});

// Manejar navegación con botones del navegador
window.addEventListener('popstate', (event) => {
    if (event.state && event.state.vista) {
        cambiarVista(event.state.vista);
    }
});