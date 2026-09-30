import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js'

export default function FormularioNiño({ onSuccess }) {
  const [formData, setFormData] = useState({
    // Datos Niño
    rut: '',
    nombre: '',
    edad: '',
    sexo: 'M',
    // Datos Adulto Responsable
    adulto_rut: '',
    adulto_nombre: '',
    adulto_contacto: '',
    // Relaciones
    junta_vecinal_id: '',
    campania_id: '',
  });

  const [juntas, setJuntas] = useState([]);
  const [campanias, setCampanias] = useState([]);
  const [status, setStatus] = useState({ loading: false, error: '', success: '' });

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      // Cargar Juntas Vecinales desde Supabase
      const { data: dataJuntas } = await supabase.from('junta_vecinal').select('*');
      if (dataJuntas && dataJuntas.length > 0) {
        const juntasDB = dataJuntas.map(j => ({ ...j, isFromDB: true }));
        setJuntas(juntasDB);
        setFormData(prev => ({ ...prev, junta_vecinal_id: juntasDB[0].id }));
      } else {
        // Intentar sembrar Juntas Vecinales por defecto en Supabase si está vacía
        try {
          const { data: seededJuntas } = await supabase
            .from('junta_vecinal')
            .insert([
              { nombre: 'Junta Vecinal N°1 - San Joaquín Centro', territorio: 'Unidad Vecinal 1' },
              { nombre: 'Junta Vecinal N°5 - La Legua', territorio: 'Unidad Vecinal 5' },
              { nombre: 'Junta Vecinal N°12 - Germán Riesco', territorio: 'Unidad Vecinal 12' },
              { nombre: 'Junta Vecinal N°18 - La Castrina', territorio: 'Unidad Vecinal 18' }
            ])
            .select();

          if (seededJuntas && seededJuntas.length > 0) {
            const juntasDB = seededJuntas.map(j => ({ ...j, isFromDB: true }));
            setJuntas(juntasDB);
            setFormData(prev => ({ ...prev, junta_vecinal_id: juntasDB[0].id }));
          } else {
            throw new Error("No se pudo sembrar juntas");
          }
        } catch {
          // Juntas fallback visuales
          const defaultJuntas = [
            { id: '1', nombre: 'Junta Vecinal N°1 - San Joaquín Centro', isFromDB: false },
            { id: '2', nombre: 'Junta Vecinal N°5 - La Legua', isFromDB: false },
            { id: '3', nombre: 'Junta Vecinal N°12 - Germán Riesco', isFromDB: false },
            { id: '4', nombre: 'Junta Vecinal N°18 - La Castrina', isFromDB: false }
          ];
          setJuntas(defaultJuntas);
          setFormData(prev => ({ ...prev, junta_vecinal_id: '1' }));
        }
      }

      // Cargar Campaña Activa desde Supabase
      const { data: dataCampanias } = await supabase
        .from('campania')
        .select('*')
        .eq('activa', true);

      if (dataCampanias && dataCampanias.length > 0) {
        const campaniasDB = dataCampanias.map(c => ({ ...c, isFromDB: true }));
        setCampanias(campaniasDB);
        setFormData(prev => ({ ...prev, campania_id: campaniasDB[0].id }));
      } else {
        const defaultCampania = [{ id: '1', nombre: 'Campaña Navideña 2026 (Oficial)', anio: 2026, activa: true, isFromDB: false }];
        setCampanias(defaultCampania);
        setFormData(prev => ({ ...prev, campania_id: '1' }));
      }
    } catch (err) {
      console.error("Error al cargar listas del formulario:", err);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ loading: true, error: '', success: '' });

    const ninoRut = formData.rut.trim();
    const ninoNombre = formData.nombre.trim();
    const ninoEdad = parseInt(formData.edad, 10);
    const ninoSexo = formData.sexo;

    const adultoRut = formData.adulto_rut.trim();
    const adultoNombre = formData.adulto_nombre.trim();
    const adultoContacto = formData.adulto_contacto.trim();

    if (!ninoRut || !ninoNombre || !adultoRut || !adultoNombre) {
      setStatus({ loading: false, error: 'Por favor completa todos los campos obligatorios (*).', success: '' });
      return;
    }

    try {

      const payload = {
        "adulto_responsable": {
          "rut": adultoRut,
          "nombre": adultoNombre,
          "contacto": adultoContacto
        },
        "beneficiario": {
          "rut": ninoRut,
          "nombre": ninoNombre,
          "edad": ninoEdad,
          "sexo": ninoSexo
        }
      }
      const { data, error } = await supabase.functions.invoke('crear-inscripcion', { body: JSON.stringify(payload) });

      if (error instanceof FunctionsHttpError) {
        const status = error.context.status
        const body = await error.context.json().catch(() => null)

        if (
          status === 403 &&
          body?.error === 'beneficiario_already_enrolled'
        ) {
          setStatus({
            loading: false,
            error: `⚠️ El niño/a con RUT ${ninoRut} ya está registrado/a en la base de datos.`,
            success: ''
          });
          return;
        } else if (
          status === 403 &&
          body?.error === 'no_active_campania'
        ) {
          setStatus({
            loading: false,
            error: `No hay campaña activa donde inscribir beneficiarios.`,
            success: ''
          });
          return;
        } else {
          console.error('Edge Function HTTP error:', status, body)
          setStatus({
            loading: false,
            error: `Ocurrió un error, intentalo mas tarde.`,
            success: ''
          });
          return;
        }

      } else if (error instanceof FunctionsRelayError) {
        console.error('Supabase relay error:', error)
        setStatus({
          loading: false,
          error: `No se pudo contactar el servicio. Inténtalo de nuevo.`,
          success: ''
        });
        return
      } else if (error instanceof FunctionsFetchError) {
        console.error('Function fetch error:', error)
        setStatus({
          loading: false,
          error: `No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.`,
          success: ''
        });
        return
      } else {
        setStatus({
          loading: false,
          error: '',
          success: '✅ ¡Niño/a e Inscripción guardados exitosamente en la base de datos!'
        });



        // Limpiar campos del niño conservando la junta vecinal y campaña seleccionadas
        setFormData(prev => ({
          ...prev,
          rut: '',
          nombre: '',
          edad: '',
          sexo: 'M',
          adulto_rut: '',
          adulto_nombre: '',
          adulto_contacto: ''
        }));

        if (onSuccess) onSuccess();
        return;
      }
    } catch (err) {
      console.error("Error al registrar:", err);
      setStatus({
        loading: false,
        error: `❌ Error al guardar: ${err.message || 'Verifica la conexión a la base de datos.'}`,
        success: ''
      });
    }
  };

  return (
    <div className="card shadow border-0 rounded-4 glass">
      <div className="card-header bg-danger bg-gradient text-white p-3 rounded-top-4">
        <h5 className="fw-bold mb-0">📋 Formulario de Inscripción de Beneficiario</h5>
      </div>

      <div className="card-body p-4">
        {status.success && <div className="alert alert-success rounded-3">{status.success}</div>}
        {status.error && <div className="alert alert-warning rounded-3">{status.error}</div>}

        <form onSubmit={handleSubmit}>
          {/* SECCIÓN 1: DATOS DEL NIÑO */}
          <h6 className="fw-bold text-danger mb-3 border-bottom pb-2">1. Datos del Niño / Niña</h6>

          <div className="row g-3 mb-3">
            <div className="col-md-6">
              <label className="form-label fw-bold text-secondary small">RUT del Niño/a *</label>
              <input
                type="text"
                className="form-control bg-light"
                name="rut"
                placeholder="Ej. 25.123.456-7"
                value={formData.rut}
                onChange={handleChange}
                required
              />
            </div>

            <div className="col-md-6">
              <label className="form-label fw-bold text-secondary small">Nombre Completo del Niño/a *</label>
              <input
                type="text"
                className="form-control bg-light"
                name="nombre"
                placeholder="Ej. Camila Andrea Muñoz"
                value={formData.nombre}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="row g-3 mb-4">
            <div className="col-md-6">
              <label className="form-label fw-bold text-secondary small">Edad (Años) *</label>
              <input
                type="number"
                className="form-control bg-light"
                name="edad"
                min="0" max="15"
                placeholder="Ej. 6"
                value={formData.edad}
                onChange={handleChange}
                required
              />
            </div>

            <div className="col-md-6">
              <label className="form-label fw-bold text-secondary small">Sexo *</label>
              <select
                className="form-select bg-light"
                name="sexo"
                value={formData.sexo}
                onChange={handleChange}
                required
              >
                <option value="M">Masculino (M)</option>
                <option value="F">Femenino (F)</option>
              </select>
            </div>
          </div>

          {/* SECCIÓN 2: DATOS ADULTO RESPONSABLE */}
          <h6 className="fw-bold text-danger mb-3 border-bottom pb-2">2. Adulto Responsable (Tutor / Padre)</h6>

          <div className="row g-3 mb-3">
            <div className="col-md-4">
              <label className="form-label fw-bold text-secondary small">RUT Adulto *</label>
              <input
                type="text"
                className="form-control bg-light"
                name="adulto_rut"
                placeholder="Ej. 15.678.901-2"
                value={formData.adulto_rut}
                onChange={handleChange}
                required
              />
            </div>

            <div className="col-md-4">
              <label className="form-label fw-bold text-secondary small">Nombre Completo Adulto *</label>
              <input
                type="text"
                className="form-control bg-light"
                name="adulto_nombre"
                placeholder="Ej. Maria Josefa Pérez"
                value={formData.adulto_nombre}
                onChange={handleChange}
                required
              />
            </div>

            <div className="col-md-4">
              <label className="form-label fw-bold text-secondary small">Teléfono de Contacto *</label>
              <input
                type="text"
                className="form-control bg-light"
                name="adulto_contacto"
                placeholder="Ej. +56912345678"
                value={formData.adulto_contacto}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* SECCIÓN 3: ASIGNACIÓN DE JUNTA VECINAL Y CAMPAÑA */}
          <h6 className="fw-bold text-danger mb-3 border-bottom pb-2">3. Junta Vecinal y Campaña Navideña</h6>

          <div className="row g-3 mb-4">
            <div className="col-md-6">
              <label className="form-label fw-bold text-secondary small">Junta Vecinal que Inscribe *</label>
              <select
                className="form-select bg-light"
                name="junta_vecinal_id"
                value={formData.junta_vecinal_id}
                onChange={handleChange}
                required
              >
                {juntas.map(j => (
                  <option key={j.id} value={j.id}>{j.nombre}</option>
                ))}
              </select>
            </div>

            <div className="col-md-6">
              <label className="form-label fw-bold text-secondary small">Campaña Asociada *</label>
              <select
                className="form-select bg-light"
                name="campania_id"
                value={formData.campania_id}
                onChange={handleChange}
                required
              >
                {campanias.map(c => (
                  <option key={c.id} value={c.id}>{c.nombre} ({c.anio || 2026})</option>
                ))}
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-danger-custom w-100 py-3 fs-5 fw-bold shadow-sm" disabled={status.loading}>
            {status.loading ? (
              <><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Procesando...</>
            ) : (
              '💾 Guardar e Inscribir Beneficiario'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
