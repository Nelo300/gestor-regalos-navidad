import React from 'react';
import { Link } from 'react-router-dom';

export default function CustomNavbar() {
  return (
    <>
      {/* Top Mini Nav */}
      <div className="d-flex justify-content-end bg-dark px-4 py-1" style={{ fontSize: '0.8rem' }}>
        <a href="#comunidad" className="text-light text-decoration-none ms-3">Comunidad</a>
        <a href="#voluntariado" className="text-light text-decoration-none ms-3">Voluntariado</a>
        <a href="#donaciones" className="text-light text-decoration-none ms-3">Donaciones</a>
      </div>

      {/* Main Navbar */}
      <nav className="navbar navbar-expand-lg navbar-dark bg-dark border-bottom border-danger border-2 py-3">
        <div className="container-fluid px-4">
          <Link to="/" className="navbar-brand fw-bold d-flex align-items-center" style={{ fontSize: '1.5rem' }}>
            <span style={{ color: 'var(--primary-red)', marginRight: '10px' }}>👥</span>
            COMUNIDAD SAN JOAQUÍN
          </Link>
          
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#basic-navbar-nav" aria-controls="basic-navbar-nav" aria-expanded="false" aria-label="Toggle navigation">
            <span className="navbar-toggler-icon"></span>
          </button>
          
          <div className="collapse navbar-collapse justify-content-end" id="basic-navbar-nav">
            <div className="navbar-nav align-items-center">
              <Link to="/" className="nav-link fw-medium text-white me-3">INICIO</Link>
              <Link to="/#nosotros" className="nav-link fw-medium text-white me-3">NOSOTROS</Link>
              <a href="#" className="nav-link fw-medium text-white me-3">CAMPAÑAS</a>
              
              <Link to="/login" className="nav-link bg-white text-dark rounded-pill px-4 py-2 ms-lg-3 fw-bold mt-2 mt-lg-0" style={{ transition: 'background-color 0.3s' }}>
                INICIAR SESIÓN
              </Link>
            </div>
          </div>
        </div>
      </nav>
    </>
  );
}
