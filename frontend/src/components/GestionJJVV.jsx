import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

export default function GestionJJVV() {
  const [juntas, setJuntas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({ nombre: '', territorio: '', encargado: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchJJVV();
  }, []);

  const fetchJJVV = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('junta_vecinal').select('*');
      if (!error && data && data.length > 0) {
        setJuntas(data);
        localStorage.setItem('jjvv_locales', JSON.stringify(data));
      } else {
        const local = JSON.parse(localStorage.getItem('jjvv_locales') || '[]');
        if (local.length === 0) {
          const defaultJJVV = [
            { id: 1, nombre: 'Junta Vecinal N°1 - San Joaquín Centro', territorio: 'Unidad Vecinal 1', encargado: 'Carlos Silva' },
            { id: 2, nombre: 'Junta Vecinal N°5 - La Legua', territorio: 'Unidad Vecinal 5', encargado: 'Ana Morales' },
            { id: 3, nombre: 'Junta Vecinal N°12 - Germán Riesco', territorio: 'Unidad Vecinal 12', encargado: 'Roberto Gómez' },
            { id: 4, nombre: 'Junta Vecinal N°18 - La Castrina', territorio: 'Unidad Vecinal 18', encargado: 'Elena Fuentes' }
          ];
          setJuntas(defaultJJVV);
          localStorage.setItem('jjvv_locales', JSON.stringify(defaultJJVV));
        } else {
          setJuntas(local);
        }
      }
    } catch (err) {
      console.error("Error al cargar JJVV:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });

    const nombreTrim = formData.nombre.trim();
    const territorioTrim = formData.territorio.trim();
    const encargadoTrim = formData.encargado.trim() || 'Por Asignar';

    if (!nombreTrim || !territorioTrim) {
      setMsg({ type: 'danger', text: 'El nombre y territorio son obligatorios.' });
      return;
    }

    try {
      // 1. Comprobar duplicados en Supabase por Nombre
      const { data: existingJJVV, error: errCheck } = await supabase
        .from('junta_vecinal')
        .select('id, nombre')
        .ilike('nombre', nombreTrim);

      if (!errCheck && existingJJVV && existingJJVV.length > 0) {
        setMsg({ type: 'warning', text: `⚠️ Ya existe una Junta Vecinal con el nombre "${nombreTrim}" en la base de datos.` });
        return;
      }

      // 2. Guardar en Supabase
      const { data: newJJVV, error: errInsert } = await supabase
        .from('junta_vecinal')
        .insert([{
          nombre: nombreTrim,
          territorio: territorioTrim
        }])
        .select();

      if (errInsert) {
        if (errInsert.code === '42501') {
          setMsg({
            type: 'danger',
            text: `🔒 Error de Permisos RLS (42501): La tabla "junta_vecinal" en Supabase requiere desactivar RLS en el SQL Editor.`
          });
          return;
        }
        throw errInsert;
      }

      const recordToSave = newJJVV && newJJVV.length > 0 ? { ...newJJVV[0], encargado: encargadoTrim } : {
        id: Date.now(),
        nombre: nombreTrim,
        territorio: territorioTrim,
        encargado: encargadoTrim
      };

      const updated = [recordToSave, ...juntas];
      setJuntas(updated);
      localStorage.setItem('jjvv_locales', JSON.stringify(updated));

      setMsg({ type: 'success', text: '✅ ¡Junta Vecinal registrada exitosamente en la base de datos de Supabase!' });
      setFormData({ nombre: '', territorio: '', encargado: '' });

    } catch (err) {
      console.error("Error al crear JJVV:", err);
      setMsg({ type: 'danger', text: `❌ Error al guardar en Supabase: ${err.message || 'Verifica la conexión.'}` });
    }
  };

  return (
    <div className="card shadow border-0 rounded-4 glass">
      <div className="card-header bg-dark text-white p-3 rounded-top-4">
        <h5 className="fw-bold mb-0">🏠 Gestión de Juntas Vecinales</h5>
      </div>

      <div className="card-body p-4">
        {msg.text && <div className={`alert alert-${msg.type} rounded-3`}>{msg.text}</div>}

        <div className="row g-4">
          <div className="col-lg-5 border-end pe-lg-4">
            <h6 className="fw-bold text-danger mb-3">Registrar Nueva Junta Vecinal</h6>
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label fw-bold small text-secondary">Nombre de la JJVV *</label>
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

              <div className="mb-3">
                <label className="form-label fw-bold small text-secondary">Encargado / Presidente</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ej. María Fernández"
                  value={formData.encargado}
                  onChange={e => setFormData({ ...formData, encargado: e.target.value })}
                />
              </div>

              <button type="submit" className="btn btn-danger-custom w-100 fw-bold py-2">
                ➕ Agregar Junta Vecinal
              </button>
            </form>
          </div>

          <div className="col-lg-7 ps-lg-4">
            <h6 className="fw-bold text-dark mb-3">Juntas Vecinales Vigentes</h6>

            {loading ? (
              <div className="text-center py-4"><div className="spinner-border text-danger"></div></div>
            ) : (
              <div className="list-group">
                {juntas.map(j => (
                  <div key={j.id} className="list-group-item p-3 border-0 shadow-sm mb-2 rounded-3 bg-white">
                    <div className="d-flex justify-content-between align-items-center">
                      <div>
                        <h6 className="fw-bold mb-1 text-danger">{j.nombre}</h6>
                        <div className="small text-muted">📍 Territorio: {j.territorio}</div>
                        <div className="small text-secondary">👤 Encargado: {j.encargado || 'Por asignar'}</div>
                      </div>
                      <span className="badge bg-success">Activa</span>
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
