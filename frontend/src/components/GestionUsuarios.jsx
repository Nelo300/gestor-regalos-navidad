import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

export default function GestionUsuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [juntas, setJuntas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    nombre: '',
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
      // 1. Cargar Juntas Vecinales desde Supabase
      const { data: dataJuntas } = await supabase.from('junta_vecinal').select('*');
      if (dataJuntas && dataJuntas.length > 0) {
        setJuntas(dataJuntas);
        setFormData(prev => ({ ...prev, junta_vecinal_id: dataJuntas[0].id }));
      }

      // 2. Cargar Perfiles de Usuario desde Supabase
      const { data: dataUsuarios, error: errUsuarios } = await supabase
        .from('perfil_usuario')
        .select('*');

      if (!errUsuarios && dataUsuarios && dataUsuarios.length > 0) {
        setUsuarios(dataUsuarios);
        localStorage.setItem('usuarios_locales', JSON.stringify(dataUsuarios));
      } else {
        const local = JSON.parse(localStorage.getItem('usuarios_locales') || '[]');
        if (local.length === 0) {
          const defaultUsers = [
            { id: 1, nombre: 'Super Administrador Municipal', email: 'superadmin@sanjoaquin.cl', rol: 'superadmin' },
            { id: 2, nombre: 'Admin Pedro Valdivia', email: 'admin.pedro@sanjoaquin.cl', rol: 'admin' },
            { id: 3, nombre: 'Jefe JJVV N°1 San Joaquín', email: 'jjvv.1@sanjoaquin.cl', rol: 'jjvv', junta_vecinal: 'Junta Vecinal N°1' }
          ];
          setUsuarios(defaultUsers);
          localStorage.setItem('usuarios_locales', JSON.stringify(defaultUsers));
        } else {
          setUsuarios(local);
        }
      }
    } catch (err) {
      console.error("Error al cargar usuarios:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCrearUsuario = async (e) => {
    e.preventDefault();
    setStatus({ type: '', text: '' });

    const nombreTrim = formData.nombre.trim();
    const emailTrim = formData.email.trim();
    const passwordTrim = formData.password.trim();

    if (!emailTrim || !passwordTrim || !nombreTrim) {
      setStatus({ type: 'danger', text: 'Todos los campos obligatorios (*) deben ser completados.' });
      return;
    }

    try {
      // 1. Crear usuario en Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: emailTrim,
        password: passwordTrim,
        options: {
          data: {
            nombre: nombreTrim,
            rol: formData.rol
          }
        }
      });

      if (authError) {
        if (authError.message?.includes('already registered')) {
          setStatus({ type: 'warning', text: `El correo ${emailTrim} ya se encuentra registrado.` });
          return;
        }
        if (authError.message?.includes('rate limit') || authError.status === 429) {
          setStatus({
            type: 'warning',
            text: `Límite de envíos de email alcanzado.`
          });
          return;
        }
        throw authError;
      }

      const newUserId = authData?.user?.id;

      // 2. Guardar en la tabla perfil_usuario de Supabase
      if (newUserId) {
        const { error: errPerfil } = await supabase
          .from('perfil_usuario')
          .insert([{
            user_id: newUserId,
            nombre: nombreTrim,
            rol: formData.rol,
            primer_ingreso: formData.rol === 'jjvv',
            debe_cambiar_password: formData.rol === 'jjvv'
          }]);

        if (errPerfil) {
          console.error("Error al guardar perfil:", errPerfil);
          if (errPerfil.code === '42501') {
            setStatus({
              type: 'danger',
              text: `Error de Permisos.`
            });
            return;
          }
          throw errPerfil;
        }
      }

      const juntaNombre = formData.rol === 'jjvv'
        ? (juntas.find(j => String(j.id) === String(formData.junta_vecinal_id))?.nombre || 'Junta Vecinal')
        : '-';

      const nuevoUsuario = {
        id: newUserId || Date.now(),
        user_id: newUserId || `local-${Date.now()}`,
        nombre: nombreTrim,
        email: emailTrim,
        rol: formData.rol,
        junta_vecinal_id: formData.rol === 'jjvv' ? String(formData.junta_vecinal_id) : undefined,
        junta_vecinal: juntaNombre,
        primer_ingreso: formData.rol === 'jjvv',
        debe_cambiar_password: formData.rol === 'jjvv'
      };

      const updated = [nuevoUsuario, ...usuarios];
      setUsuarios(updated);
      localStorage.setItem('usuarios_locales', JSON.stringify(updated));

      // Sincronizar en jjvv_locales para reflejar múltiples encargados por JJVV
      if (formData.rol === 'jjvv') {
        const currentJJVV = JSON.parse(localStorage.getItem('jjvv_locales') || '[]');
        const updatedJJVV = currentJJVV.map(j => {
          if (String(j.id) === String(formData.junta_vecinal_id) || j.nombre === juntaNombre) {
            const prev = Array.isArray(j.encargados) ? j.encargados : (j.encargado ? [j.encargado] : []);
            return {
              ...j,
              encargados: Array.from(new Set([...prev, nombreTrim]))
            };
          }
          return j;
        });
        localStorage.setItem('jjvv_locales', JSON.stringify(updatedJJVV));
      }

      setStatus({
        type: 'success',
        text: `Usuario (${formData.rol.toUpperCase()}) creado exitosamente.${formData.rol === 'jjvv' ? ' Deberá definir su contraseña definitiva en su primer inicio de sesión.' : ''}`
      });
      setFormData(prev => ({
        ...prev,
        nombre: '',
        email: '',
        password: '',
        rol: 'admin'
      }));

    } catch (err) {
      console.error("Error al crear usuario:", err);
      setStatus({ type: 'danger', text: `Error al registrar: ${err.message || 'Verifica la contraseña (mínimo 6 caracteres).'}` });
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
                <label className="form-label fw-bold small text-secondary">Contraseña *</label>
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
                  <option value="superadmin">Super Administrador Único</option>
                </select>
              </div>

              {formData.rol === 'jjvv' && (
                <div className="mb-4">
                  <label className="form-label fw-bold small text-secondary">Asignar Junta Vecinal *</label>
                  <select
                    className="form-select"
                    value={formData.junta_vecinal_id}
                    onChange={e => setFormData({ ...formData, junta_vecinal_id: e.target.value })}
                  >
                    {juntas.length > 0 ? (
                      juntas.map(j => <option key={j.id} value={j.id}>{j.nombre}</option>)
                    ) : (
                      <option value="1">Junta Vecinal N°1 San Joaquín</option>
                    )}
                  </select>
                </div>
              )}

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
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead className="table-dark">
                    <tr>
                      <th>Nombre</th>
                      <th>Email / Rol</th>
                      <th>Junta Vecinal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usuarios.map(u => (
                      <tr key={u.id}>
                        <td>
                          <strong className="text-dark">{u.nombre}</strong>
                        </td>
                        <td>
                          <div className="small text-muted">{u.email}</div>
                          {u.rol === 'superadmin' && <span className="badge bg-danger">Super Admin</span>}
                          {u.rol === 'admin' && <span className="badge bg-primary">Admin</span>}
                          {u.rol === 'jjvv' && <span className="badge bg-success">JJVV</span>}
                        </td>
                        <td className="small text-secondary">
                          {u.junta_vecinal || (u.rol === 'jjvv' ? 'Asignado' : '-')}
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
