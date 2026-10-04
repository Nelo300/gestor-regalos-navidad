import React, { useState } from 'react';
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
    adulto_contacto: ''
  });

  const [status, setStatus] = useState({ loading: false, error: '', success: '', registeredName: '' });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleResetForAnother = () => {
    setFormData({
      rut: '',
      nombre: '',
      edad: '',
      sexo: 'M',
      adulto_rut: '',
      adulto_nombre: '',
      adulto_contacto: ''
    });
    setStatus({ loading: false, error: '', success: '', registeredName: '' });
    setStep(1);
  };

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
            error: `El niño/a con RUT ${ninoRut} ya está registrado/a en la base de datos.`,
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
        // Guardado local de respaldo
        const currentLocals = JSON.parse(localStorage.getItem('beneficiarios_locales') || '[]');
        
        const newRecord = {
          id: Date.now(),
          rut: ninoRut,
          nombre: ninoNombre,
          edad: ninoEdad,
          sexo: ninoSexo,
          adulto_rut: adultoRut,
          adulto_nombre: adultoNombre,
          adulto_contacto: adultoContacto,
          junta_vecinal: 'Junta Vecinal N°1 - San Joaquín Centro'
        };

        const updatedLocals = [newRecord, ...currentLocals];
        localStorage.setItem('beneficiarios_locales', JSON.stringify(updatedLocals));

        setStatus({
          loading: false,
          error: '',
          success: `¡Niño/a ${ninoNombre} registrado/a exitosamente!`,
          registeredName: ninoNombre
        });

        return;
      }
    } catch (err) {
      console.error("Error al registrar:", err);
      setStatus({
        loading: false,
        error: `Error al guardar: ${err.message || 'Verifica la conexión a la base de datos.'}`,
        success: '',
        registeredName: ''
      });
    }
  };

  return (
    <div className="card shadow-sm border-0 rounded-4 glass">
      {/* Cabecera Principal */}
      <div className="card-header bg-danger bg-gradient text-white p-3 rounded-top-4 d-flex justify-content-between align-items-center">
        <h5 className="fw-bold mb-0">Ingreso de Beneficiario</h5>
        <span className="badge bg-light text-danger fw-bold">Paso {step} de 2</span>
      </div>

      <div className="card-body p-4">
        {status.success ? (
          <div className="p-4 rounded-4 bg-success bg-opacity-10 border border-success text-center">
            <h4 className="fw-bold text-success mb-2">¡Inscripción Guardada Exitosamente!</h4>
            <p className="text-dark fs-5 mb-4">
              El beneficiario/a <strong>{status.registeredName}</strong> ha sido inscrito/a correctamente en la nómina.
            </p>
            <div className="d-flex flex-wrap justify-content-center gap-3">
              <button
                type="button"
                className="btn btn-success rounded-pill px-4 fw-bold shadow-sm"
                onClick={handleResetForAnother}
              >
                Ingresar Otro Niño/a
              </button>
              {onViewList && (
                <button
                  type="button"
                  className="btn btn-outline-dark rounded-pill px-4 fw-bold"
                  onClick={onViewList}
                >
                  Ver Niños Registrados
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {status.error && (
              <div className="alert alert-danger rounded-3 p-3 mb-4">
                {status.error}
              </div>
            )}

            {/* PASO 1: DATOS DEL NIÑO / NIÑA */}
            {step === 1 && (
              <div>
                <div className="border-start border-4 border-danger ps-3 mb-4">
                  <h5 className="fw-bold text-danger mb-1">Paso 1: Datos del Niño/a</h5>
                </div>

                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label fw-bold text-dark small">RUT del Niño/a *</label>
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
                    <label className="form-label fw-bold text-dark small">Nombre Completo del Niño/a *</label>
                    <input
                      type="text"
                      className="form-control bg-light"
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
                    <label className="form-label fw-bold text-dark small">Sexo *</label>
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

                <div className="d-flex justify-content-end border-top pt-3">
                  <button
                    type="button"
                    className="btn btn-danger rounded-pill px-4 fw-bold shadow-sm"
                    onClick={handleNextStep}
                  >
                    Siguiente: Datos del Adulto &rarr;
                  </button>
                </div>
              </div>
            )}

            {/* PASO 2: DATOS DEL ADULTO RESPONSABLE */}
            {step === 2 && (
              <form onSubmit={handleSubmit}>
                <div className="border-start border-4 border-danger ps-3 mb-4">
                  <h5 className="fw-bold text-danger mb-1">Paso 2: Datos del Adulto Responsable</h5>
                </div>

                <div className="alert alert-light border rounded-3 p-3 mb-4 d-flex justify-content-between align-items-center">
                  <div>
                    <small className="text-muted text-uppercase fw-bold d-block">Resumen del Niño/a:</small>
                    <strong>{formData.nombre || 'Sin nombre'}</strong> ({formData.rut || 'Sin RUT'}) - {formData.edad || '0'} años, Sexo: {formData.sexo}
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm rounded-pill fw-bold"
                    onClick={handlePrevStep}
                  >
                    Editar Niño/a
                  </button>
                </div>

                <div className="row g-3 mb-4">
                  <div className="col-md-4">
                    <label className="form-label fw-bold text-dark small">RUT Adulto Responsable *</label>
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
                    <label className="form-label fw-bold text-dark small">Nombre Completo Adulto *</label>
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
                    <label className="form-label fw-bold text-dark small">Teléfono de Contacto *</label>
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

                <div className="d-flex justify-content-between align-items-center border-top pt-3">
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill px-4 fw-bold"
                    onClick={handlePrevStep}
                  >
                    &larr; Volver a Paso 1
                  </button>

                  <button
                    type="submit"
                    className="btn btn-danger rounded-pill px-5 fw-bold shadow-sm"
                    disabled={status.loading}
                  >
                    {status.loading ? (
                      <><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Guardando...</>
                    ) : (
                      'Registrar Beneficiario'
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
