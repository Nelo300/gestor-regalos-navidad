import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const TABLAS_AUDITORIA = [
  'campania',
  'lugar_inscripcion',
  'persona',
  'perfil_usuario',
  'beneficiario',
  'adulto_responsable',
  'tipo_regalo',
  'inscripcion',
  'inscripcion_revision',
  'entrega'
];

export default function HistorialAuditoria() {
  const [registros, setRegistros] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [filtroTabla, setFiltroTabla] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);

  useEffect(() => {
    fetchAuditoria();
  }, [filtroTabla]);

  const fetchAuditoria = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const { data, error } = await supabase.rpc('leer_auditoria', {
        p_tabla: filtroTabla || null,
        p_limit: 100,
        p_offset: 0
      });

      if (error) {
        setErrorMsg(error.code === '42501' ? 'No tienes permisos.' : (error.message || 'No se pudo consultar el historial de auditoría.'));
        setRegistros([]);
      } else {
        setRegistros(data || []);
      }
    } catch (err) {
      console.error('Error al cargar auditoría:', err);
      setErrorMsg('Error al cargar los registros de auditoría.');
      setRegistros([]);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (registros.length === 0) return;
    const headers = ['ID', 'Fecha', 'Tabla', 'ID Registro', 'Accion', 'Actor', 'Rol', 'Datos Antes', 'Datos Despues'];
    const rows = registros.map(r => [
      r.id,
      r.fecha ? new Date(r.fecha).toLocaleString('es-CL') : '',
      r.nombre_tabla || '',
      r.registro_id ?? '',
      r.accion || '',
      r.actor_nombre || `Usuario #${r.usuario_id || '-'}`,
      r.usuario_rol || '-',
      r.datos_antes ? JSON.stringify(r.datos_antes) : '',
      r.datos_despues ? JSON.stringify(r.datos_despues) : ''
    ]);

    const csvContent = '\uFEFF' + [headers, ...rows]
      .map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';'))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `auditoria_sistema_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="card shadow-sm border-0 rounded-4 glass">
      <div className="card-header bg-dark text-white p-3 rounded-top-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h5 className="fw-bold mb-0">Registro de Auditoría del Sistema</h5>
          <small className="text-white-50">Trazabilidad de operaciones en la base de datos (INSERT, UPDATE, DELETE)</small>
        </div>
        <div className="d-flex align-items-center gap-2">
          {registros.length > 0 && (
            <button
              type="button"
              className="btn btn-success btn-sm rounded-pill fw-semibold"
              onClick={handleExportCSV}
            >
              Exportar Auditoría (CSV)
            </button>
          )}
          <button
            type="button"
            className="btn btn-outline-light btn-sm rounded-pill"
            onClick={fetchAuditoria}
          >
            Actualizar
          </button>
        </div>
      </div>

      <div className="card-body p-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div className="d-flex align-items-center gap-2">
            <label className="fw-semibold small text-secondary mb-0">Filtrar por tabla:</label>
            <select
              className="form-select form-select-sm"
              style={{ width: 'auto' }}
              value={filtroTabla}
              onChange={e => setFiltroTabla(e.target.value)}
            >
              <option value="">Todas las tablas</option>
              {TABLAS_AUDITORIA.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <span className="badge bg-secondary">{registros.length} eventos mostrados</span>
        </div>

        {errorMsg && (
          <div className="alert alert-danger py-2 small mb-3">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="text-center py-5"><div className="spinner-border text-danger"></div></div>
        ) : registros.length === 0 ? (
          <div className="alert alert-light text-center py-4 border rounded-3 text-muted">
            No se encontraron registros de auditoría para el filtro seleccionado.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 small">
              <thead className="table-dark">
                <tr>
                  <th>ID</th>
                  <th>Fecha / Hora</th>
                  <th>Tabla</th>
                  <th>Registro ID</th>
                  <th>Acción</th>
                  <th>Usuario / Rol</th>
                  <th className="text-end">Detalle JSON</th>
                </tr>
              </thead>
              <tbody>
                {registros.map(r => (
                  <tr key={r.id}>
                    <td className="fw-semibold">#{r.id}</td>
                    <td>{r.fecha ? new Date(r.fecha).toLocaleString('es-CL') : '-'}</td>
                    <td><code>{r.nombre_tabla}</code></td>
                    <td>{r.registro_id ?? '-'}</td>
                    <td>
                      <span className={`badge ${
                        r.accion === 'INSERT' ? 'bg-success' :
                        r.accion === 'UPDATE' ? 'bg-primary' :
                        r.accion === 'DELETE' ? 'bg-danger' : 'bg-secondary'
                      }`}>
                        {r.accion}
                      </span>
                    </td>
                    <td>
                      <div className="fw-semibold text-dark">{r.actor_nombre || (r.usuario_id ? `Perfil #${r.usuario_id}` : 'Sistema')}</div>
                      {r.usuario_rol && <span className="text-muted">{r.usuario_rol}</span>}
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-dark py-0 px-2"
                        onClick={() => setSelectedLog(r)}
                      >
                        Ver cambios
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal para inspeccionar datos_antes y datos_despues */}
      {selectedLog && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1055 }}
          onClick={() => setSelectedLog(null)}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-content border-0 shadow rounded-3">
              <div className="modal-header bg-dark text-white">
                <h6 className="modal-title fw-bold mb-0">
                  Evento de Auditoría #{selectedLog.id} — {selectedLog.accion} en {selectedLog.nombre_tabla}
                </h6>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setSelectedLog(null)}
                />
              </div>
              <div className="modal-body p-4">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="fw-semibold small text-secondary d-block mb-1">Datos Antes:</label>
                    <pre className="p-3 bg-light border rounded-3 small mb-0" style={{ maxHeight: '260px', overflow: 'auto' }}>
                      {selectedLog.datos_antes ? JSON.stringify(selectedLog.datos_antes, null, 2) : 'null'}
                    </pre>
                  </div>
                  <div className="col-md-6">
                    <label className="fw-semibold small text-secondary d-block mb-1">Datos Después:</label>
                    <pre className="p-3 bg-light border rounded-3 small mb-0" style={{ maxHeight: '260px', overflow: 'auto' }}>
                      {selectedLog.datos_despues ? JSON.stringify(selectedLog.datos_despues, null, 2) : 'null'}
                    </pre>
                  </div>
                </div>
              </div>
              <div className="modal-footer bg-light">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm px-3"
                  onClick={() => setSelectedLog(null)}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

