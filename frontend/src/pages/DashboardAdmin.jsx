import React from 'react';

export default function DashboardAdmin() {
  return (
    <div className="container py-5">
      <h1 className="fw-bold mb-4" style={{ color: 'var(--primary-green)' }}>Dashboard Super Usuario</h1>
      <p className="fs-5 text-secondary mb-5">Bienvenido al panel de administración. Tienes acceso total al sistema.</p>
      
      <div className="row g-4">
        <div className="col-md-4">
          <div className="card h-100 shadow-sm border-0 glass">
            <div className="card-body p-4">
              <h5 className="card-title fw-bold">Juntas Vecinales</h5>
              <p className="card-text text-secondary">Administrar Juntas Vecinales y sus representantes.</p>
              <button className="btn btn-dark rounded-pill px-4 mt-2">Gestionar</button>
            </div>
          </div>
        </div>
        
        <div className="col-md-4">
          <div className="card h-100 shadow-sm border-0 glass">
            <div className="card-body p-4">
              <h5 className="card-title fw-bold">Campañas</h5>
              <p className="card-text text-secondary">Crear y editar campañas navideñas activas.</p>
              <button className="btn btn-dark rounded-pill px-4 mt-2">Gestionar</button>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card h-100 shadow-sm border-0 glass">
            <div className="card-body p-4">
              <h5 className="card-title fw-bold">Todos los Beneficiarios</h5>
              <p className="card-text text-secondary">Ver y buscar en todos los inscritos globales.</p>
              <button className="btn btn-dark rounded-pill px-4 mt-2">Gestionar</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
