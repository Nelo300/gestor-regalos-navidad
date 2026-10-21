import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

import ModalCambioPassword from '../components/ModalCambioPassword';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loadingMsg, setLoadingMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showPasswordChangeModal, setShowPasswordChangeModal] = useState(false);
  
  const navigate = useNavigate();
  const { profile, session, loginAsDemo, logout } = useAuth();

  // Redirigir automáticamente según el rol cuando hay sesión activa y no requiere cambio de contraseña
  useEffect(() => {
    if (session && profile) {
      if (profile.primer_ingreso || profile.debe_cambiar_password) {
        setShowPasswordChangeModal(true);
        return;
      }
      if (profile.rol === 'superadmin') {
        navigate('/dashboard-superadmin');
      } else if (profile.rol === 'admin') {
        navigate('/dashboard-admin');
      } else {
        navigate('/dashboard-jjvv');
      }
    }
  }, [session, profile, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoadingMsg('Iniciando sesión...');
    setErrorMsg('');

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        // Fallback local: verificar si el usuario fue registrado en la aplicación localmente
        const localUsers = JSON.parse(localStorage.getItem('usuarios_locales') || '[]');
        const matched = localUsers.find(
          u => u.email?.toLowerCase() === email.trim().toLowerCase() &&
               (u.passwordProvisoria === password || !u.passwordProvisoria)
        );

        if (matched) {
          loginAsDemo(matched.rol || 'jjvv', matched.nombre, {
            ...matched,
            primer_ingreso: matched.primer_ingreso ?? true,
            debe_cambiar_password: matched.debe_cambiar_password ?? true
          });
          setLoadingMsg('');
          return;
        }

        setErrorMsg('Credenciales no válidas. Puedes usar un acceso rápido de prueba abajo.');
        setLoadingMsg('');
      }
    } catch (err) {
      // Fallback local en caso de fallo de red
      const localUsers = JSON.parse(localStorage.getItem('usuarios_locales') || '[]');
      const matched = localUsers.find(
        u => u.email?.toLowerCase() === email.trim().toLowerCase() &&
             (u.passwordProvisoria === password || !u.passwordProvisoria)
      );

      if (matched) {
        loginAsDemo(matched.rol || 'jjvv', matched.nombre, {
          ...matched,
          primer_ingreso: matched.primer_ingreso ?? true,
          debe_cambiar_password: matched.debe_cambiar_password ?? true
        });
        setLoadingMsg('');
        return;
      }

      setErrorMsg('Error de conexión.');
      setLoadingMsg('');
    }
  };

  const handleDemoAccess = (rol, nombre, extra = {}) => {
    loginAsDemo(rol, nombre, extra);
  };

  const handlePasswordChanged = () => {
    setShowPasswordChangeModal(false);
    navigate('/dashboard-jjvv');
  };

  const handleClosePasswordModal = async () => {
    setShowPasswordChangeModal(false);
    await logout();
  };

  return (
    <div className="container py-5">
      <div className="d-flex bg-white rounded-4 shadow overflow-hidden" style={{ minHeight: '520px', maxWidth: '1000px', margin: '0 auto' }}>
        <div 
          className="d-none d-md-block col-6 position-relative" 
          style={{ background: 'url(https://images.unsplash.com/photo-1543881473-b31c90dc146e?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80) center center/cover' }}
        >
          <div className="position-absolute bottom-0 start-0 end-0 p-4 text-white" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.85), transparent)' }}>
            <h2 className="fw-bold">Municipalidad San Joaquín</h2>
            <p className="mb-0">Portal de Gestión Navideña y entrega de regalos para la comunidad.</p>
          </div>
        </div>
        
        <div className="col-12 col-md-6 p-4 p-md-5 d-flex flex-column justify-content-center">
          <h2 className="fw-bold mb-2 text-danger">Iniciar Sesión</h2>
          <p className="text-secondary small mb-4">Ingresa con tus credenciales asignadas por la Municipalidad.</p>
          
          {errorMsg && <div className="alert alert-warning py-2 fs-6">{errorMsg}</div>}
          
          <form onSubmit={handleLogin} className="mb-4">
            <div className="mb-3">
              <label className="fw-bold text-secondary small mb-1">Correo Electrónico</label>
              <input 
                type="email" 
                className="form-control form-control-lg bg-light" 
                placeholder="usuario@sanjoaquin.cl" 
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>
            
            <div className="mb-4">
              <label className="fw-bold text-secondary small mb-1">Contraseña</label>
              <input 
                type="password" 
                className="form-control form-control-lg bg-light" 
                placeholder="••••••••" 
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>
            
            <button type="submit" className="btn btn-danger-custom w-100 py-3 fs-5 fw-bold" disabled={loadingMsg !== ''}>
              {loadingMsg || 'Entrar al Sistema'}
            </button>
          </form>

          {/* Accesos Rápidos de Prueba por Rol */}
          <div className="border-top pt-3">
            <small className="fw-bold text-uppercase text-muted d-block mb-2">Accesos Rápidos por Rol:</small>
            <div className="d-flex flex-wrap gap-2">
              <button 
                type="button" 
                className="btn btn-sm btn-outline-danger rounded-pill fw-bold"
                onClick={() => handleDemoAccess('superadmin', 'Super Admin Municipal')}
              >
                Super Admin
              </button>
              <button 
                type="button" 
                className="btn btn-sm btn-outline-primary rounded-pill fw-bold"
                onClick={() => handleDemoAccess('admin', 'Admin Municipal Pedro')}
              >
                Admin Municipal
              </button>
              <button 
                type="button" 
                className="btn btn-sm btn-outline-success rounded-pill fw-bold"
                onClick={() => handleDemoAccess('jjvv', 'Jefe JJVV Sector 1 (Activo)', { primer_ingreso: false })}
              >
                Jefe JJVV
              </button>
              <button 
                type="button" 
                className="btn btn-sm btn-outline-warning rounded-pill fw-bold"
                onClick={() => handleDemoAccess('jjvv', 'Marta Rojas (Encargada JJVV)', { 
                  email: 'marta.rojas@sanjoaquin.cl',
                  junta_vecinal: 'Junta Vecinal N°1 - San Joaquín Centro',
                  primer_ingreso: true, 
                  debe_cambiar_password: true 
                })}
              >
                Encargado JJVV (1er Acceso)
              </button>
            </div>
          </div>
        </div>
      </div>

      {showPasswordChangeModal && (
        <ModalCambioPassword
          onPasswordChanged={handlePasswordChanged}
          onClose={handleClosePasswordModal}
        />
      )}
    </div>
  );
}
