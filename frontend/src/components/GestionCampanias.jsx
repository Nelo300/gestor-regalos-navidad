import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

export default function GestionCampanias() {
  const [campanias, setCampanias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    nombre: '',
    anio: new Date().getFullYear().toString(),
    observaciones: '',
    activa: true
  });
  const [msg, setMsg] = useState({ type: '', text: '' });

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

      if (!error && data && data.length > 0) {
        setCampanias(data);
      } else {
        // Backup local
        const local = JSON.parse(localStorage.getItem('campanias_locales') || '[]');
        if (local.length === 0) {
          const defaultList = [
            { id: 1, nombre: 'Campaña Navideña 2026', anio: 2026, observaciones: 'Campaña Oficial Municipal', activa: true },
            { id: 2, nombre: 'Campaña Navideña 2025', anio: 2025, observaciones: 'Campaña Año Anterior', activa: false }
          ];
          setCampanias(defaultList);
          localStorage.setItem('campanias_locales', JSON.stringify(defaultList));
        } else {
          setCampanias(local);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleActivar = async (idToActivate) => {
    setMsg({ type: '', text: '' });

    try {
      // 1. Desactivar todas las campañas en Supabase
      await supabase.from('campania').update({ activa: false }).neq('id', 0);
      // 2. Activar únicamente la seleccionada
      const { error } = await supabase.from('campania').update({ activa: true }).eq('id', idToActivate);

      if (error) throw error;

      const updated = campanias.map(c => ({
        ...c,
        activa: String(c.id) === String(idToActivate)
      }));
      setCampanias(updated);
      localStorage.setItem('campanias_locales', JSON.stringify(updated));

      setMsg({ type: 'success', text: '✅ ¡Campaña activada correctamente en Supabase! (Las demás campañas han sido desactivadas)' });

    } catch (err) {
      console.error("Error al activar campaña:", err);
      setMsg({ type: 'danger', text: `❌ Error al activar en Supabase: ${err.message || 'Verifica los permisos RLS.'}` });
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
      // 1. Comprobar duplicado por año en Supabase
      const { data: existingCamp, error: errCheck } = await supabase
        .from('campania')
        .select('id, nombre')
        .eq('anio', anioNum);

      if (!errCheck && existingCamp && existingCamp.length > 0) {
        setMsg({ type: 'warning', text: `⚠️ Ya existe una Campaña Navideña registrada para el año ${anioNum} (${existingCamp[0].nombre}).` });
        return;
      }

      // 2. Si la nueva es activa, desactivar las existentes en Supabase
      if (formData.activa) {
        await supabase.from('campania').update({ activa: false }).neq('id', 0);
      }

      // 3. Insertar la nueva campaña en Supabase
      const { data: newCamp, error: errInsert } = await supabase
        .from('campania')
        .insert([{
          nombre: nombreTrim,
          anio: anioNum,
          observaciones: obsTrim,
          activa: formData.activa
        }])
        .select();

      if (errInsert) {
        if (errInsert.code === '42501') {
          setMsg({
            type: 'danger',
            text: `🔒 Error de Permisos RLS (42501): La tabla "campania" en Supabase requiere desactivar RLS en el SQL Editor.`
          });
          return;
        }
        if (errInsert.code === '23505') {
          setMsg({ type: 'warning', text: `⚠️ El año ${anioNum} ya se encuentra registrado para otra campaña en Supabase.` });
          return;
        }
        throw errInsert;
      }

      const createdRecord = newCamp && newCamp.length > 0 ? newCamp[0] : {
        id: Date.now(),
        nombre: nombreTrim,
        anio: anioNum,
        observaciones: obsTrim,
        activa: formData.activa
      };

      let updatedCampanias = [...campanias];
      if (formData.activa) {
        updatedCampanias = updatedCampanias.map(c => ({ ...c, activa: false }));
      }
      updatedCampanias.unshift(createdRecord);

      setCampanias(updatedCampanias);
      localStorage.setItem('campanias_locales', JSON.stringify(updatedCampanias));

      setMsg({ type: 'success', text: '✅ ¡Campaña Navideña creada y guardada exitosamente en Supabase!' });
      setFormData({
        nombre: '',
        anio: new Date().getFullYear().toString(),
        observaciones: '',
        activa: false
      });

    } catch (err) {
      console.error("Error al crear campaña:", err);
      setMsg({ type: 'danger', text: `❌ Error al guardar en Supabase: ${err.message || 'Verifica la conexión.'}` });
    }
  };

  return (
    <div className="card shadow border-0 rounded-4 glass">
      <div className="card-header bg-dark text-white p-3 rounded-top-4 d-flex justify-content-between align-items-center">
        <h5 className="fw-bold mb-0">🎄 Gestión de Campañas Navideñas</h5>
        <span className="badge bg-warning text-dark">Máximo 1 Campaña Activa</span>
      </div>

      <div className="card-body p-4">
        {msg.text && <div className={`alert alert-${msg.type} rounded-3`}>{msg.text}</div>}

        <div className="row g-4">
          {/* Formulario Crear Campaña */}
          <div className="col-lg-5 border-end pe-lg-4">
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
                <label className="form-label fw-bold small text-secondary">Observaciones / Descripción</label>
                <textarea
                  className="form-control"
                  rows="2"
                  placeholder="Notas adicionales..."
                  value={formData.observaciones}
                  onChange={e => setFormData({ ...formData, observaciones: e.target.value })}
                ></textarea>
              </div>

              <div className="form-check form-switch mb-4">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="checkActiva"
                  checked={formData.activa}
                  onChange={e => setFormData({ ...formData, activa: e.target.checked })}
                />
                <label className="form-check-input-label fw-bold text-dark" htmlFor="checkActiva">
                  Establecer como Campaña Activa
                </label>
                <div className="form-text small text-muted">
                  ⚠️ Si activas esta campaña, las demás campañas cambiarán automáticamente a inactivas.
                </div>
              </div>

              <button type="submit" className="btn btn-danger-custom w-100 fw-bold py-2">
                ➕ Crear Campaña
              </button>
            </form>
          </div>

          {/* Lista de Campañas */}
          <div className="col-lg-7 ps-lg-4">
            <h6 className="fw-bold text-dark mb-3">Lista de Campañas Registradas</h6>

            {loading ? (
              <div className="text-center py-4"><div className="spinner-border text-danger"></div></div>
            ) : campanias.length === 0 ? (
              <p className="text-muted fst-italic">No hay campañas registradas.</p>
            ) : (
              <div className="list-group">
                {campanias.map(c => (
                  <div key={c.id} className={`list-group-item p-3 border-0 shadow-sm mb-2 rounded-3 ${c.activa ? 'border-start border-4 border-success bg-success bg-opacity-10' : 'bg-white'}`}>
                    <div className="d-flex justify-content-between align-items-center">
                      <div>
                        <h6 className="fw-bold mb-1 text-dark">
                          {c.nombre} <span className="badge bg-secondary ms-1">{c.anio}</span>
                        </h6>
                        {c.observaciones && <p className="mb-1 text-muted small">{c.observaciones}</p>}
                        {c.activa ? (
                          <span className="badge bg-success px-3 py-1">🟢 ACTIVA (En curso)</span>
                        ) : (
                          <span className="badge bg-secondary px-3 py-1">⚪ INACTIVA</span>
                        )}
                      </div>

                      {!c.activa && (
                        <button
                          className="btn btn-sm btn-outline-success rounded-pill fw-bold"
                          onClick={() => handleActivar(c.id)}
                        >
                          Activar esta
                        </button>
                      )}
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
