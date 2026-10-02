import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js';

export default function FormularioNiño({ onViewList }) {
  const [step, setStep] = useState(1);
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
  const [status, setStatus] = useState({ loading: false, error: '', success: '', registeredName: '' });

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

  // Resetear para inscribir otro niño
  const handleResetForAnother = () => {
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
    setStatus({ loading: false, error: '', success: '', registeredName: '' });
    setStep(1);
  };

  // Pasar a la Etapa 2 previa validación de la Etapa 1
  const handleNextStep = (e) => {
    if (e) e.preventDefault();
    setStatus(prev => ({ ...prev, error: '' }));

    const rutClean = formData.rut.trim();
    const nombreClean = formData.nombre.trim();
    const edadVal = formData.edad;

    if (!rutClean) {
      setStatus(prev => ({ ...prev, error: 'Por favor ingresa el RUT del niño/a.' }));
      return;
    }
    if (!nombreClean) {
      setStatus(prev => ({ ...prev, error: 'Por favor ingresa el Nombre Completo del niño/a.' }));
      return;
    }
    if (edadVal === '' || isNaN(edadVal) || parseInt(edadVal, 10) < 0) {
      setStatus(prev => ({ ...prev, error: 'Por favor ingresa una edad válida.' }));
      return;
    }

    setStep(2);
  };

  const handlePrevStep = () => {
    setStatus(prev => ({ ...prev, error: '' }));
    setStep(1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ loading: true, error: '', success: '', registeredName: '' });

    const ninoRut = formData.rut.trim();
    const ninoNombre = formData.nombre.trim();
    const ninoEdad = parseInt(formData.edad, 10);
    const ninoSexo = formData.sexo;

    const adultoRut = formData.adulto_rut.trim();
    const adultoNombre = formData.adulto_nombre.trim();
    const adultoContacto = formData.adulto_contacto.trim();

    if (!adultoRut || !adultoNombre || !adultoContacto) {
      setStatus({ loading: false, error: 'Por favor completa todos los campos del adulto responsable.', success: '', registeredName: '' });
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
      };

      const { error } = await supabase.functions.invoke('crear-inscripcion', { body: JSON.stringify(payload) });

      if (error instanceof FunctionsHttpError) {
        const httpStatus = error.context.status;
        const body = await error.context.json().catch(() => null);

        if (httpStatus === 403 && body?.error === 'beneficiario_already_enrolled') {
          setStatus({
            loading: false,
            error: `⚠️ El niño/a con RUT ${ninoRut} ya está registrado/a en la base de datos.`,
            success: '',
            registeredName: ''
          });
          return;
        } else if (httpStatus === 403 && body?.error === 'no_active_campania') {
          setStatus({
            loading: false,
            error: `No hay campaña activa donde inscribir beneficiarios.`,
            success: '',
            registeredName: ''
          });
          return;
        } else {
          console.error('Edge Function HTTP error:', httpStatus, body);
          setStatus({
            loading: false,
            error: `Ocurrió un error al guardar la inscripción. Inténtalo más tarde.`,
            success: '',
            registeredName: ''
          });
          return;
        }
      } else if (error instanceof FunctionsRelayError) {
        console.error('Supabase relay error:', error);
        setStatus({
          loading: false,
          error: `No se pudo contactar el servicio. Inténtalo de nuevo.`,
          success: '',
          registeredName: ''
        });
        return;
      } else if (error instanceof FunctionsFetchError) {
        console.error('Function fetch error:', error);
        setStatus({
          loading: false,
          error: `No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.`,
          success: '',
          registeredName: ''
        });
        return;
      } else {
        // Guardado local de respaldo si la Edge Function simulada no persiste directo
        const currentLocals = JSON.parse(localStorage.getItem('beneficiarios_locales') || '[]');
        const juntaSeleccionada = juntas.find(j => String(j.id) === String(formData.junta_vecinal_id))?.nombre || 'Junta Vecinal N°1 - San Joaquín Centro';
        
        const newRecord = {
          id: Date.now(),
          rut: ninoRut,
          nombre: ninoNombre,
          edad: ninoEdad,
          sexo: ninoSexo,
          adulto_rut: adultoRut,
          adulto_nombre: adultoNombre,
          adulto_contacto: adultoContacto,
          junta_vecinal: juntaSeleccionada
        };

        const updatedLocals = [newRecord, ...currentLocals];
        localStorage.setItem('beneficiarios_locales', JSON.stringify(updatedLocals));

        setStatus({
          loading: false,
          error: '',
          success: `¡Niño/a ${ninoNombre} registrado/a exitosamente en el sistema!`,
          registeredName: ninoNombre
        });

        // NOTA: Permanecer en la misma pantalla para ver la confirmación y permitir nuevos ingresos.
        return;
      }
    } catch (err) {
      console.error("Error al registrar:", err);
      setStatus({
        loading: false,
        error: `❌ Error al guardar: ${err.message || 'Verifica la conexión a la base de datos.'}`,
        success: '',
        registeredName: ''
      });
    }
  };

  return (
    <div className="card shadow border-0 rounded-4 glass">
      {/* Cabecera Principal */}
      <div className="card-header bg-danger bg-gradient text-white p-3 rounded-top-4 d-flex justify-content-between align-items-center">
        <h5 className="fw-bold mb-0">📋 Inscripción Paso a Paso de Beneficiario</h5>
        <span className="badge bg-light text-danger fw-bold">Paso {step} de 2</span>
      </div>

      <div className="card-body p-4">
        {/* Banner de Éxito de Registro Permaneciendo en la Vista */}
        {status.success ? (
          <div className="p-4 rounded-4 bg-success bg-opacity-10 border border-success border-2 mb-4 text-center">
            <div className="fs-1 mb-2">🎉</div>
            <h4 className="fw-bold text-success mb-2">¡Inscripción Guardada Exitosamente!</h4>
            <p className="text-dark fs-5 mb-4">
              El beneficiario/a <strong>{status.registeredName}</strong> ha sido inscrito/a correctamente en la nómina.
            </p>
            <div className="d-flex flex-wrap justify-content-center gap-3">
              <button
                type="button"
                className="btn btn-success btn-lg rounded-pill px-4 fw-bold shadow-sm"
                onClick={handleResetForAnother}
              >
                ➕ Ingresar Otro Niño/a
              </button>
              {onViewList && (
                <button
                  type="button"
                  className="btn btn-outline-dark btn-lg rounded-pill px-4 fw-bold"
                  onClick={onViewList}
                >
                  📋 Ver Nómina de Niños Inscritos
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Barra de Progreso Visual por Etapas */}
            <div className="mb-4">
              <div className="d-flex justify-content-between mb-2">
                <button
                  type="button"
                  className={`btn btn-sm rounded-pill fw-bold ${step === 1 ? 'btn-danger' : 'btn-outline-danger'}`}
                  onClick={() => setStep(1)}
                >
                  1️⃣ Etapa 1: Datos del Niño/a
                </button>
                <button
                  type="button"
                  className={`btn btn-sm rounded-pill fw-bold ${step === 2 ? 'btn-danger' : 'btn-outline-secondary'}`}
                  onClick={handleNextStep}
                >
                  2️⃣ Etapa 2: Datos del Tutor y Registro
                </button>
              </div>
              <div className="progress" style={{ height: '8px' }}>
                <div
                  className="progress-bar bg-danger progress-bar-striped progress-bar-animated"
                  role="progressbar"
                  style={{ width: step === 1 ? '50%' : '100%' }}
                ></div>
              </div>
            </div>

            {status.error && (
              <div className="alert alert-danger rounded-3 p-3 mb-4 d-flex align-items-center gap-2">
                <span className="fs-4">⚠️</span>
                <div>{status.error}</div>
              </div>
            )}

            {/* ETAPA 1: DATOS DEL NIÑO / NIÑA */}
            {step === 1 && (
              <div>
                <div className="border-start border-4 border-danger ps-3 mb-4">
                  <h5 className="fw-bold text-danger mb-1">Etapa 1: Datos Personales del Niño o Niña</h5>
                  <p className="text-secondary small mb-0">Ingresa la información oficial del menor que recibirá el beneficio.</p>
                </div>

                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label fw-bold text-dark small">RUT del Niño/a *</label>
                    <input
                      type="text"
                      className="form-control form-control-lg bg-light"
                      name="rut"
                      placeholder="Ej. 25.123.456-7"
                      value={formData.rut}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-bold text-dark small">Nombre Completo del Niño/a *</label>
                    <input
                      type="text"
                      className="form-control form-control-lg bg-light"
                      name="nombre"
                      placeholder="Ej. Camila Andrea Muñoz Silva"
                      value={formData.nombre}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                <div className="row g-3 mb-4">
                  <div className="col-md-6">
                    <label className="form-label fw-bold text-dark small">Edad (Años) *</label>
                    <input
                      type="number"
                      className="form-control form-control-lg bg-light"
                      name="edad"
                      min="0" max="15"
                      placeholder="Ej. 6"
                      value={formData.edad}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-bold text-dark small">Sexo *</label>
                    <select
                      className="form-select form-select-lg bg-light"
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

                <div className="d-flex justify-content-end border-top pt-3">
                  <button
                    type="button"
                    className="btn btn-danger btn-lg rounded-pill px-5 fw-bold shadow-sm"
                    onClick={handleNextStep}
                  >
                    Siguiente: Datos del Tutor ➔
                  </button>
                </div>
              </div>
            )}

            {/* ETAPA 2: DATOS DEL TUTOR Y CONFIRMACIÓN */}
            {step === 2 && (
              <form onSubmit={handleSubmit}>
                <div className="border-start border-4 border-success ps-3 mb-4">
                  <h5 className="fw-bold text-success mb-1">Etapa 2: Adulto Responsable y Confirmación</h5>
                  <p className="text-secondary small mb-0">Ingresa los datos del padre o tutor legal a cargo del menor.</p>
                </div>

                {/* Resumen del niño de la etapa 1 */}
                <div className="alert alert-light border rounded-3 p-3 mb-4 d-flex justify-content-between align-items-center">
                  <div>
                    <small className="text-muted text-uppercase fw-bold d-block">Resumen del Niño/a:</small>
                    <strong>👶 {formData.nombre || 'Sin nombre'}</strong> ({formData.rut || 'Sin RUT'}) - {formData.edad || '0'} años, Sexo: {formData.sexo}
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm rounded-pill fw-bold"
                    onClick={handlePrevStep}
                  >
                    ✏️ Editar Niño/a
                  </button>
                </div>

                <div className="row g-3 mb-3">
                  <div className="col-md-4">
                    <label className="form-label fw-bold text-dark small">RUT Adulto Responsable *</label>
                    <input
                      type="text"
                      className="form-control form-control-lg bg-light"
                      name="adulto_rut"
                      placeholder="Ej. 15.678.901-2"
                      value={formData.adulto_rut}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label fw-bold text-dark small">Nombre Completo Adulto *</label>
                    <input
                      type="text"
                      className="form-control form-control-lg bg-light"
                      name="adulto_nombre"
                      placeholder="Ej. Maria Josefa Pérez"
                      value={formData.adulto_nombre}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label fw-bold text-dark small">Teléfono de Contacto *</label>
                    <input
                      type="text"
                      className="form-control form-control-lg bg-light"
                      name="adulto_contacto"
                      placeholder="Ej. +56912345678"
                      value={formData.adulto_contacto}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                <div className="row g-3 mb-4">
                  <div className="col-md-6">
                    <label className="form-label fw-bold text-dark small">Junta Vecinal *</label>
                    <select
                      className="form-select form-select-lg bg-light"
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
                    <label className="form-label fw-bold text-dark small">Campaña Navideña *</label>
                    <select
                      className="form-select form-select-lg bg-light"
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

                <div className="d-flex justify-content-between align-items-center border-top pt-3">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-lg rounded-pill px-4 fw-bold"
                    onClick={handlePrevStep}
                  >
                    🠔 Volver a Etapa 1
                  </button>

                  <button
                    type="submit"
                    className="btn btn-success btn-lg rounded-pill px-5 fw-bold shadow-sm"
                    disabled={status.loading}
                  >
                    {status.loading ? (
                      <><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Guardando...</>
                    ) : (
                      '💾 Registrar Beneficiario'
                    )}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}

