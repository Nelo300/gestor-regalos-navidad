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
      // 1. Cargar Juntas Vecinales
      const { data: dataJuntas } = await supabase.from('junta_vecinal').select('*');
      let loadedJuntas = [];
      if (dataJuntas && dataJuntas.length > 0) {
        loadedJuntas = dataJuntas;
      } else {
        const localJJVV = JSON.parse(localStorage.getItem('jjvv_locales') || '[]');
        if (localJJVV.length > 0) {
          loadedJuntas = localJJVV;
        } else {
          loadedJuntas = [
            { id: 1, nombre: 'Junta Vecinal N°1 - San Joaquín Centro', territorio: 'Unidad Vecinal 1' },
            { id: 2, nombre: 'Junta Vecinal N°5 - La Legua', territorio: 'Unidad Vecinal 5' },
            { id: 3, nombre: 'Junta Vecinal N°12 - Germán Riesco', territorio: 'Unidad Vecinal 12' },
            { id: 4, nombre: 'Junta Vecinal N°18 - La Castrina', territorio: 'Unidad Vecinal 18' }
          ];
        }
      }
      setJuntas(loadedJuntas);
      if (loadedJuntas.length > 0) {
        setFormData(prev => ({ ...prev, junta_vecinal_id: String(loadedJuntas[0].id) }));
      }

      // 2. Cargar Encargados (usuarios con rol 'jjvv')
      const localUsers = JSON.parse(localStorage.getItem('usuarios_locales') || '[]');
      let encargadosList = localUsers.filter(u => u.rol === 'jjvv');

      if (encargadosList.length === 0) {
        // Encargados de prueba por defecto (mostrando varios por junta vecinal)
        const initialEncargados = [
          {
            id: 101,
            nombre: 'Carlos Silva Valenzuela',
            email: 'carlos.silva@sanjoaquin.cl',
            rut: '12.345.678-9',
            telefono: '+56987654321',
            rol: 'jjvv',
            junta_vecinal_id: '1',
            junta_vecinal: 'Junta Vecinal N°1 - San Joaquín Centro',
            primer_ingreso: false,
            debe_cambiar_password: false,
            estado: 'Activo'
          },
          {
            id: 102,
            nombre: 'Marta Rojas González',
            email: 'marta.rojas@sanjoaquin.cl',
            rut: '14.890.123-4',
            telefono: '+56912348765',
            rol: 'jjvv',
            junta_vecinal_id: '1',
            junta_vecinal: 'Junta Vecinal N°1 - San Joaquín Centro',
            primer_ingreso: true,
            debe_cambiar_password: true,
            estado: 'Pendiente Primer Ingreso'
          },
          {
            id: 103,
            nombre: 'Ana Morales Henríquez',
            email: 'ana.morales@sanjoaquin.cl',
            rut: '16.789.012-4',
            telefono: '+56999887766',
            rol: 'jjvv',
            junta_vecinal_id: '2',
            junta_vecinal: 'Junta Vecinal N°5 - La Legua',
            primer_ingreso: false,
            debe_cambiar_password: false,
            estado: 'Activo'
          },
          {
            id: 104,
            nombre: 'Juan Pablo Méndez',
            email: 'juan.mendez@sanjoaquin.cl',
            rut: '15.432.198-7',
            telefono: '+56944556677',
            rol: 'jjvv',
            junta_vecinal_id: '2',
            junta_vecinal: 'Junta Vecinal N°5 - La Legua',
            primer_ingreso: true,
            debe_cambiar_password: true,
            estado: 'Pendiente Primer Ingreso'
          }
        ];
        encargadosList = initialEncargados;

        // Sincronizar en local
        const merged = [...localUsers.filter(u => u.rol !== 'jjvv'), ...initialEncargados];
        localStorage.setItem('usuarios_locales', JSON.stringify(merged));
      }

      setEncargados(encargadosList);

    } catch (err) {
      console.error("Error al cargar datos de encargados:", err);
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
    const telefonoTrim = formData.telefono.trim();

    if (!nombreTrim || !emailTrim || !passwordTrim) {
      setStatus({ type: 'danger', text: 'Nombre, Email y Contraseña Provisoria son obligatorios.' });
      return;
    }

    const selectedJunta = juntas.find(j => String(j.id) === String(formData.junta_vecinal_id));
    const juntaNombre = selectedJunta ? selectedJunta.nombre : 'Junta Vecinal';

    try {
      // 1. Intentar registrar en Supabase Auth
      let authUserId = null;
      try {
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: emailTrim,
          password: passwordTrim,
          options: {
            data: {
              nombre: nombreTrim,
              rol: 'jjvv',
              junta_vecinal: juntaNombre,
              primer_ingreso: true
            }
          }
        });
        if (!authError && authData?.user) {
          authUserId = authData.user.id;
          // Guardar perfil en tabla perfil_usuario
          await supabase.from('perfil_usuario').insert([{
            user_id: authUserId,
            nombre: nombreTrim,
            rol: 'jjvv',
            primer_ingreso: true,
            debe_cambiar_password: true
          }]);
        }
      } catch (authErr) {
        console.warn("Supabase Auth no disponible o simulado local:", authErr);
      }

      // 2. Crear objeto del nuevo encargado con estado de primer ingreso pendiente
      const nuevoEncargado = {
        id: authUserId || Date.now(),
        user_id: authUserId || `local-${Date.now()}`,
        nombre: nombreTrim,
        email: emailTrim,
        rut: rutTrim || 'Sin RUT',
        telefono: telefonoTrim || 'Sin Teléfono',
        rol: 'jjvv',
        junta_vecinal_id: String(formData.junta_vecinal_id),
        junta_vecinal: juntaNombre,
        primer_ingreso: true,
        debe_cambiar_password: true,
        passwordProvisoria: passwordTrim,
        fecha_creacion: new Date().toLocaleDateString('es-CL')
      };

      // 3. Sincronizar en localStorage
      const allLocalUsers = JSON.parse(localStorage.getItem('usuarios_locales') || '[]');
      const updatedAll = [nuevoEncargado, ...allLocalUsers.filter(u => u.email !== emailTrim)];
      localStorage.setItem('usuarios_locales', JSON.stringify(updatedAll));

      // 4. Actualizar estado local
      const updatedEncargados = [nuevoEncargado, ...encargados.filter(u => u.email !== emailTrim)];
      setEncargados(updatedEncargados);

      // Sincronizar lista de encargados en jjvv_locales
      const currentJJVV = JSON.parse(localStorage.getItem('jjvv_locales') || '[]');
      const updatedJJVV = currentJJVV.map(j => {
        if (String(j.id) === String(formData.junta_vecinal_id)) {
          const prevEnc = Array.isArray(j.encargados) ? j.encargados : (j.encargado ? [j.encargado] : []);
          return {
            ...j,
            encargados: Array.from(new Set([...prevEnc, nombreTrim]))
          };
        }
        return j;
      });
      localStorage.setItem('jjvv_locales', JSON.stringify(updatedJJVV));

      setStatus({
        type: 'success',
        text: `¡Encargado/a registrado exitosamente! Se le asignó a "${juntaNombre}". Al acceder por primera vez se le solicitará definir su contraseña personal.`
      });

      // Resetear campos formulario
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
      setStatus({ type: 'danger', text: 'Error al registrar: ' + err.message });
    }
  };

  const handleTogglePrimerIngreso = (id) => {
    const updated = encargados.map(enc => {
      if (enc.id === id) {
        const nextState = !enc.primer_ingreso;
        return {
          ...enc,
          primer_ingreso: nextState,
          debe_cambiar_password: nextState
        };
      }
      return enc;
    });
    setEncargados(updated);

    const allLocalUsers = JSON.parse(localStorage.getItem('usuarios_locales') || '[]');
    const updatedAll = allLocalUsers.map(u => {
      if (u.id === id) {
        return {
          ...u,
          primer_ingreso: !u.primer_ingreso,
          debe_cambiar_password: !u.debe_cambiar_password
        };
      }
      return u;
    });
    localStorage.setItem('usuarios_locales', JSON.stringify(updatedAll));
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
      <div className="card-header bg-danger bg-gradient text-white p-3 rounded-top-4 d-flex justify-content-between align-items-center">
        <h5 className="fw-bold mb-0">Registro y Gestión de Encargados de Juntas Vecinales</h5>
        <span className="badge bg-light text-danger fw-bold">Gestión de Personal</span>
      </div>

      <div className="card-body p-4">
        {/* Banner informativo para el usuario */}
        <div className="alert alert-light border rounded-3 p-3 mb-4 d-flex align-items-center">
          <div className="fs-3 me-3 text-danger">ℹ️</div>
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
                          <span className="badge bg-light text-dark border">
                            {enc.junta_vecinal || 'Junta Vecinal'}
                          </span>
                        </td>
                        <td>
                          {enc.primer_ingreso ? (
                            <span
                              className="badge bg-warning text-dark py-1 px-2"
                              title="El usuario aún no define su clave personal definitiva"
                            >
                              ⏳ Clave Provisoria Pendiente
                            </span>
                          ) : (
                            <span className="badge bg-success py-1 px-2">
                              ✓ Cuenta Activa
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
