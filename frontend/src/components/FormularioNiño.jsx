import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';
import QRScannerAdulto from './QRScannerAdulto';
import { validateRut, formatRut, validateIpe, formatIpe, getExpectedDv } from '../utils/rutIpeUtils';

export default function FormularioNiño({ onViewList }) {
  const { profile } = useAuth();
  const isAdminOrSuperAdmin = profile?.rol === 'admin' || profile?.rol === 'superadmin';

  const [step, setStep] = useState(1);
  const [tipoIdentificacion, setTipoIdentificacion] = useState('RUT'); // 'RUT' | 'IPE'
  const [qrScannedData, setQrScannedData] = useState(null);
  const [lugaresList, setLugaresList] = useState([]);

  const [formData, setFormData] = useState({
    // Datos Niño/a
    tipo_identificacion: 'RUT',
    identificador: '',
    nombre: '',
    edad: '',
    sexo: 'M',
    lugar_inscripcion_id: '',
    // Datos Adulto Responsable (SOLO VÍA QR OBLIGATORIO)
    adulto_rut: '',
    adulto_nombre: '',
    adulto_contacto: '',
    adulto_origen: '', // Solo se establece en 'QR_CARNET' tras escanear el carnet
    adulto_serial: '',
    justificacion: ''
  });
  const [requiresJustification, setRequiresJustification] = useState(false);

  useEffect(() => {
    if (isAdminOrSuperAdmin) {
      supabase
        .from('lugar_inscripcion')
        .select('*')
        .order('id', { ascending: true })
        .then(({ data, error }) => {
          if (!error && data && data.length > 0) {
            setLugaresList(data);
            setFormData(prev => ({
              ...prev,
              lugar_inscripcion_id: prev.lugar_inscripcion_id || String(profile?.lugar_inscripcion_id || data[0].id)
            }));
          }
        });
    }
  }, [isAdminOrSuperAdmin, profile?.lugar_inscripcion_id]);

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
      lugar_inscripcion_id: lugaresList.length > 0 ? String(profile?.lugar_inscripcion_id || lugaresList[0].id) : '',
      adulto_rut: '',
      adulto_nombre: '',
      adulto_contacto: '',
      adulto_origen: '',
      adulto_serial: '',
      justificacion: ''
    });
    setRequiresJustification(false);
    setTipoIdentificacion('RUT');
    setQrScannedData(null);
    setStatus({ loading: false, error: '', success: '', registeredName: '', registeredId: '', registeredTipo: 'RUT' });
    setStep(1);
  };

  const handleResetAdultoScan = () => {
    setQrScannedData(null);
    setFormData(prev => ({
      ...prev,
      adulto_rut: '',
      adulto_serial: '',
      adulto_nombre: '',
      adulto_contacto: '',
      adulto_origen: ''
    }));
    setStatus(prev => ({ ...prev, error: '' }));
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
    if (edadVal === '' || isNaN(edadNum) || edadNum < 0 || edadNum > 10) {
      setStatus(prev => ({ ...prev, error: 'Los datos ingresados no son válidos: Solo se permiten beneficiarios de 0 a 10 años.' }));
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

    // Consultar en Supabase si la persona / adulto responsable ya está registrado
    if (!nombreDetectado || !contactoDetectado) {
      try {
        const { data: personaBD } = await supabase
          .from('persona')
          .select('id, nombre, adulto_responsable(contacto)')
          .eq('identificacion', parsedData.rut)
          .maybeSingle();

        if (personaBD) {
          if (!nombreDetectado && personaBD.nombre) {
            nombreDetectado = personaBD.nombre;
          }
          const adultoRel = Array.isArray(personaBD.adulto_responsable)
            ? personaBD.adulto_responsable[0]
            : personaBD.adulto_responsable;
          if (!contactoDetectado && adultoRel?.contacto) {
            contactoDetectado = adultoRel.contacto;
          }
        }
      } catch (err) {
        console.warn('Error al consultar adulto en Supabase:', err);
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

    // Validar escaneo obligatorio de QR del adulto responsable
    if (!adultoRut || formData.adulto_origen !== 'QR_CARNET') {
      setStatus(prev => ({
        ...prev,
        loading: false,
        error: 'Los datos ingresados no son válidos: La inscripción del adulto responsable requiere obligatoriamente escanear el código QR de su cédula de identidad.'
      }));
      return;
    }

    // Validar datos ingresados (RUT y edad)
    if (!validateRut(adultoRut)) {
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

    if (isNaN(ninoEdad) || ninoEdad < 0 || ninoEdad > 10) {
      setStatus(prev => ({
        ...prev,
        loading: false,
        error: 'Los datos ingresados no son válidos: Solo se permiten beneficiarios de 0 a 10 años.'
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
        beneficiario: {
          identificacion: ninoId,
          nombre: ninoNombre,
          edad: String(ninoEdad),
          sexo: ninoSexo
        },
        adulto_responsable: {
          identificacion: adultoRut,
          nombre: adultoNombre,
          contacto: adultoContacto
        },
        ...(isAdminOrSuperAdmin && formData.lugar_inscripcion_id
          ? { lugar_inscripcion_id: String(formData.lugar_inscripcion_id) }
          : {}),
        ...(formData.justificacion?.trim() ? { justificacion: formData.justificacion.trim() } : {})
      };

      const { data: rpcResult, error: rpcError } = await supabase.rpc('registrar_inscripcion', {
        p_payload: payload
      });

      if (rpcError) {
        if (rpcError.message?.toLowerCase().includes('duplicada')) {
          setRequiresJustification(true);
        }
        setStatus({
          loading: false,
          error: rpcError.message || 'No se pudo registrar la inscripción.',
          success: '',
          registeredName: '',
          registeredId: '',
          registeredTipo: tipoIdentificacion
        });
        return;
      }

      if (rpcResult && rpcResult.ok === false) {
        if (rpcResult.mensaje?.toLowerCase().includes('duplicada')) {
          setRequiresJustification(true);
        }
        setStatus({
          loading: false,
          error: rpcResult.mensaje || 'No se pudo registrar la inscripción.',
          success: '',
          registeredName: '',
          registeredId: '',
          registeredTipo: tipoIdentificacion
        });
        return;
      }

      setStatus({
        loading: false,
        error: '',
        success: rpcResult?.mensaje || `¡${tipoIdentificacion === 'IPE' ? 'Niño/a con IPE' : 'Niño/a'} ${ninoNombre} inscrito/a exitosamente!`,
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
      <div className="card-header bg-dark text-white p-3 rounded-top-4 d-flex justify-content-between align-items-center">
        <div>
          <h5 className="fw-bold mb-0 d-inline align-middle">Inscripción Oficial de Beneficiario</h5>
        </div>
        <span className="badge bg-danger fw-bold">Paso {step} de 2</span>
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
                      RUT Nacional Chileno
                    </button>
                    <button
                      type="button"
                      className={`btn fw-bold py-2 ${tipoIdentificacion === 'IPE' ? 'btn-danger' : 'btn-outline-secondary bg-white'}`}
                      onClick={() => handleTipoIdentificacionChange('IPE')}
                    >
                      IPE (Identificador Provisorio Escolar)
                    </button>
                  </div>

                  {tipoIdentificacion === 'IPE' && (
                    <div className="mt-3 p-2 bg-white rounded-3 border border-warning small text-secondary">
                      <strong>¿Qué es el IPE?</strong> Es el número provisorio otorgado por el Ministerio de Educación (MINEDUC) a niños extranjeros o en trámite de regularización que aún no cuentan con RUT definitivo.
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
                      max="10"
                      placeholder="Ej. 6"
                      value={formData.edad}
                      onChange={handleChange}
                      required
                    />
                    <div className="form-text small text-muted">Beneficiarios de 0 a 10 años.</div>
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

                  {isAdminOrSuperAdmin && (
                    <div className="col-12 mt-3">
                      <label className="form-label fw-bold text-dark small">
                        Municipalidad / Junta Vecinal del Beneficiario *
                      </label>
                      <select
                        className="form-select bg-light fw-semibold"
                        name="lugar_inscripcion_id"
                        value={formData.lugar_inscripcion_id}
                        onChange={handleChange}
                        required
                      >
                        {lugaresList.map(lugar => (
                          <option key={lugar.id} value={lugar.id}>
                            {lugar.nombre} {lugar.territorio ? `(${lugar.territorio})` : ''}
                          </option>
                        ))}
                      </select>
                      <div className="form-text small text-muted">
                        Selecciona la Municipalidad o Junta Vecinal a la que quedará asociado el beneficiario.
                      </div>
                    </div>
                  )}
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

            {/* PASO 2: DATOS DEL ADULTO RESPONSABLE (OBLIGATORIO MEDIANTE QR) */}
            {step === 2 && (
              <form onSubmit={handleSubmit}>
                <div className="border-start border-4 border-danger ps-3 mb-4 d-flex justify-content-between align-items-center">
                  <div>
                    <h5 className="fw-bold text-danger mb-0">Paso 2: Datos del Adulto Responsable (Obligatorio con QR)</h5>
                    <small className="text-muted">
                      Escaneo obligatorio del código QR al reverso de la cédula de identidad del adulto tutor
                    </small>
                  </div>
                  <span className="badge bg-danger">QR Obligatorio</span>
                </div>

                {/* Resumen del niño/a ingresado en Paso 1 */}
                <div className="alert alert-light border rounded-3 p-3 mb-4 d-flex justify-content-between align-items-center">
                  <div>
                    <small className="text-muted text-uppercase fw-bold d-block">Resumen del Niño/a:</small>
                    <strong className="fs-6">{formData.nombre || 'Sin nombre'}</strong>{' '}
                    <span className="badge bg-secondary ms-2">{tipoIdentificacion}: {formData.identificador}</span>{' '}
                    <span className="badge bg-light text-dark border ms-1">{formData.edad || '0'} años ({formData.sexo})</span>
                    {isAdminOrSuperAdmin && formData.lugar_inscripcion_id && (
                      <span className="badge bg-dark ms-1">
                        {lugaresList.find(l => String(l.id) === String(formData.lugar_inscripcion_id))?.nombre || 'Lugar asignado'}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm rounded-pill fw-bold"
                    onClick={handlePrevStep}
                  >
                    Editar Niño/a
                  </button>
                </div>

                {/* Banner de requisito de QR */}
                <div className="alert alert-danger bg-danger bg-opacity-10 border-danger border-opacity-25 rounded-4 p-3 mb-4 d-flex align-items-center">
                  <div className="small">
                    <strong className="text-danger d-block">Escaneo QR Requerido para el Adulto Responsable</strong>
                    Para validar fehacientemente la identidad del tutor y evitar duplicidades o inscripciones no autorizadas, la inscripción del adulto responsable debe realizarse <strong>exclusivamente escaneando el código QR</strong> de su cédula de identidad.
                  </div>
                </div>

                {/* Componente de Escáner QR */}
                <div className="mb-4">
                  <QRScannerAdulto
                    onScanSuccess={handleQRScanSuccess}
                  />

                  {/* Si ya fue escaneado, mostrar confirmación y campos de contacto */}
                  {formData.adulto_rut && (
                    <div className="mt-4 p-4 bg-light rounded-4 border border-success shadow-sm">
                      <div className="d-flex align-items-center justify-content-between mb-3 text-success">
                        <div className="d-flex align-items-center">
                          <div>
                            <strong className="fs-6 d-block">Cédula del Adulto Verificada vía QR</strong>
                            <span className="badge bg-success">RUT: {formData.adulto_rut}</span>
                            {formData.adulto_serial && (
                              <span className="badge bg-secondary ms-2">Serie: {formData.adulto_serial}</span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm rounded-pill"
                          onClick={handleResetAdultoScan}
                          title="Escanear otra cédula de identidad"
                        >
                          Escanear otro carnet
                        </button>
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
                            {formData.adulto_nombre ? 'Autocompletado desde los registros oficiales. Puedes ajustar si es necesario.' : 'Ingresa el nombre y apellidos del adulto tutor.'}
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

                        {requiresJustification && (
                          <div className="col-12 mt-3">
                            <div className="p-3 bg-warning bg-opacity-10 border border-warning rounded-3">
                              <label className="form-label fw-bold text-dark small mb-1">
                                Justificación por Inscripción Duplicada (Obligatorio) *
                              </label>
                              <textarea
                                className="form-control bg-white"
                                name="justificacion"
                                rows="2"
                                placeholder="Explica el motivo por el cual se solicita inscribir nuevamente a este niño/a (quedará en estado POR_CONFIRMAR para revisión de Administración)..."
                                value={formData.justificacion}
                                onChange={handleChange}
                                required
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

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
                    disabled={status.loading || !formData.adulto_rut}
                  >
                    {status.loading ? (
                      <><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Guardando...</>
                    ) : (
                      'Completar Inscripción'
                    )}
                  </button>
                </div>
                {!formData.adulto_rut && (
                  <div className="text-end mt-2">
                    <small className="text-danger fw-semibold">
                      * Debes escanear el código QR del carnet del adulto responsable para habilitar la inscripción.
                    </small>
                  </div>
                )}
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
