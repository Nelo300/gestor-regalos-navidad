import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

export default function GestionJJVV() {
  const [juntas, setJuntas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({ nombre: '', territorio: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchJJVV();
  }, []);

  const fetchJJVV = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('lugar_inscripcion')
        .select('*')
        .order('id', { ascending: true });

      if (error) {
        console.error("Error al cargar lugares de inscripción:", error);
        setJuntas([]);
      } else {
        setJuntas(data || []);
      }
    } catch (err) {
      console.error("Error al cargar JJVV:", err);
      setJuntas([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });

    const nombreTrim = formData.nombre.trim();
    const territorioTrim = formData.territorio.trim();

    if (!nombreTrim || !territorioTrim) {
      setMsg({ type: 'danger', text: 'El nombre y territorio son obligatorios.' });
      return;
    }

    try {
      // 1. Comprobar duplicados en Supabase por Nombre
      const { data: existingJJVV, error: errCheck } = await supabase
        .from('lugar_inscripcion')
        .select('id, nombre')
        .ilike('nombre', nombreTrim);

      if (!errCheck && existingJJVV && existingJJVV.length > 0) {
        setMsg({ type: 'warning', text: `Ya existe una Junta Vecinal / Lugar con el nombre "${nombreTrim}".` });
        return;
      }

      // 2. Guardar en Supabase
      const { data: newJJVV, error: errInsert } = await supabase
        .from('lugar_inscripcion')
        .insert([{
          nombre: nombreTrim,
          territorio: territorioTrim
        }])
        .select();

      if (errInsert) {
        throw errInsert;
      }

      if (newJJVV && newJJVV.length > 0) {
        setJuntas(prev => [...prev, newJJVV[0]]);
      } else {
        await fetchJJVV();
      }

      setMsg({ type: 'success', text: '¡Junta Vecinal registrada exitosamente!' });
      setFormData({ nombre: '', territorio: '' });

    } catch (err) {
      console.error("Error al crear JJVV:", err);
      setMsg({
        type: 'danger',
        text: err.code === '42501' ? 'No tienes permisos.' : `Error al guardar: ${err.message || 'Inténtalo de nuevo.'}`
      });
    }
  };

  return (
    <div className="card shadow-sm border-0 rounded-4 glass">
      <div className="card-header bg-dark text-white p-3 rounded-top-4 d-flex justify-content-between align-items-center">
        <h5 className="fw-bold mb-0">Gestión de Juntas Vecinales</h5>
        <span className="badge bg-secondary">Territorios y Sectores</span>
      </div>

      <div className="card-body p-4">
        {msg.text && <div className={`alert alert-${msg.type} rounded-3 py-2 small`}>{msg.text}</div>}

        <div className="row g-4">
          {/* Formulario Crear JJVV */}
          <div className="col-lg-5 border-end pe-lg-4">
            <h6 className="fw-bold text-danger mb-3">Registrar Nueva Junta Vecinal</h6>
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label fw-bold small text-secondary">Nombre de la Junta Vecinal *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ej. Junta Vecinal N°25 San Joaquín"
                  value={formData.nombre}
                  onChange={e => setFormData({ ...formData, nombre: e.target.value })}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-bold small text-secondary">Territorio / Sector *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ej. Sector Sur, UV 25"
                  value={formData.territorio}
                  onChange={e => setFormData({ ...formData, territorio: e.target.value })}
                  required
                />
              </div>

              <button type="submit" className="btn btn-danger-custom w-100 fw-bold py-2">
                Guardar Junta Vecinal
              </button>
            </form>

            <div className="alert alert-light border rounded-3 mt-4 small text-muted">
              ℹ️ Este apartado está destinado exclusivamente a la administración de juntas vecinales y sectores territoriales.
            </div>
          </div>

          {/* Listado de Juntas Vecinales */}
          <div className="col-lg-7 ps-lg-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold text-dark mb-0">Juntas Vecinales Registradas</h6>
              <span className="small text-muted">{juntas.length} juntas activas</span>
            </div>

            {loading ? (
              <div className="text-center py-4"><div className="spinner-border text-danger"></div></div>
            ) : juntas.length === 0 ? (
              <div className="alert alert-light text-center py-4 border rounded-3 text-muted">
                No hay juntas vecinales ni lugares de inscripción registrados.
              </div>
            ) : (
              <div className="list-group">
                {juntas.map(j => (
                  <div key={j.id} className="list-group-item p-3 border-0 shadow-sm mb-3 rounded-4 bg-white">
                    <div className="d-flex justify-content-between align-items-center">
                      <div>
                        <h6 className="fw-bold mb-1 text-danger">{j.nombre}</h6>
                        <div className="small text-muted">📍 Territorio: {j.territorio || 'Sin especificar'}</div>
                      </div>
                      <span className="badge bg-success px-3 py-2">Activa</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
