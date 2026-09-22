import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loadingMsg, setLoadingMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  
  const navigate = useNavigate();
  const { profile, session } = useAuth();

  // Redirigir automáticamente si ya está logueado
  useEffect(() => {
    if (session && profile) {
      if (profile.rol === 'admin') {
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

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setErrorMsg('Error al iniciar sesión: ' + error.message);
      setLoadingMsg('');
    }
    // Si no hay error, el AuthContext detectará el cambio de sesión y ejecutará el useEffect de arriba
  };

  return (
    <div className="container py-5">
      <div className="d-flex bg-white rounded-4 shadow overflow-hidden" style={{ minHeight: '500px', maxWidth: '1000px', margin: '0 auto' }}>
        <div 
          className="d-none d-md-block col-6 position-relative" 
          style={{ background: 'url(https://images.unsplash.com/photo-1543881473-b31c90dc146e?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80) center center/cover' }}
        >
          <div className="position-absolute bottom-0 start-0 end-0 p-4 text-white" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)' }}>
            <h2 className="fw-bold">Comunidad San Joaquín</h2>
            <p>Accede a tu panel para gestionar las entregas y beneficiarios de nuestra junta vecinal.</p>
          </div>
        </div>
        
        <div className="col-12 col-md-6 p-4 p-md-5 d-flex flex-column justify-content-center">
          <h2 className="fw-bold mb-4" style={{ color: 'var(--dark-gray)' }}>Iniciar Sesión</h2>
          
          {errorMsg && <div className="alert alert-danger">{errorMsg}</div>}
          
          <form onSubmit={handleLogin}>
            <div className="mb-3">
              <label className="fw-bold text-secondary small mb-1">Correo Electrónico</label>
              <input 
                type="email" 
                className="form-control form-control-lg bg-light" 
                placeholder="Ingresa tu correo" 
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
            
            <button type="submit" className="btn btn-danger-custom w-100 py-3 fs-5" disabled={loadingMsg !== ''}>
              {loadingMsg || 'Entrar al Sistema'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
