import React, { useState } from 'react';
import GestionJJVV from '../components/GestionJJVV';
import GestionCampanias from '../components/GestionCampanias';
import TablaBeneficiarios from '../components/TablaBeneficiarios';
import FormularioNiño from '../components/FormularioNiño';

export default function DashboardAdmin() {
  const [activeView, setActiveView] = useState('beneficiarios');

  return (
    <div className="container py-5">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4">
        <div>
          <h1 className="fw-bold mb-1 text-primary">🏢 Dashboard Administrador Municipal</h1>
          <p className="fs-5 text-secondary mb-0">Bienvenido al panel municipal. Gestión de Juntas Vecinales, Campañas e Inscritos.</p>
        </div>
        <span className="badge bg-primary px-3 py-2 fs-6 mt-3 mt-md-0">Admin Municipal</span>
      </div>

      {/* Botones de Navegación de Panel */}
      <div className="row g-3 mb-5">
        <div className="col-md-3">
          <div
            className={`card h-100 shadow-sm border-0 p-3 cursor-pointer ${activeView === 'jjvv' ? 'bg-primary text-white' : 'glass'}`}
            style={{ cursor: 'pointer' }}
            onClick={() => setActiveView('jjvv')}
          >
            <div className="fs-3 mb-2">🏠</div>
            <h6 className="fw-bold mb-1">Juntas Vecinales</h6>
            <small className={activeView === 'jjvv' ? 'text-white-50' : 'text-muted'}>Administrar Juntas y Representantes</small>
            <button className={`btn btn-sm rounded-pill mt-3 ${activeView === 'jjvv' ? 'btn-light text-primary fw-bold' : 'btn-outline-primary'}`}>
              Gestionar JJVV
            </button>
          </div>
        </div>

        <div className="col-md-3">
          <div
            className={`card h-100 shadow-sm border-0 p-3 cursor-pointer ${activeView === 'campanias' ? 'bg-primary text-white' : 'glass'}`}
            style={{ cursor: 'pointer' }}
            onClick={() => setActiveView('campanias')}
          >
            <div className="fs-3 mb-2">🎄</div>
            <h6 className="fw-bold mb-1">Campañas Navideñas</h6>
            <small className={activeView === 'campanias' ? 'text-white-50' : 'text-muted'}>Garantizar Campaña Única Activa</small>
            <button className={`btn btn-sm rounded-pill mt-3 ${activeView === 'campanias' ? 'btn-light text-primary fw-bold' : 'btn-outline-primary'}`}>
              Gestionar Campañas
            </button>
          </div>
        </div>

        <div className="col-md-3">
          <div
            className={`card h-100 shadow-sm border-0 p-3 cursor-pointer ${activeView === 'beneficiarios' ? 'bg-primary text-white' : 'glass'}`}
            style={{ cursor: 'pointer' }}
            onClick={() => setActiveView('beneficiarios')}
          >
            <div className="fs-3 mb-2">🎁</div>
            <h6 className="fw-bold mb-1">Todos los Beneficiarios</h6>
            <small className={activeView === 'beneficiarios' ? 'text-white-50' : 'text-muted'}>Nómina Global e Historial</small>
            <button className={`btn btn-sm rounded-pill mt-3 ${activeView === 'beneficiarios' ? 'btn-light text-primary fw-bold' : 'btn-outline-primary'}`}>
              Ver Inscritos
            </button>
          </div>
        </div>

        <div className="col-md-3">
          <div
            className={`card h-100 shadow-sm border-0 p-3 cursor-pointer ${activeView === 'nuevo' ? 'bg-primary text-white' : 'glass'}`}
            style={{ cursor: 'pointer' }}
            onClick={() => setActiveView('nuevo')}
          >
            <div className="fs-3 mb-2">➕</div>
            <h6 className="fw-bold mb-1">Ingresar Niño/a</h6>
            <small className={activeView === 'nuevo' ? 'text-white-50' : 'text-muted'}>Inscripción con Adulto Responsable</small>
            <button className={`btn btn-sm rounded-pill mt-3 ${activeView === 'nuevo' ? 'btn-light text-primary fw-bold' : 'btn-outline-primary'}`}>
              Ingresar Nuevo
            </button>
          </div>
        </div>
      </div>

      {/* Contenido según vista activa */}
      <div>
        {activeView === 'jjvv' && <GestionJJVV />}
        {activeView === 'campanias' && <GestionCampanias />}
        {activeView === 'beneficiarios' && <TablaBeneficiarios />}
        {activeView === 'nuevo' && <FormularioNiño onViewList={() => setActiveView('beneficiarios')} />}
      </div>
    </div>
  );
}
