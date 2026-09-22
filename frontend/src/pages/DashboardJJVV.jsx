import React, { useState } from 'react';
import FormularioNiño from '../components/FormularioNiño';

export default function DashboardJJVV() {
  const [showForm, setShowForm] = useState(false);

  return (
    <div className="container py-5">
      <h1 className="fw-bold mb-4" style={{ color: 'var(--primary-red)' }}>Panel Jefe JJVV</h1>
      <p className="fs-5 text-secondary mb-5">Bienvenido. Aquí puedes gestionar las inscripciones de tu Junta Vecinal.</p>
      
      <div className="row g-4">
        {/* Lado izquierdo: Botones de Acción */}
        <div className="col-md-5">
          <div className="card shadow-sm border-0 glass mb-4">
            <div className="card-body p-4">
              <h5 className="card-title fw-bold">Niños Inscritos</h5>
              <p className="card-text text-secondary">Ver, buscar o agregar niños a tu junta vecinal.</p>
              <button 
                className="btn btn-dark rounded-pill px-4 mt-2 me-2"
                onClick={() => setShowForm(!showForm)}
              >
                {showForm ? 'Ocultar Formulario' : '➕ Ingresar Nuevo Niño'}
              </button>
            </div>
          </div>
          
          <div className="card shadow-sm border-0 glass">
            <div className="card-body p-4">
              <h5 className="card-title fw-bold">Adultos Responsables</h5>
              <p className="card-text text-secondary">Gestionar los padres o tutores de los niños inscritos.</p>
              <button className="btn btn-dark rounded-pill px-4 mt-2">Ver Adultos</button>
            </div>
          </div>
        </div>

        {/* Lado derecho: Área dinámica (Formulario) */}
        <div className="col-md-7">
          {showForm ? (
            <FormularioNiño />
          ) : (
            <div className="d-flex h-100 justify-content-center align-items-center text-muted fst-italic glass rounded-4 p-5 text-center">
              Selecciona una opción del panel izquierdo para comenzar a gestionar.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
