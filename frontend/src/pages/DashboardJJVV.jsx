import React, { useState } from 'react';
import FormularioNiño from '../components/FormularioNiño';
import TablaBeneficiarios from '../components/TablaBeneficiarios';
import ModalCambioPassword from '../components/ModalCambioPassword';
import { useAuth } from '../context/AuthContext';

export default function DashboardJJVV() {
  const [activeView, setActiveView] = useState('nuevo_nino');
  const { profile } = useAuth();
  const [passwordModalOpen, setPasswordModalOpen] = useState(
    Boolean(profile?.primer_ingreso || profile?.debe_cambiar_password)
  );

  return (
    <div className="container py-5">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4">
        <div>
          <h1 className="fw-bold mb-1 text-danger">Panel Jefe Junta Vecinal (JJVV)</h1>
          <p className="fs-5 text-secondary mb-0">Gestiona y consulta las inscripciones de los niños y tutores de tu Junta Vecinal.</p>
        </div>
        <span className="badge bg-danger px-3 py-2 fs-6 mt-3 mt-md-0">Jefe de Sector</span>
      </div>

      <div className="row g-4">
        {/* Lado izquierdo: Botones de Acción */}
        <div className="col-lg-4">
          <div className="card shadow-sm border-0 glass mb-3">
            <div className="card-body p-4">
              <h5 className="card-title fw-bold">Ingreso de Beneficiario</h5>
              <p className="card-text text-secondary small">Formulario para registrar datos del niño/a y tutor responsable.</p>
              <button
                className={`btn w-100 rounded-pill fw-bold ${activeView === 'nuevo_nino' ? 'btn-danger' : 'btn-outline-danger'}`}
                onClick={() => setActiveView('nuevo_nino')}
              >
                Ingresar Nuevo Niño/a
              </button>
            </div>
          </div>

          <div className="card shadow-sm border-0 glass mb-3">
            <div className="card-body p-4">
              <h5 className="card-title fw-bold">Niños Registrados</h5>
              <p className="card-text text-secondary small">Lista de niños/as inscritos/as en la Junta Vecinal.</p>
              <button
                className={`btn w-100 rounded-pill fw-bold ${activeView === 'ninos' ? 'btn-dark' : 'btn-outline-dark'}`}
                onClick={() => setActiveView('ninos')}
              >
                Ver Niños Registrados
              </button>
            </div>
          </div>

          <div className="card shadow-sm border-0 glass mb-3">
            <div className="card-body p-4">
              <h5 className="card-title fw-bold">Adultos Responsables</h5>
              <p className="card-text text-secondary small">Nómina de tutores o padres a cargo en tu sector.</p>
              <button
                className={`btn w-100 rounded-pill fw-bold ${activeView === 'adultos' ? 'btn-dark' : 'btn-outline-dark'}`}
                onClick={() => setActiveView('adultos')}
              >
                Ver Adultos Responsables
              </button>
            </div>
          </div>
        </div>

        {/* Lado derecho: Área dinámica */}
        <div className="col-lg-8">
          {activeView === 'nuevo_nino' && (
            <FormularioNiño onViewList={() => setActiveView('ninos')} />
          )}

          {activeView === 'ninos' && (
            <TablaBeneficiarios filterAdultsOnly={false} onlyCurrentJJVV={true} />
          )}

          {activeView === 'adultos' && (
            <TablaBeneficiarios filterAdultsOnly={true} onlyCurrentJJVV={true} />
          )}
        </div>
      </div>

      {passwordModalOpen && (
        <ModalCambioPassword
          onPasswordChanged={() => setPasswordModalOpen(false)}
          onClose={() => setPasswordModalOpen(false)}
        />
      )}
    </div>
  );
}
