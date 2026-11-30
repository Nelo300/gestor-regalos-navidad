import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

export default function GestionEncargados() {
  const [encargados, setEncargados] = useState([]);
  const [juntas, setJuntas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    telefono: '',
    rut: '',
    passwordProvisoria: 'Temporal2026!',
    junta_vecinal_id: ''
  });
  const [status, setStatus] = useState({ type: '', text: '' });
  const [filterJunta, setFilterJunta] = useState('ALL');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Cargar Lugares de Inscripción / Juntas Vecinales desde Supabase
      const { data: dataJuntas, error: errJuntas } = await supabase
        .from('lugar_inscripcion')
        .select('*')
        .order('id', { ascending: true });

      const loadedJuntas = !errJuntas && dataJuntas ? dataJuntas : [];
      setJuntas(loadedJuntas);
      if (loadedJuntas.length > 0) {
        setFormData(prev => ({ ...prev, junta_vecinal_id: String(loadedJuntas[0].id) }));
      }

      // 2. Cargar Encargados desde perfil_usuario en Supabase
      const { data: dataEncargados, error: errEnc } = await supabase
        .from('perfil_usuario')
        .select('*, persona(*), lugar_inscripcion(*)')
        .in('rol', ['encargado', 'jjvv'])
        .order('id', { ascending: false });

      if (!errEnc && dataEncargados) {
        const mapped = dataEncargados.map(u => ({
          id: u.id,
          user_id: u.user_id,
          nombre: u.persona?.nombre || 'Sin Nombre',
          rut: u.persona?.identificacion || 'Sin RUT',
          email: u.email || '',
          rol: 'jjvv',
          junta_vecinal_id: String(u.lugar_inscripcion?.id || u.lugar_inscripcion || ''),
          junta_vecinal: u.lugar_inscripcion?.nombre || 'Sin Sector',
          primer_ingreso: false,
          debe_cambiar_password: false,
          estado: 'Activo'
        }));
        setEncargados(mapped);
      } else {
        setEncargados([]);
      }

    } catch (err) {
      console.error("Error al cargar datos de encargados desde Supabase:", err);
      setEncargados([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCrearEncargado = async (e) => {
    e.preventDefault();
    setStatus({ type: '', text: '' });

    const nombreTrim = formData.nombre.trim();
    const emailTrim = formData.email.trim();
    const passwordTrim = formData.passwordProvisoria.trim();
    const rutTrim = formData.rut.trim();

    if (!nombreTrim || !emailTrim || !passwordTrim || !rutTrim) {
      setStatus({ type: 'danger', text: 'Nombre, RUT, Email y Contraseña Provisoria son obligatorios.' });
      return;
    }

    if (passwordTrim.length < 8) {
      setStatus({ type: 'danger', text: 'La contraseña provisoria debe tener al menos 8 caracteres.' });
      return;
    }

    const selectedJunta = juntas.find(j => String(j.id) === String(formData.junta_vecinal_id));
    const juntaNombre = selectedJunta ? selectedJunta.nombre : 'Junta Vecinal';

    try {
      const { data: fnData, error: fnError } = await supabase.functions.invoke('gestionar-usuarios', {
        body: {
          action: 'crear_usuario',
          rut: rutTrim,
          email: emailTrim,
          clave: passwordTrim,
          nombre: nombreTrim,
          rol: 'encargado',
          lugar_inscripcion_id: Number(formData.junta_vecinal_id)
        }
      });

      if (fnError) {
        let errorMsg = fnError.message || 'No se pudo registrar el encargado.';
        if (fnError.context && typeof fnError.context.json === 'function') {
          const errBody = await fnError.context.json().catch(() => null);
          if (errBody?.mensaje) errorMsg = errBody.mensaje;
        }
        setStatus({ type: 'danger', text: errorMsg });
        return;
      }

      if (fnData && fnData.ok === false) {
        setStatus({ type: 'danger', text: fnData.mensaje || 'No se pudo crear el encargado.' });
        return;
      }

      await fetchData();

      setStatus({
        type: 'success',
        text: fnData?.mensaje || `¡Encargado/a registrado exitosamente! Se le asignó a "${juntaNombre}".`
      });

      setFormData({
        nombre: '',
        email: '',
        telefono: '',
        rut: '',
        passwordProvisoria: 'Temporal2026!',
        junta_vecinal_id: juntas.length > 0 ? String(juntas[0].id) : ''
      });

    } catch (err) {
      console.error("Error al registrar encargado:", err);
      setStatus({ type: 'danger', text: 'Error al registrar: ' + (err.message || 'Verifica la conexión.') });
    }
  };

  const handleChangeLugarEncargado = async (perfilId, nuevoLugarId) => {
    setStatus({ type: '', text: '' });
    try {
      const { error } = await supabase
        .from('perfil_usuario')
        .update({ lugar_inscripcion: Number(nuevoLugarId) })
        .eq('id', Number(perfilId));

      if (error) {
        setStatus({ type: 'danger', text: error.code === '42501' ? 'No tienes permisos.' : error.message });
        return;
      }

      await fetchData();
      setStatus({ type: 'success', text: 'Lugar asignado al encargado actualizado correctamente.' });
    } catch (err) {
      setStatus({ type: 'danger', text: 'No se pudo actualizar el lugar del encargado.' });
    }
  };

  const handleTogglePrimerIngreso = (id) => {
    setEncargados(prev => prev.map(enc => {
      if (enc.id === id) {
        const nextState = !enc.primer_ingreso;
        return {
          ...enc,
          primer_ingreso: nextState,
          debe_cambiar_password: nextState
        };
      }
      return enc;
    }));
  };

  const filteredEncargados = filterJunta === 'ALL'
    ? encargados
    : encargados.filter(e => String(e.junta_vecinal_id) === String(filterJunta));

  // Contar encargados por Junta Vecinal para visibilidad
  const encargadosPorJunta = juntas.map(j => {
    const count = encargados.filter(e => String(e.junta_vecinal_id) === String(j.id)).length;
    return { ...j, count };
  });

  return (
    <div className="card shadow-sm border-0 rounded-4 glass">
      {/* Cabecera */}
      <div className="card-header bg-dark text-white p-3 rounded-top-4 d-flex justify-content-between align-items-center">
        <h5 className="fw-bold mb-0">Registro y Gestión de Encargados de Juntas Vecinales</h5>
        <span className="badge bg-danger fw-bold">Gestión de Personal</span>
      </div>

      <div className="card-body p-4">
        {/* Banner informativo para el usuario */}
        <div className="alert alert-light border rounded-3 p-3 mb-4 d-flex align-items-center">
          <div className="small text-secondary">
            Los encargados registrados recibirán una clave provisoria asignada. Al iniciar sesión por primera vez, el sistema les solicitará de manera obligatoria establecer su contraseña definitiva personal.
          </div>
        </div>

        {status.text && (
          <div className={`alert alert-${status.type} rounded-3 p-3 mb-4`}>
            {status.text}
          </div>
        )}

        {/* Resumen de encargados por junta vecinal */}
        <div className="mb-4">
          <small className="fw-bold text-uppercase text-muted d-block mb-2">Encargados por Junta Vecinal:</small>
          <div className="d-flex flex-wrap gap-2">
            {encargadosPorJunta.map(j => (
              <span
                key={j.id}
                className="badge bg-light text-dark border p-2 rounded-pill d-flex align-items-center"
              >
                <span className="fw-semibold me-2">{j.nombre}</span>
                <span className={`badge ${j.count > 1 ? 'bg-primary' : (j.count === 1 ? 'bg-success' : 'bg-secondary')} rounded-pill`}>
                  {j.count} {j.count === 1 ? 'encargado' : 'encargados'}
                </span>
              </span>
            ))}
          </div>
        </div>

        <div className="row g-4">
          {/* Formulario Registrar Nuevo Encargado */}
          <div className="col-lg-5 border-end pe-lg-4">
            <div className="p-3 bg-light rounded-4 border">
              <h6 className="fw-bold text-danger mb-3">Registrar Nuevo Encargado JJVV</h6>
              <form onSubmit={handleCrearEncargado}>
                <div className="mb-3">
                  <label className="form-label fw-bold small text-secondary">Nombre Completo *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ej. Francisca Andrea Torres"
                    value={formData.nombre}
                    onChange={e => setFormData({ ...formData, nombre: e.target.value })}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-bold small text-secondary">Correo Electrónico *</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="encargado@sanjoaquin.cl"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>

                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label className="form-label fw-bold small text-secondary">RUT Encargado</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="15.123.456-7"
                      value={formData.rut}
                      onChange={e => setFormData({ ...formData, rut: e.target.value })}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-bold small text-secondary">Teléfono</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="+56912345678"
                      value={formData.telefono}
                      onChange={e => setFormData({ ...formData, telefono: e.target.value })}
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-bold small text-secondary">Asignar a Junta Vecinal *</label>
                  <select
                    className="form-select fw-semibold"
                    value={formData.junta_vecinal_id}
                    onChange={e => setFormData({ ...formData, junta_vecinal_id: e.target.value })}
                    required
                  >
                    {juntas.map(j => (
                      <option key={j.id} value={j.id}>
                        {j.nombre} ({encargados.filter(e => String(e.junta_vecinal_id) === String(j.id)).length} actualmente)
                      </option>
                    ))}
                  </select>
                  <div className="form-text small text-muted">
                    Puedes asignar tantos encargados a una misma JJVV como sea necesario.
                  </div>
                </div>

                <div className="mb-4">
                  <label className="form-label fw-bold small text-secondary">Contraseña Provisoria Inicial *</label>
                  <input
                    type="text"
                    className="form-control bg-white font-monospace"
                    value={formData.passwordProvisoria}
                    onChange={e => setFormData({ ...formData, passwordProvisoria: e.target.value })}
                    required
                  />
                  <div className="form-text small text-danger fw-semibold">
                    * El encargado deberá actualizar su contraseña personal en su primer inicio de sesión.
                  </div>
                </div>

                <button type="submit" className="btn btn-danger-custom w-100 fw-bold py-2 shadow-sm">
                  Registrar Encargado JJVV
                </button>
              </form>
            </div>
          </div>

          {/* Tabla de Encargados Registrados */}
          <div className="col-lg-7 ps-lg-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold text-dark mb-0">Nómina de Encargados de JJVV</h6>
              <div className="d-flex align-items-center gap-2">
                <small className="text-muted fw-bold">Filtrar:</small>
                <select
                  className="form-select form-select-sm"
                  style={{ width: 'auto' }}
                  value={filterJunta}
                  onChange={e => setFilterJunta(e.target.value)}
                >
                  <option value="ALL">Todas las Juntas</option>
                  {juntas.map(j => (
                    <option key={j.id} value={j.id}>{j.nombre}</option>
                  ))}
                </select>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-5"><div className="spinner-border text-danger"></div></div>
            ) : filteredEncargados.length === 0 ? (
              <div className="alert alert-light text-center py-4 border rounded-3">
                No hay encargados registrados para este filtro.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead className="table-dark">
                    <tr>
                      <th>Encargado</th>
                      <th>Junta Vecinal</th>
                      <th>Estado de Cuenta</th>
                      <th className="text-end">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEncargados.map(enc => (
                      <tr key={enc.id}>
                        <td>
                          <div className="fw-bold text-dark">{enc.nombre}</div>
                          <div className="small text-muted">{enc.email}</div>
                          {enc.telefono && <small className="text-secondary">{enc.telefono}</small>}
                        </td>
                        <td>
                          <select
                            className="form-select form-select-sm fw-semibold"
                            value={enc.junta_vecinal_id}
                            onChange={e => handleChangeLugarEncargado(enc.id, e.target.value)}
                          >
                            {juntas.map(j => (
                              <option key={j.id} value={j.id}>
                                {j.nombre}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          {enc.primer_ingreso ? (
                            <span
                              className="badge bg-warning text-dark py-1 px-2"
                              title="El usuario aún no define su clave personal definitiva"
                            >
                              Clave Provisoria Pendiente
                            </span>
                          ) : (
                            <span className="badge bg-success py-1 px-2">
                              Cuenta Activa
                            </span>
                          )}
                        </td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary rounded-pill"
                            title="Alternar estado de primer acceso"
                            onClick={() => handleTogglePrimerIngreso(enc.id)}
                          >
                            {enc.primer_ingreso ? 'Marcar Activo' : 'Restablecer Acceso'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
