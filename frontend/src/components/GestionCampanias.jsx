import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const COMBINACIONES_REGALO = [
  { rango_edad: '0-3', sexo_dirigido: 'M', label: '0 a 3 años - Masculino (M)' },
  { rango_edad: '0-3', sexo_dirigido: 'F', label: '0 a 3 años - Femenino (F)' },
  { rango_edad: '4-7', sexo_dirigido: 'M', label: '4 a 7 años - Masculino (M)' },
  { rango_edad: '4-7', sexo_dirigido: 'F', label: '4 a 7 años - Femenino (F)' },
  { rango_edad: '8-10', sexo_dirigido: 'M', label: '8 a 10 años - Masculino (M)' },
  { rango_edad: '8-10', sexo_dirigido: 'F', label: '8 a 10 años - Femenino (F)' },
];

export default function GestionCampanias() {
  const [campanias, setCampanias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    nombre: '',
    anio: new Date().getFullYear().toString(),
    observaciones: '',
    estado: 'INSCRIPCIONES'
  });
  const [msg, setMsg] = useState({ type: '', text: '' });

  // Modal para cancelar campaña con motivo obligatorio
  const [cancelModal, setCancelModal] = useState(null);
  const [motivoCancelacion, setMotivoCancelacion] = useState('');

  // Modal / panel para gestionar los 6 tipos de regalo de una campaña
  const [selectedCampaniaRegalos, setSelectedCampaniaRegalos] = useState(null);
  const [regalosForm, setRegalosForm] = useState({});
  const [loadingRegalos, setLoadingRegalos] = useState(false);

  useEffect(() => {
    fetchCampanias();
  }, []);

  const fetchCampanias = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('campania')
        .select('*')
        .order('anio', { ascending: false });

      if (error) {
        console.error("Error al consultar campañas:", error);
        setCampanias([]);
      } else {
        setCampanias(data || []);
      }
    } catch (err) {
      console.error(err);
      setCampanias([]);
    } finally {
      setLoading(false);
    }
  };

  // Cambiar estado de campaña invocando RPC cambiar_estado_campania
  const handleCambiarEstado = async (campania, nuevoEstado, motivo = null) => {
    setMsg({ type: '', text: '' });

    try {
      const { data, error } = await supabase.rpc('cambiar_estado_campania', {
        p_campania_id: Number(campania.id),
        p_estado_esperado: campania.estado,
        p_estado_nuevo: nuevoEstado,
        p_motivo: motivo
      });

      if (error) {
        if (error.code === '42501' || error.message === 'NO_AUTORIZADO') {
          setMsg({ type: 'danger', text: 'No tienes permisos.' });
          return;
        }
        const detail = error.details || error.hint || error.message || 'No se pudo cambiar el estado.';
        setMsg({ type: 'danger', text: detail });
        return;
      }

      if (data && data.ok === false) {
        setMsg({ type: 'danger', text: data.mensaje || 'No se pudo cambiar el estado de la campaña.' });
        return;
      }

      setCancelModal(null);
      setMotivoCancelacion('');
      await fetchCampanias();
      setMsg({
        type: 'success',
        text: `El estado de la campaña "${campania.nombre}" cambió a ${nuevoEstado}.`
      });
    } catch (err) {
      console.error("Error al cambiar estado de campaña:", err);
      setMsg({ type: 'danger', text: 'No tienes permisos.' });
    }
  };

  // Abrir configuración de tipos de regalo para una campaña
  const handleOpenRegalos = async (campania) => {
    setSelectedCampaniaRegalos(campania);
    setLoadingRegalos(true);
    setMsg({ type: '', text: '' });

    try {
      const { data, error } = await supabase
        .from('tipo_regalo')
        .select('*')
        .eq('campania', campania.id);

      const initialMap = {};
      COMBINACIONES_REGALO.forEach(c => {
        const key = `${c.rango_edad}_${c.sexo_dirigido}`;
        const existing = (!error && data)
          ? data.find(r => r.rango_edad === c.rango_edad && r.sexo_dirigido === c.sexo_dirigido)
          : null;
        initialMap[key] = {
          id: existing?.id || null,
          nombre: existing?.nombre || '',
          precio: existing?.precio ?? ''
        };
      });
      setRegalosForm(initialMap);
    } catch (err) {
      console.error('Error al cargar tipos de regalo:', err);
    } finally {
      setLoadingRegalos(false);
    }
  };

  const handleSaveRegalos = async (e) => {
    e.preventDefault();
    if (!selectedCampaniaRegalos) return;
    setLoadingRegalos(true);
    setMsg({ type: '', text: '' });

    try {
      for (const comb of COMBINACIONES_REGALO) {
        const key = `${comb.rango_edad}_${comb.sexo_dirigido}`;
        const item = regalosForm[key];
        const nombreTrim = (item?.nombre || '').trim();
        const precioNum = parseInt(item?.precio, 10);

        if (!nombreTrim || isNaN(precioNum) || precioNum < 0) {
          setMsg({
            type: 'warning',
            text: `Completa nombre y precio válido para el tramo "${comb.label}".`
          });
          setLoadingRegalos(false);
          return;
        }

        if (item.id) {
          const { error: errUpd } = await supabase
            .from('tipo_regalo')
            .update({ nombre: nombreTrim, precio: precioNum })
            .eq('id', item.id);
          if (errUpd) throw errUpd;
        } else {
          const { error: errIns } = await supabase
            .from('tipo_regalo')
            .insert([{
              campania: selectedCampaniaRegalos.id,
              rango_edad: comb.rango_edad,
              sexo_dirigido: comb.sexo_dirigido,
              nombre: nombreTrim,
              precio: precioNum
            }]);
          if (errIns) throw errIns;
        }
      }

      setMsg({ type: 'success', text: `Tipos de regalo guardados correctamente para "${selectedCampaniaRegalos.nombre}".` });
      setSelectedCampaniaRegalos(null);
    } catch (err) {
      console.error('Error guardando tipos de regalo:', err);
      setMsg({
        type: 'danger',
        text: err.code === '42501' ? 'No tienes permisos.' : `No se pudieron guardar los tipos de regalo: ${err.message || 'Inténtalo de nuevo.'}`
      });
    } finally {
      setLoadingRegalos(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });

    const nombreTrim = formData.nombre.trim();
    const anioNum = parseInt(formData.anio, 10);
    const obsTrim = formData.observaciones.trim();

    if (!nombreTrim || isNaN(anioNum)) {
      setMsg({ type: 'danger', text: 'El nombre y el año son obligatorios.' });
      return;
    }

    try {
      const { data: existingCamp, error: errCheck } = await supabase
        .from('campania')
        .select('id, nombre')
        .eq('anio', anioNum);

      if (!errCheck && existingCamp && existingCamp.length > 0) {
        setMsg({ type: 'warning', text: `Ya existe una Campaña Navideña registrada para el año ${anioNum} (${existingCamp[0].nombre}).` });
        return;
      }

      const { error: errInsert } = await supabase
        .from('campania')
        .insert([{
          nombre: nombreTrim,
          anio: anioNum,
          observaciones: obsTrim,
          estado: formData.estado
        }])
        .select();

      if (errInsert) {
        if (errInsert.code === '42501') {
          setMsg({
            type: 'danger',
            text: 'No tienes permisos.'
          });
          return;
        }
        if (errInsert.code === '23505') {
          setMsg({ type: 'warning', text: `El año ${anioNum} ya se encuentra registrado para otra campaña.` });
          return;
        }
        throw errInsert;
      }

      await fetchCampanias();

      setMsg({ type: 'success', text: '¡Campaña Navideña creada exitosamente!' });
      setFormData({
        nombre: '',
        anio: new Date().getFullYear().toString(),
        observaciones: '',
        estado: 'INSCRIPCIONES'
      });

    } catch (err) {
      console.error("Error al crear campaña:", err);
      setMsg({ type: 'danger', text: `Error al guardar: ${err.message || 'Verifica la conexión.'}` });
    }
  };

  const getEstadoBadge = (estado) => {
    switch (estado) {
      case 'INSCRIPCIONES':
        return <span className="badge bg-success px-3 py-1">INSCRIPCIONES ABIERTAS</span>;
      case 'ENTREGAS':
        return <span className="badge bg-primary px-3 py-1">EN FASE DE ENTREGAS</span>;
      case 'COMPLETADA':
        return <span className="badge bg-secondary px-3 py-1">COMPLETADA</span>;
      case 'CANCELADA':
        return <span className="badge bg-danger px-3 py-1">CANCELADA</span>;
      default:
        return <span className="badge bg-secondary px-3 py-1">{estado}</span>;
    }
  };

  return (
    <div className="card shadow-sm border-0 rounded-4 glass">
      <div className="card-header bg-dark text-white p-3 rounded-top-4 d-flex justify-content-between align-items-center">
        <h5 className="fw-bold mb-0">Gestión de Campañas y Tipos de Regalo</h5>
        <span className="badge bg-warning text-dark">Ciclo de Vida Oficial</span>
      </div>

      <div className="card-body p-4">
        {msg.text && <div className={`alert alert-${msg.type} rounded-3`}>{msg.text}</div>}

        <div className="row g-4">
          {/* Formulario Crear Campaña */}
          <div className="col-lg-4 border-end pe-lg-4">
            <h6 className="fw-bold text-danger mb-3">Crear Nueva Campaña</h6>
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label fw-bold small text-secondary">Nombre de la Campaña *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ej. Campaña Navidad Municipal 2026"
                  value={formData.nombre}
                  onChange={e => setFormData({ ...formData, nombre: e.target.value })}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-bold small text-secondary">Año *</label>
                <input
                  type="number"
                  className="form-control"
                  value={formData.anio}
                  onChange={e => setFormData({ ...formData, anio: e.target.value })}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-bold small text-secondary">Observaciones / Descripción *</label>
                <textarea
                  className="form-control"
                  rows="2"
                  placeholder="Descripción de la campaña..."
                  value={formData.observaciones}
                  onChange={e => setFormData({ ...formData, observaciones: e.target.value })}
                  required
                ></textarea>
              </div>

              <button type="submit" className="btn btn-danger-custom w-100 fw-bold py-2">
                Crear Campaña
              </button>
            </form>
          </div>

          {/* Lista de Campañas */}
          <div className="col-lg-8 ps-lg-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold text-dark mb-0">Campañas Registradas</h6>
              <button className="btn btn-sm btn-outline-secondary rounded-pill" onClick={fetchCampanias}>
                Actualizar
              </button>
            </div>

            {loading ? (
              <div className="text-center py-4"><div className="spinner-border text-danger"></div></div>
            ) : campanias.length === 0 ? (
              <p className="text-muted fst-italic">No hay campañas registradas.</p>
            ) : (
              <div className="list-group">
                {campanias.map(c => {
                  const isActive = c.estado === 'INSCRIPCIONES' || c.estado === 'ENTREGAS';
                  return (
                    <div
                      key={c.id}
                      className={`list-group-item p-3 border-0 shadow-sm mb-3 rounded-3 ${
                        isActive ? 'border-start border-4 border-success bg-white' : 'bg-light'
                      }`}
                    >
                      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                        <div>
                          <h6 className="fw-bold mb-1 text-dark">
                            {c.nombre} <span className="badge bg-dark ms-1">{c.anio}</span>
                          </h6>
                          {c.observaciones && <p className="mb-2 text-muted small">{c.observaciones}</p>}
                          <div className="d-flex flex-wrap align-items-center gap-2">
                            {getEstadoBadge(c.estado)}
                            {c.motivo_cancelacion && (
                              <span className="small text-danger">
                                (Motivo cancelación: {c.motivo_cancelacion})
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="d-flex flex-wrap gap-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-dark rounded-pill fw-semibold"
                            onClick={() => handleOpenRegalos(c)}
                          >
                            🎁 Tipos de Regalo (6)
                          </button>

                          {c.estado === 'INSCRIPCIONES' && (
                            <>
                              <button
                                type="button"
                                className="btn btn-sm btn-primary rounded-pill fw-semibold"
                                onClick={() => handleCambiarEstado(c, 'ENTREGAS')}
                                title="Requiere 0 inscripciones POR_CONFIRMAR y los 6 tipos de regalo configurados"
                              >
                                Iniciar Entregas &rarr;
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger rounded-pill fw-semibold"
                                onClick={() => {
                                  setCancelModal(c);
                                  setMotivoCancelacion('');
                                }}
                              >
                                Cancelar
                              </button>
                            </>
                          )}

                          {c.estado === 'ENTREGAS' && (
                            <>
                              <button
                                type="button"
                                className="btn btn-sm btn-success rounded-pill fw-semibold"
                                onClick={() => handleCambiarEstado(c, 'COMPLETADA')}
                              >
                                Finalizar Campaña ✓
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger rounded-pill fw-semibold"
                                onClick={() => {
                                  setCancelModal(c);
                                  setMotivoCancelacion('');
                                }}
                              >
                                Cancelar
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal para configurar los 6 tipos de regalo de la campaña */}
      {selectedCampaniaRegalos && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1055 }}
          onClick={() => setSelectedCampaniaRegalos(null)}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-content border-0 shadow rounded-3">
              <div className="modal-header bg-dark text-white">
                <h5 className="modal-title fw-bold mb-0">
                  Tipos de Regalo — {selectedCampaniaRegalos.nombre} ({selectedCampaniaRegalos.anio})
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setSelectedCampaniaRegalos(null)}
                />
              </div>
              <form onSubmit={handleSaveRegalos}>
                <div className="modal-body p-4">
                  <p className="text-secondary small mb-3">
                    Define el regalo y precio unitario (CLP) para cada combinación de rango de edad y sexo. La campaña requiere las 6 combinaciones antes de pasar a la fase de <strong>ENTREGAS</strong>.
                  </p>

                  {loadingRegalos ? (
                    <div className="text-center py-4"><div className="spinner-border text-danger"></div></div>
                  ) : (
                    <div className="table-responsive">
                      <table className="table table-bordered align-middle mb-0">
                        <thead className="table-light">
                          <tr>
                            <th>Rango de Edad y Sexo</th>
                            <th>Nombre del Juguete / Regalo *</th>
                            <th style={{ width: '180px' }}>Precio Unitario ($) *</th>
                          </tr>
                        </thead>
                        <tbody>
                          {COMBINACIONES_REGALO.map(comb => {
                            const key = `${comb.rango_edad}_${comb.sexo_dirigido}`;
                            const val = regalosForm[key] || { nombre: '', precio: '' };
                            return (
                              <tr key={key}>
                                <td className="fw-semibold small">{comb.label}</td>
                                <td>
                                  <input
                                    type="text"
                                    className="form-control form-control-sm"
                                    placeholder="Ej. Set de Bloques Didácticos"
                                    value={val.nombre}
                                    onChange={e => setRegalosForm(prev => ({
                                      ...prev,
                                      [key]: { ...prev[key], nombre: e.target.value }
                                    }))}
                                    required
                                  />
                                </td>
                                <td>
                                  <input
                                    type="number"
                                    min="0"
                                    className="form-control form-control-sm"
                                    placeholder="Ej. 8500"
                                    value={val.precio}
                                    onChange={e => setRegalosForm(prev => ({
                                      ...prev,
                                      [key]: { ...prev[key], precio: e.target.value }
                                    }))}
                                    required
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
                <div className="modal-footer bg-light">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setSelectedCampaniaRegalos(null)}
                  >
                    Cerrar
                  </button>
                  <button
                    type="submit"
                    className="btn btn-danger fw-semibold"
                    disabled={loadingRegalos}
                  >
                    {loadingRegalos ? 'Guardando...' : 'Guardar Tipos de Regalo'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal para cancelar campaña con motivo obligatorio */}
      {cancelModal && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1055 }}
          onClick={() => setCancelModal(null)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
            <div className="modal-content border-0 shadow rounded-3">
              <div className="modal-header bg-danger text-white">
                <h5 className="modal-title fw-bold mb-0">Cancelar Campaña: {cancelModal.nombre}</h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setCancelModal(null)}
                />
              </div>
              <div className="modal-body p-4">
                <label className="form-label fw-semibold small text-dark">
                  Motivo de cancelación (obligatorio) *
                </label>
                <textarea
                  className="form-control"
                  rows="3"
                  placeholder="Indica la razón por la que se cancela la campaña..."
                  value={motivoCancelacion}
                  onChange={e => setMotivoCancelacion(e.target.value)}
                  required
                />
              </div>
              <div className="modal-footer bg-light">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setCancelModal(null)}
                >
                  Volver
                </button>
                <button
                  type="button"
                  className="btn btn-danger fw-semibold"
                  disabled={!motivoCancelacion.trim()}
                  onClick={() => handleCambiarEstado(cancelModal, 'CANCELADA', motivoCancelacion.trim())}
                >
                  Confirmar Cancelación
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
