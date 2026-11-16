import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

export default function GestionUsuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [juntas, setJuntas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    nombre: '',
    rut: '',
    email: '',
    password: '',
    rol: 'admin',
    junta_vecinal_id: ''
  });
  const [status, setStatus] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Cargar Lugares de Inscripción / Juntas Vecinales desde Supabase
      const { data: dataJuntas } = await supabase
        .from('lugar_inscripcion')
        .select('*')
        .order('id', { ascending: true });

      if (dataJuntas && dataJuntas.length > 0) {
        setJuntas(dataJuntas);
        setFormData(prev => ({ ...prev, junta_vecinal_id: String(dataJuntas[0].id) }));
      } else {
        setJuntas([]);
      }

      // 2. Cargar Perfiles de Usuario desde Supabase
      const { data: dataUsuarios, error: errUsuarios } = await supabase
        .from('perfil_usuario')
        .select('*, persona(*), lugar_inscripcion(*)')
        .order('id', { ascending: true });

      if (!errUsuarios && dataUsuarios) {
        const mapped = dataUsuarios.map(u => {
          const rawRol = (u.rol || '').toLowerCase();
          let normRol = rawRol;
          if (rawRol === 'super-admin') normRol = 'superadmin';
          if (rawRol === 'encargado') normRol = 'jjvv';

          return {
            id: u.id,
            user_id: u.user_id,
            nombre: u.persona?.nombre || 'Sin Nombre',
            rut: u.persona?.identificacion || '',
            email: u.email || '',
            rol: normRol,
            raw_rol: u.rol,
            junta_vecinal: u.lugar_inscripcion?.nombre || '-'
          };
        });
        setUsuarios(mapped);
      } else {
        setUsuarios([]);
      }
    } catch (err) {
      console.error("Error al cargar usuarios desde Supabase:", err);
      setUsuarios([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCrearUsuario = async (e) => {
    e.preventDefault();
    setStatus({ type: '', text: '' });

    const nombreTrim = formData.nombre.trim();
    const rutTrim = formData.rut.trim();
    const emailTrim = formData.email.trim();
    const passwordTrim = formData.password.trim();

    if (!emailTrim || !passwordTrim || !nombreTrim || !rutTrim) {
      setStatus({ type: 'danger', text: 'Todos los campos obligatorios (*) deben ser completados.' });
      return;
    }

    if (passwordTrim.length < 8) {
      setStatus({ type: 'danger', text: 'La contraseña inicial debe tener al menos 8 caracteres.' });
      return;
    }

    const backendRole = formData.rol === 'jjvv' ? 'encargado' : formData.rol;
    const placeId = Number(formData.junta_vecinal_id || juntas[0]?.id || 0);

    if (!placeId) {
      setStatus({ type: 'danger', text: 'Debe existir al menos un lugar de inscripción / junta vecinal.' });
      return;
    }

    try {
      const { data: fnData, error: fnError } = await supabase.functions.invoke('gestionar-usuarios', {
        body: {
          action: 'crear_usuario',
          rut: rutTrim,
          email: emailTrim,
          clave: passwordTrim,
          nombre: nombreTrim,
          rol: backendRole,
          lugar_inscripcion_id: placeId
        }
      });

      if (fnError) {
        let errorMsg = fnError.message || 'No se pudo crear el usuario.';
        if (fnError.context && typeof fnError.context.json === 'function') {
          const errBody = await fnError.context.json().catch(() => null);
          if (errBody?.mensaje) errorMsg = errBody.mensaje;
        }
        setStatus({ type: 'danger', text: errorMsg });
        return;
      }

      if (fnData && fnData.ok === false) {
        setStatus({ type: 'danger', text: fnData.mensaje || 'No se pudo crear el usuario.' });
        return;
      }

      await fetchData();

      setStatus({
        type: 'success',
        text: fnData?.mensaje || `Usuario (${formData.rol.toUpperCase()}) creado exitosamente.`
      });
      setFormData(prev => ({
        ...prev,
        nombre: '',
        rut: '',
        email: '',
        password: '',
        rol: 'admin'
      }));

    } catch (err) {
      console.error("Error al crear usuario:", err);
      setStatus({ type: 'danger', text: `Error al registrar: ${err.message || 'Verifica la conexión.'}` });
    }
  };

  return (
    <div className="card shadow-sm border-0 rounded-4 glass">
      <div className="card-header bg-dark text-white p-3 rounded-top-4 d-flex justify-content-between align-items-center">
        <h5 className="fw-bold mb-0">Gestión de Usuarios y Roles</h5>
        <span className="badge bg-danger">Acceso Exclusivo Super Admin</span>
      </div>

      <div className="card-body p-4">
        {status.text && <div className={`alert alert-${status.type} rounded-3`}>{status.text}</div>}

        <div className="row g-4">
          {/* Formulario Crear Usuario */}
          <div className="col-lg-5 border-end pe-lg-4">
            <h6 className="fw-bold text-danger mb-3">Crear Nuevo Usuario / Administrador</h6>

            <form onSubmit={handleCrearUsuario}>
              <div className="mb-3">
                <label className="form-label fw-bold small text-secondary">Nombre Completo *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ej. Juan Carlos Soto"
                  value={formData.nombre}
                  onChange={e => setFormData({ ...formData, nombre: e.target.value })}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-bold small text-secondary">RUT *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ej. 15.123.456-7"
                  value={formData.rut}
                  onChange={e => setFormData({ ...formData, rut: e.target.value })}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-bold small text-secondary">Correo Electrónico *</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="usuario@sanjoaquin.cl"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-bold small text-secondary">Contraseña Inicial (mín. 8 caracteres) *</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={e => setFormData({ ...formData, password: e.target.value })}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-bold small text-secondary">Rol del Usuario *</label>
                <select
                  className="form-select fw-bold"
                  value={formData.rol}
                  onChange={e => setFormData({ ...formData, rol: e.target.value })}
                >
                  <option value="admin">Administrador Municipal (Admin)</option>
                  <option value="jjvv">Jefe de Junta Vecinal (JJVV)</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="form-label fw-bold small text-secondary">Lugar de Inscripción / Junta Vecinal *</label>
                <select
                  className="form-select"
                  value={formData.junta_vecinal_id}
                  onChange={e => setFormData({ ...formData, junta_vecinal_id: e.target.value })}
                  required
                >
                  {juntas.map(j => <option key={j.id} value={j.id}>{j.nombre}</option>)}
                </select>
              </div>

              <button type="submit" className="btn btn-danger-custom w-100 fw-bold py-2 mt-2">
                Crear Usuario
              </button>
            </form>
          </div>

          {/* Lista de Usuarios Registrados */}
          <div className="col-lg-7 ps-lg-4">
            <h6 className="fw-bold text-dark mb-3">Usuarios Registrados en el Sistema</h6>

            {loading ? (
              <div className="text-center py-4"><div className="spinner-border text-danger"></div></div>
            ) : usuarios.length === 0 ? (
              <div className="alert alert-light text-center py-4 border rounded-3 text-muted">
                No hay perfiles de usuario registrados.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead className="table-dark">
                    <tr>
                      <th>Nombre / RUT</th>
                      <th>Rol</th>
                      <th>Lugar / Junta Vecinal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usuarios.map(u => (
                      <tr key={u.id}>
                        <td>
                          <strong className="text-dark d-block">{u.nombre}</strong>
                          {u.rut && <small className="text-muted">RUT: {u.rut}</small>}
                        </td>
                        <td>
                          {u.email && <div className="small text-muted">{u.email}</div>}
                          {u.rol === 'superadmin' && <span className="badge bg-danger">Super Admin</span>}
                          {u.rol === 'admin' && <span className="badge bg-primary">Admin</span>}
                          {u.rol === 'jjvv' && <span className="badge bg-success">JJVV</span>}
                        </td>
                        <td className="small text-secondary">
                          {u.junta_vecinal || '-'}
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
