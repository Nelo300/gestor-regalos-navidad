import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function CustomNavbar() {
  const { session, profile, logout } = useAuth();
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('theme_mode') === 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    if (darkMode) {
      root.setAttribute('data-bs-theme', 'dark');
      root.classList.add('dark-mode');
      body.classList.add('dark-mode');
      localStorage.setItem('theme_mode', 'dark');
    } else {
      root.setAttribute('data-bs-theme', 'light');
      root.classList.remove('dark-mode');
      body.classList.remove('dark-mode');
      localStorage.setItem('theme_mode', 'light');
    }
  }, [darkMode]);

  const toggleDarkMode = () => {
    setDarkMode(prev => !prev);
  };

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
        <span>Ilustre Municipalidad de San Joaquín</span>
        <div>
          <a href="#nosotros" className="text-light text-decoration-none ms-3">Nosotros</a>
          <a href="#campanias" className="text-light text-decoration-none ms-3">Campañas</a>
          <a href="#contacto" className="text-light text-decoration-none ms-3">Contacto</a>
        </div>
      </div>

      {/* Main Navbar */}
      <nav className="navbar navbar-expand-lg navbar-dark bg-dark border-bottom border-danger border-2 py-3">
        <div className="container-fluid px-3 px-md-4">
          <Link to="/" className="navbar-brand fw-bold d-flex align-items-center me-auto" style={{ fontSize: '1.2rem' }}>
            MUNICIPALIDAD SAN JOAQUÍN
          </Link>
          
          {/* Botones directos en móviles (reemplazan el menú de 3 rayitas) */}
          <div className="d-flex d-lg-none align-items-center gap-2">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="btn btn-outline-light rounded-pill px-2 py-1 btn-sm fw-semibold"
              title={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {darkMode ? 'Modo Claro' : 'Modo Oscuro'}
            </button>
            {session ? (
              <>
                <Link to={getDashboardPath()} className="btn btn-outline-light rounded-pill px-2 py-1 btn-sm fw-bold">
                  Mi Panel
                </Link>
                <button onClick={handleLogout} className="btn btn-danger rounded-pill px-3 py-1 btn-sm fw-bold shadow-sm">
                  Cerrar Sesión
                </button>
              </>
            ) : (
              <Link to="/login" className="btn btn-light text-dark rounded-pill px-3 py-1 btn-sm fw-bold shadow-sm">
                INICIAR SESIÓN
              </Link>
            )}
          </div>

          {/* Menú para pantallas de escritorio */}
          <div className="collapse navbar-collapse justify-content-end" id="basic-navbar-nav">
            <div className="navbar-nav align-items-center">
              <Link to="/" className="nav-link fw-medium text-white me-3">INICIO</Link>
              <a href="#nosotros" className="nav-link fw-medium text-white me-3">NOSOTROS</a>

              <button
                type="button"
                onClick={toggleDarkMode}
                className="btn btn-outline-light rounded-pill px-3 py-1 me-3 btn-sm fw-semibold"
                title={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              >
                {darkMode ? 'Modo Claro' : 'Modo Oscuro'}
              </button>

              {session ? (
                <div className="d-flex align-items-center gap-2 mt-2 mt-lg-0">
                  <Link to={getDashboardPath()} className="btn btn-outline-light rounded-pill px-3 py-1 me-2 btn-sm fw-bold">
                    Mi Panel ({getRoleLabel()})
                  </Link>
                  <button onClick={handleLogout} className="btn btn-danger rounded-pill px-3 py-1 btn-sm fw-bold">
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
