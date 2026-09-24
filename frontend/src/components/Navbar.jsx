import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function CustomNavbar() {
  const { session, profile, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const getDashboardPath = () => {
    if (!profile) return '/';
    if (profile.rol === 'superadmin') return '/dashboard-superadmin';
    if (profile.rol === 'admin') return '/dashboard-admin';
    return '/dashboard-jjvv';
  };

  const getRoleLabel = () => {
    if (!profile?.rol) return 'Usuario';
    if (profile.rol === 'superadmin') return 'Super Admin';
    if (profile.rol === 'admin') return 'Admin Municipal';
    return 'Jefe JJVV';
  };

  return (
    <>
      {/* Top Mini Nav */}
      <div className="d-flex justify-content-between bg-dark text-white px-4 py-1" style={{ fontSize: '0.8rem' }}>
        <span>🏛️ Ilustre Municipalidad de San Joaquín</span>
        <div>
          <a href="#nosotros" className="text-light text-decoration-none ms-3">Nosotros</a>
          <a href="#campanias" className="text-light text-decoration-none ms-3">Campañas</a>
          <a href="#contacto" className="text-light text-decoration-none ms-3">Contacto</a>
        </div>
      </div>

      {/* Main Navbar */}
      <nav className="navbar navbar-expand-lg navbar-dark bg-dark border-bottom border-danger border-2 py-3">
        <div className="container-fluid px-4">
          <Link to="/" className="navbar-brand fw-bold d-flex align-items-center" style={{ fontSize: '1.4rem' }}>
            <span style={{ color: 'var(--primary-red)', marginRight: '10px', fontSize: '1.6rem' }}>🎁</span>
            MUNICIPALIDAD SAN JOAQUÍN
          </Link>
          
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#basic-navbar-nav" aria-controls="basic-navbar-nav" aria-expanded="false" aria-label="Toggle navigation">
            <span className="navbar-toggler-icon"></span>
          </button>
          
          <div className="collapse navbar-collapse justify-content-end" id="basic-navbar-nav">
            <div className="navbar-nav align-items-center">
              <Link to="/" className="nav-link fw-medium text-white me-3">INICIO</Link>
              <a href="#nosotros" className="nav-link fw-medium text-white me-3">NOSOTROS</a>

              {session ? (
                <div className="d-flex align-items-center gap-2 mt-2 mt-lg-0">
                  <Link to={getDashboardPath()} className="btn btn-outline-light rounded-pill px-3 py-1 me-2 btn-sm fw-bold">
                    📊 Mi Panel ({getRoleLabel()})
                  </Link>
                  <button onClick={handleLogout} className="btn btn-danger-custom rounded-pill px-3 py-1 btn-sm fw-bold">
                    Cerrar Sesión
                  </button>
                </div>
              ) : (
                <Link to="/login" className="nav-link bg-white text-dark rounded-pill px-4 py-2 ms-lg-3 fw-bold mt-2 mt-lg-0" style={{ transition: 'background-color 0.3s' }}>
                  INICIAR SESIÓN
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>
    </>
  );
}
