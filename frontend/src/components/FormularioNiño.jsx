import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js';
import QRScannerAdulto from './QRScannerAdulto';
import { validateRut, formatRut, validateIpe, formatIpe, getExpectedDv } from '../utils/rutIpeUtils';

export default function FormularioNiño({ onViewList }) {
  const [step, setStep] = useState(1);
  const [tipoIdentificacion, setTipoIdentificacion] = useState('RUT'); // 'RUT' | 'IPE'
  const [modoAdulto, setModoAdulto] = useState('MANUAL'); // 'MANUAL' (principal) | 'SCANNER' (opcional)
  const [qrScannedData, setQrScannedData] = useState(null);

  const [formData, setFormData] = useState({
    // Datos Niño/a
    tipo_identificacion: 'RUT',
    identificador: '',
    nombre: '',
    edad: '',
    sexo: 'M',
    // Datos Adulto Responsable (SOLO EL DEL ADULTO RESPONSABLE)
    adulto_rut: '',
    adulto_nombre: '',
    adulto_contacto: '',
    adulto_origen: 'MANUAL', // 'MANUAL' (principal) | 'QR_CARNET' (opcional)
    adulto_serial: ''
  });

  const [status, setStatus] = useState({
    loading: false,
    error: '',
    success: '',
    registeredName: '',
    registeredId: '',
    registeredTipo: 'RUT'
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleTipoIdentificacionChange = (tipo) => {
    setTipoIdentificacion(tipo);
    setFormData(prev => ({
      ...prev,
      tipo_identificacion: tipo,
      identificador: ''
    }));
    setStatus(prev => ({ ...prev, error: '' }));
  };

  const handleResetForAnother = () => {
    setFormData({
      tipo_identificacion: 'RUT',
      identificador: '',
      nombre: '',
      edad: '',
      sexo: 'M',
      adulto_rut: '',
      adulto_nombre: '',
      adulto_contacto: '',
      adulto_origen: 'MANUAL',
      adulto_serial: ''
    });
    setTipoIdentificacion('RUT');
    setModoAdulto('MANUAL');
    setQrScannedData(null);
    setStatus({ loading: false, error: '', success: '', registeredName: '', registeredId: '', registeredTipo: 'RUT' });
    setStep(1);
  };

  // Validación y paso al paso 2
  const handleNextStep = (e) => {
    if (e) e.preventDefault();
    setStatus(prev => ({ ...prev, error: '' }));

    const idClean = formData.identificador.trim();
    const nombreClean = formData.nombre.trim();
    const edadVal = formData.edad;

    if (!idClean) {
      setStatus(prev => ({
        ...prev,
        error: `Por favor ingresa el ${tipoIdentificacion === 'RUT' ? 'RUT' : 'IPE (Identificador Provisorio Escolar)'} del niño/a.`
      }));
      return;
    }

    // Validación según tipo de identificación
    if (tipoIdentificacion === 'RUT') {
      if (!validateRut(idClean)) {
        const expected = getExpectedDv(idClean);
        const cuerpoClean = idClean.replace(/[^0-9kK]/g, '');
        const cuerpo = cuerpoClean.length >= 8 ? cuerpoClean.slice(0, -1) : cuerpoClean;
        const msg = expected
          ? `Los datos ingresados no son válidos: El RUT del niño/a no es válido según el dígito verificador. Para el número ${formatRut(cuerpo + '0').slice(0, -2)} el dígito verificador correcto es -${expected} (ej: ${formatRut(cuerpo + expected)}).`
          : 'Los datos ingresados no son válidos: El RUT del niño/a no es válido según el dígito verificador.';
        setStatus(prev => ({
          ...prev,
          error: msg
        }));
        return;
      }
    } else {
      if (!validateIpe(idClean)) {
        setStatus(prev => ({
          ...prev,
          error: 'Los datos ingresados no son válidos: El IPE ingresado no tiene un formato válido (debe tener entre 6 y 15 caracteres alfanuméricos).'
        }));
        return;
      }
    }

    if (!nombreClean) {
      setStatus(prev => ({ ...prev, error: 'Los datos ingresados no son válidos: Por favor ingresa el Nombre Completo del niño/a.' }));
      return;
    }

    const edadNum = parseInt(edadVal, 10);
    if (edadVal === '' || isNaN(edadNum) || edadNum < 0 || edadNum > 15) {
      setStatus(prev => ({ ...prev, error: 'Los datos ingresados no son válidos: El niño no pertenece a los rangos de edad adecuados (0 a 15 años).' }));
      return;
    }

    // Formatear estéticamente el identificador
    const formattedId = tipoIdentificacion === 'RUT' ? formatRut(idClean) : formatIpe(idClean);
    setFormData(prev => ({
      ...prev,
      identificador: formattedId
    }));

    setStep(2);
  };

  const handlePrevStep = () => {
    setStatus(prev => ({ ...prev, error: '' }));
    setStep(1);
  };

  // Callback cuando se escanea exitosamente el código QR de la cédula del adulto
  const handleQRScanSuccess = async (parsedData) => {
    setQrScannedData(parsedData);

    let nombreDetectado = parsedData.nombre || '';
    let contactoDetectado = parsedData.contacto || '';

    // 1. Si no viene en el QR, buscar en registros locales
    if (!nombreDetectado) {
      try {
        const locals = JSON.parse(localStorage.getItem('beneficiarios_locales') || '[]');
        const cleanScanned = parsedData.rawRut;
        const matchLocal = locals.find(b => {
          const bRutClean = (b.adulto_rut || b.adulto_responsable?.rut || '').replace(/[^0-9kK]/g, '');
          return bRutClean && bRutClean === cleanScanned;
        });
        if (matchLocal) {
          nombreDetectado = matchLocal.adulto_nombre || matchLocal.adulto_responsable?.nombre || '';
          contactoDetectado = matchLocal.adulto_contacto || matchLocal.adulto_responsable?.contacto || '';
        }
      } catch (err) {
        console.warn('Error al buscar adulto en registros locales:', err);
      }
    }

    // 2. Si aún no viene, consultar en Supabase
    if (!nombreDetectado) {
      try {
        const { data: adultoBD } = await supabase
          .from('adulto_responsable')
          .select('nombre, contacto')
          .eq('rut', parsedData.rut)
          .maybeSingle();

        if (adultoBD?.nombre) {
          nombreDetectado = adultoBD.nombre;
          contactoDetectado = adultoBD.contacto || '';
        }
      } catch (err) {
        // Ignorar si no está la tabla o RLS
      }
    }

    // 3. Catálogo de tutores predefinidos para pruebas/demos
    if (!nombreDetectado) {
      const mockAdults = {
        '15.678.901-2': { nombre: 'María Josefa Pérez Silva', contacto: '+56987654321' },
        '11.222.333-4': { nombre: 'Carlos Andrés Morales Soto', contacto: '+56911223344' },
        '12.333.444-5': { nombre: 'Patricia Elena Rojas Vega', contacto: '+56922334455' },
        '14.567.890-3': { nombre: 'Carolina Beatriz Silva Muñoz', contacto: '+56933445566' },
        '16.789.012-3': { nombre: 'Esteban Gonzales', contacto: '+56955667788' },
        '17.890.123-4': { nombre: 'Patricia Andrea', contacto: '+56966778899' },
        '18.901.234-5': { nombre: 'Alberto Morales', contacto: '+56977889900' }
      };
      const found = mockAdults[parsedData.rut];
      if (found) {
        nombreDetectado = found.nombre;
        contactoDetectado = found.contacto;
      }
    }

    setFormData(prev => ({
      ...prev,
      adulto_rut: parsedData.rut,
      adulto_serial: parsedData.serial || '',
      adulto_nombre: nombreDetectado || prev.adulto_nombre,
      adulto_contacto: contactoDetectado || prev.adulto_contacto,
      adulto_origen: 'QR_CARNET'
    }));
    setStatus(prev => ({ ...prev, error: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ loading: true, error: '', success: '', registeredName: '', registeredId: '', registeredTipo: tipoIdentificacion });

    const ninoId = formData.identificador.trim();
    const ninoNombre = formData.nombre.trim();
    const ninoEdad = parseInt(formData.edad, 10);
    const ninoSexo = formData.sexo;

    const adultoRut = formData.adulto_rut.trim();
    const adultoNombre = formData.adulto_nombre.trim();
    const adultoContacto = formData.adulto_contacto.trim();

    // Validar datos ingresados (RUT y edad)
    if (!adultoRut || !validateRut(adultoRut)) {
      setStatus(prev => ({
        ...prev,
        loading: false,
        error: 'Los datos ingresados no son válidos: El RUT del adulto responsable no es válido según el algoritmo del Registro Civil.'
      }));
      return;
    }

    if (tipoIdentificacion === 'RUT' && !validateRut(ninoId)) {
      setStatus(prev => ({
        ...prev,
        loading: false,
        error: 'Los datos ingresados no son válidos: El RUT del niño/a no es válido.'
      }));
      return;
    }

    if (isNaN(ninoEdad) || ninoEdad < 0 || ninoEdad > 15) {
      setStatus(prev => ({
        ...prev,
        loading: false,
        error: 'Los datos ingresados no son válidos: El niño no pertenece a los rangos de edad adecuados (0 a 15 años).'
      }));
      return;
    }

    if (!adultoNombre || !adultoContacto) {
      setStatus(prev => ({
        ...prev,
        loading: false,
        error: 'Los datos ingresados no son válidos: Por favor completa el Nombre Completo y Teléfono de Contacto del adulto responsable.'
      }));
      return;
    }

    try {
      const payload = {
        "adulto_responsable": {
          "rut": adultoRut,
          "nombre": adultoNombre,
          "contacto": adultoContacto,
          "origen_datos": formData.adulto_origen,
          "serial_cedula": formData.adulto_serial || null
        },
        "beneficiario": {
          "rut": ninoId, // En la BD se almacena en el campo de identificación
          "identificador": ninoId,
          "tipo_identificacion": tipoIdentificacion,
          "nombre": ninoNombre,
          "edad": ninoEdad,
          "sexo": ninoSexo
        }
      };

      // 1. Invocar función edge de Supabase si está disponible
      const { error } = await supabase.functions.invoke('crear-inscripcion', { body: JSON.stringify(payload) });

      if (error instanceof FunctionsHttpError) {
        const httpStatus = error.context.status;
        const body = await error.context.json().catch(() => null);

        if (httpStatus === 403 && body?.error === 'beneficiario_already_enrolled') {
          setStatus({
            loading: false,
            error: `El niño/a con ${tipoIdentificacion} ${ninoId} ya está registrado/a en la campaña de este año.`,
            success: '',
            registeredName: '',
            registeredId: '',
            registeredTipo: tipoIdentificacion
          });
          return;
        } else if (httpStatus === 403 && body?.error === 'no_active_campania') {
          setStatus({
            loading: false,
            error: `No hay campaña navideña activa en este momento para inscribir beneficiarios.`,
            success: '',
            registeredName: '',
            registeredId: '',
            registeredTipo: tipoIdentificacion
          });
          return;
        }
      }

      // 2. Guardado y sincronización en localStorage (respaldo offline resiliente)
      const currentLocals = JSON.parse(localStorage.getItem('beneficiarios_locales') || '[]');

      // Comprobar si ya existe por identificador
      const exists = currentLocals.some(b => (b.rut === ninoId || b.identificador === ninoId));
      if (exists) {
        setStatus({
          loading: false,
          error: `El niño/a con ${tipoIdentificacion} ${ninoId} ya fue inscrito con anterioridad en esta campaña.`,
          success: '',
          registeredName: '',
          registeredId: '',
          registeredTipo: tipoIdentificacion
        });
        return;
      }

      const newRecord = {
        id: Date.now(),
        rut: ninoId,
        identificador: ninoId,
        tipo_identificacion: tipoIdentificacion,
        nombre: ninoNombre,
        edad: ninoEdad,
        sexo: ninoSexo,
        adulto_rut: adultoRut,
        adulto_nombre: adultoNombre,
        adulto_contacto: adultoContacto,
        adulto_origen: formData.adulto_origen,
        adulto_serial: formData.adulto_serial,
        junta_vecinal: 'Junta Vecinal N°1 - San Joaquín Centro',
        fecha_inscripcion: new Date().toLocaleDateString('es-CL')
      };

      const updatedLocals = [newRecord, ...currentLocals];
      localStorage.setItem('beneficiarios_locales', JSON.stringify(updatedLocals));

      setStatus({
        loading: false,
        error: '',
        success: `¡${tipoIdentificacion === 'IPE' ? 'Niño/a con IPE' : 'Niño/a'} ${ninoNombre} inscrito/a exitosamente!`,
        registeredName: ninoNombre,
        registeredId: ninoId,
        registeredTipo: tipoIdentificacion
      });

    } catch (err) {
      console.error("Error al registrar:", err);
      setStatus({
        loading: false,
        error: `Error al guardar: ${err.message || 'Verifica la conexión.'}`,
        success: '',
        registeredName: '',
        registeredId: '',
        registeredTipo: tipoIdentificacion
      });
    }
  };

  return (
    <div className="card shadow-sm border-0 rounded-4 glass">
      {/* Cabecera Principal */}
      <div className="card-header bg-danger bg-gradient text-white p-3 rounded-top-4 d-flex justify-content-between align-items-center">
        <div>
          <h5 className="fw-bold mb-0 d-inline align-middle">Inscripción Oficial de Beneficiario</h5>
        </div>
        <span className="badge bg-light text-danger fw-bold">Paso {step} de 2</span>
      </div>

      <div className="card-body p-4">
        {status.success ? (
          <div className="p-4 rounded-4 bg-success bg-opacity-10 border border-success text-center">
            <div
              className="rounded-circle bg-success text-white d-inline-flex align-items-center justify-content-center mb-3"
              style={{ width: '64px', height: '64px' }}
            >
              <svg width="32" height="32" fill="currentColor" viewBox="0 0 16 16">
                <path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425z" />
              </svg>
            </div>
            <h4 className="fw-bold text-success mb-2">¡Inscripción Guardada Exitosamente!</h4>
            <p className="text-dark fs-5 mb-1">
              El beneficiario/a <strong>{status.registeredName}</strong> ha sido inscrito/a correctamente.
            </p>
            <p className="text-muted small mb-4">
              Identificación: <span className="badge bg-secondary">{status.registeredTipo}: {status.registeredId}</span> | Adulto Responsable validado.
            </p>
            <div className="d-flex flex-wrap justify-content-center gap-3">
              <button
                type="button"
                className="btn btn-success rounded-pill px-4 fw-bold shadow-sm"
                onClick={handleResetForAnother}
              >
                Inscribir Otro Niño/a
              </button>
              {onViewList && (
                <button
                  type="button"
                  className="btn btn-outline-dark rounded-pill px-4 fw-bold"
                  onClick={onViewList}
                >
                  Ver Nómina de Beneficiarios
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {status.error && (
              <div className="alert alert-danger rounded-3 p-3 mb-4">
                <strong>Atención:</strong> {status.error}
              </div>
            )}

            {/* PASO 1: DATOS DEL NIÑO / NIÑA (CON SOPORTE RUT E IPE) */}
            {step === 1 && (
              <div>
                <div className="border-start border-4 border-danger ps-3 mb-4">
                  <h5 className="fw-bold text-danger mb-0">Paso 1: Datos del Niño/a</h5>
                  <small className="text-muted">Permite ingresar RUT o IPE (Identificador Provisorio Escolar)</small>
                </div>

                {/* Selector de Tipo de Documento: RUT vs IPE */}
                <div className="p-3 bg-light rounded-4 mb-4 border">
                  <label className="form-label fw-bold small text-dark d-block mb-2">
                    Tipo de Identificación del Niño/a:
                  </label>
                  <div className="btn-group w-100" role="group">
                    <button
                      type="button"
                      className={`btn fw-bold py-2 ${tipoIdentificacion === 'RUT' ? 'btn-danger' : 'btn-outline-secondary bg-white'}`}
                      onClick={() => handleTipoIdentificacionChange('RUT')}
                    >
                      🇨🇱 RUT Nacional Chileno
                    </button>
                    <button
                      type="button"
                      className={`btn fw-bold py-2 ${tipoIdentificacion === 'IPE' ? 'btn-danger' : 'btn-outline-secondary bg-white'}`}
                      onClick={() => handleTipoIdentificacionChange('IPE')}
                    >
                      🎓 IPE (Identificador Provisorio Escolar)
                    </button>
                  </div>

                  {tipoIdentificacion === 'IPE' && (
                    <div className="mt-3 p-2 bg-white rounded-3 border border-warning small text-secondary">
                      ℹ️ <strong>¿Qué es el IPE?</strong> Es el número provisorio otorgado por el Ministerio de Educación (MINEDUC) a niños extranjeros o en trámite de regularización que aún no cuentan con RUT definitivo.
                    </div>
                  )}
                </div>

                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label fw-bold text-dark small">
                      {tipoIdentificacion === 'RUT' ? 'RUT del Niño/a *' : 'Número IPE del Niño/a *'}
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-lg bg-light"
                      name="identificador"
                      placeholder={tipoIdentificacion === 'RUT' ? 'Ej. 24.345.987-7' : 'Ej. 100.234.567-8 o IPE-987654'}
                      value={formData.identificador}
                      onChange={(e) => setFormData({ ...formData, identificador: e.target.value })}
                      onBlur={() => {
                        if (tipoIdentificacion === 'RUT' && formData.identificador.trim().length >= 7) {
                          setFormData(prev => ({ ...prev, identificador: formatRut(prev.identificador) }));
                        }
                      }}
                      required
                    />
                    <div className="form-text small text-muted">
                      {tipoIdentificacion === 'RUT' ? 'Con guión y dígito verificador.' : 'Identificador oficial otorgado por MINEDUC.'}
                    </div>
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
                      className="form-control bg-light"
                      name="edad"
                      min="0"
                      max="15"
                      placeholder="Ej. 6"
                      value={formData.edad}
                      onChange={handleChange}
                      required
                    />
                    <div className="form-text small text-muted">Beneficiarios hasta 15 años.</div>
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
                    Siguiente: Datos del Adulto Responsable &rarr;
                  </button>
                </div>
              </div>
            )}

            {/* PASO 2: DATOS DEL ADULTO RESPONSABLE (SOLO EL DEL ADULTO RESPONSABLE) */}
            {step === 2 && (
              <form onSubmit={handleSubmit}>
                <div className="border-start border-4 border-danger ps-3 mb-4 d-flex justify-content-between align-items-center">
                  <div>
                    <h5 className="fw-bold text-danger mb-0">Paso 2: Datos del Adulto Responsable</h5>
                    <small className="text-muted">
                      Ingreso de datos del tutor (opción manual principal o escaneo opcional de carnet con QR)
                    </small>
                  </div>
                  <span className="badge bg-danger">Solo Adulto</span>
                </div>

                {/* Resumen del niño/a ingresado en Paso 1 */}
                <div className="alert alert-light border rounded-3 p-3 mb-4 d-flex justify-content-between align-items-center">
                  <div>
                    <small className="text-muted text-uppercase fw-bold d-block">Resumen del Niño/a:</small>
                    <strong className="fs-6">{formData.nombre || 'Sin nombre'}</strong>{' '}
                    <span className="badge bg-secondary ms-2">{tipoIdentificacion}: {formData.identificador}</span>{' '}
                    <span className="badge bg-light text-dark border ms-1">{formData.edad || '0'} años ({formData.sexo})</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm rounded-pill fw-bold"
                    onClick={handlePrevStep}
                  >
                    Editar Niño/a
                  </button>
                </div>

                {/* Selector de Modalidad: Manual (Principal) vs Escáner QR (Opcional) */}
                <div className="card border-0 bg-light rounded-4 p-3 mb-4 shadow-sm">
                  <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-3">
                    <div>
                      <span className="fw-bold text-dark d-block">Modalidad de registro del tutor:</span>
                      <small className="text-muted">
                        {modoAdulto === 'MANUAL'
                          ? 'Ingreso manual habitual de los datos (opción principal).'
                          : 'Escaneo opcional del código QR del carnet de identidad.'}
                      </small>
                    </div>
                    <div className="btn-group rounded-pill p-1 bg-white border shadow-sm" role="group">
                      <button
                        type="button"
                        className={`btn btn-sm rounded-pill px-3 fw-bold ${modoAdulto === 'MANUAL' ? 'btn-danger text-white' : 'btn-light text-secondary'}`}
                        onClick={() => {
                          setModoAdulto('MANUAL');
                          setFormData(prev => ({ ...prev, adulto_origen: 'MANUAL' }));
                        }}
                      >
                        ✍️ Ingreso Manual (Principal)
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm rounded-pill px-3 fw-bold ${modoAdulto === 'SCANNER' ? 'btn-danger text-white' : 'btn-light text-secondary'}`}
                        onClick={() => setModoAdulto('SCANNER')}
                      >
                        📷 Escanear con QR (Opcional)
                      </button>
                    </div>
                  </div>
                </div>

                {/* OPCIÓN 1: INGRESO MANUAL DE DATOS (OPCIÓN PRINCIPAL) */}
                {modoAdulto === 'MANUAL' && (
                  <div className="p-4 bg-light rounded-4 border mb-4 shadow-sm">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <div>
                        <h6 className="fw-bold text-danger d-inline mb-0">✍️ Ingreso Manual de Datos del Tutor</h6>
                      </div>
                      <span className="badge bg-secondary">Opción Principal</span>
                    </div>

                    <div className="alert alert-light border small text-muted py-2 px-3 mb-4">
                      ℹ️ Anota los datos del adulto responsable de manera manual. Si prefieres autocompletar el RUT escaneando el carnet, puedes cambiar a la opción <strong>📷 Escanear con QR</strong> arriba.
                    </div>

                    <div className="row g-3 mb-3">
                      <div className="col-md-4">
                        <label className="form-label fw-bold text-dark small">RUT Adulto Responsable *</label>
                        <input
                          type="text"
                          className="form-control bg-white"
                          name="adulto_rut"
                          placeholder="Ej. 15.678.901-2"
                          value={formData.adulto_rut}
                          onChange={(e) => {
                            const formatted = formatRut(e.target.value);
                            setFormData(prev => ({ ...prev, adulto_rut: formatted }));
                          }}
                          required
                        />
                        <div className="form-text small">Con puntos y guión (ej: 15.678.901-2)</div>
                      </div>

                      <div className="col-md-4">
                        <label className="form-label fw-bold text-dark small">Nombre Completo Adulto *</label>
                        <input
                          type="text"
                          className="form-control bg-white"
                          name="adulto_nombre"
                          placeholder="Ej. María Josefa Pérez"
                          value={formData.adulto_nombre}
                          onChange={handleChange}
                          required
                        />
                        <div className="form-text small">Nombre y apellidos del tutor</div>
                      </div>

                      <div className="col-md-4">
                        <label className="form-label fw-bold text-dark small">Teléfono de Contacto *</label>
                        <input
                          type="text"
                          className="form-control bg-white"
                          name="adulto_contacto"
                          placeholder="Ej. +56912345678"
                          value={formData.adulto_contacto}
                          onChange={handleChange}
                          required
                        />
                        <div className="form-text small">Para notificaciones de entrega</div>
                      </div>
                    </div>

                    {/* Acceso rápido para cambiar a QR si lo desea */}
                    <div className="pt-2 text-end">
                      <button
                        type="button"
                        className="btn btn-link btn-sm text-decoration-none text-muted"
                        onClick={() => setModoAdulto('SCANNER')}
                      >
                        📷 ¿Prefieres escanear el carnet de identidad con la cámara? Pulsa aquí
                      </button>
                    </div>
                  </div>
                )}

                {/* OPCIÓN 2: ESCANEO DE CÓDIGO QR (OPCIONAL) */}
                {modoAdulto === 'SCANNER' && (
                  <div className="mb-4">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <div>
                        <h6 className="fw-bold text-danger d-inline mb-0">📷 Escaneo de Carnet de Identidad</h6>
                        <small className="text-muted ms-2">(Opción Alternativa Opcional)</small>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm rounded-pill fw-bold"
                        onClick={() => {
                          setModoAdulto('MANUAL');
                          setFormData(prev => ({ ...prev, adulto_origen: 'MANUAL' }));
                        }}
                      >
                        ✍️ Volver al Ingreso Manual
                      </button>
                    </div>

                    <QRScannerAdulto
                      onScanSuccess={handleQRScanSuccess}
                      onSwitchToManual={() => {
                        setModoAdulto('MANUAL');
                        setFormData(prev => ({ ...prev, adulto_origen: 'MANUAL' }));
                      }}
                    />

                    {/* Si ya fue escaneado, solicitar o confirmar nombre y teléfono del adulto */}
                    {formData.adulto_rut && (
                      <div className="mt-4 p-3 bg-light rounded-4 border border-success">
                        <div className="d-flex align-items-center mb-3 text-success">
                          <span className="fs-4 me-2">✓</span>
                          <strong>Cédula escaneada: RUT {formData.adulto_rut}</strong>
                          {formData.adulto_nombre && (
                            <span className="badge bg-success ms-2">Nombre autocompletado</span>
                          )}
                        </div>

                        <div className="row g-3">
                          <div className="col-md-6">
                            <label className="form-label fw-bold text-dark small">Nombre Completo Adulto *</label>
                            <input
                              type="text"
                              className="form-control bg-white"
                              name="adulto_nombre"
                              placeholder="Ej. María Josefa Pérez"
                              value={formData.adulto_nombre}
                              onChange={handleChange}
                              required
                            />
                            <div className="form-text small text-muted">
                              Rellenado automáticamente desde el carnet / registro. Puedes editarlo si lo deseas.
                            </div>
                          </div>
                          <div className="col-md-6">
                            <label className="form-label fw-bold text-dark small">Teléfono de Contacto *</label>
                            <input
                              type="text"
                              className="form-control bg-white"
                              name="adulto_contacto"
                              placeholder="Ej. +56912345678"
                              value={formData.adulto_contacto}
                              onChange={handleChange}
                              required
                            />
                            <div className="form-text small text-muted">
                              Para avisos y citaciones de entrega de juguetes.
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="d-flex justify-content-between align-items-center border-top pt-3">
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill px-4 fw-bold"
                    onClick={handlePrevStep}
                  >
                    &larr; Volver a Datos del Niño/a
                  </button>

                  <button
                    type="submit"
                    className="btn btn-danger rounded-pill px-5 fw-bold shadow-sm"
                    disabled={status.loading || (modoAdulto === 'SCANNER' && !formData.adulto_rut)}
                  >
                    {status.loading ? (
                      <><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Guardando...</>
                    ) : (
                      'Completar Inscripción'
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
