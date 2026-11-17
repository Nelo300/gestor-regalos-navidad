import React, { useState } from 'react';
import GestionJJVV from '../components/GestionJJVV';
import GestionCampanias from '../components/GestionCampanias';
import TablaBeneficiarios from '../components/TablaBeneficiarios';
import FormularioNiño from '../components/FormularioNiño';
import GestionEncargados from '../components/GestionEncargados';
import HistorialAuditoria from '../components/HistorialAuditoria';

export default function DashboardAdmin() {
  const [activeView, setActiveView] = useState('encargados');

  return (
    <div className="container py-5">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4">
        <div>
          <h1 className="fw-bold mb-1 text-primary">Dashboard Administrador Municipal</h1>
          <p className="fs-5 text-secondary mb-0">Bienvenido al panel municipal. Gestión de Encargados, Juntas Vecinales, Campañas e Inscritos.</p>
        </div>
        <span className="badge bg-primary px-3 py-2 fs-6 mt-3 mt-md-0">Admin Municipal</span>
      </div>

      {/* Botones de Navegación de Panel */}
      <div className="row g-3 mb-5">
        <div className="col-md">
          <div
            className={`card h-100 shadow-sm border-0 p-3 cursor-pointer ${activeView === 'encargados' ? 'bg-primary text-white' : 'glass'}`}
            style={{ cursor: 'pointer' }}
            onClick={() => setActiveView('encargados')}
          >
            <h6 className="fw-bold mb-1">Encargados JJVV</h6>
            <small className={activeView === 'encargados' ? 'text-white-50' : 'text-muted'}>Registrar Encargados por JJVV</small>
            <button className={`btn btn-sm rounded-pill mt-3 ${activeView === 'encargados' ? 'btn-light text-primary fw-bold' : 'btn-outline-primary'}`}>
              Gestionar Encargados
            </button>
          </div>
        </div>

        <div className="col-md">
          <div
            className={`card h-100 shadow-sm border-0 p-3 cursor-pointer ${activeView === 'jjvv' ? 'bg-primary text-white' : 'glass'}`}
            style={{ cursor: 'pointer' }}
            onClick={() => setActiveView('jjvv')}
          >
            <h6 className="fw-bold mb-1">Juntas Vecinales</h6>
            <small className={activeView === 'jjvv' ? 'text-white-50' : 'text-muted'}>Territorios y Sectores</small>
            <button className={`btn btn-sm rounded-pill mt-3 ${activeView === 'jjvv' ? 'btn-light text-primary fw-bold' : 'btn-outline-primary'}`}>
              Gestionar JJVV
            </button>
          </div>
        </div>

        <div className="col-md">
          <div
            className={`card h-100 shadow-sm border-0 p-3 cursor-pointer ${activeView === 'campanias' ? 'bg-primary text-white' : 'glass'}`}
            style={{ cursor: 'pointer' }}
            onClick={() => setActiveView('campanias')}
          >
            <h6 className="fw-bold mb-1">Campañas</h6>
            <small className={activeView === 'campanias' ? 'text-white-50' : 'text-muted'}>Campaña Única Activa</small>
            <button className={`btn btn-sm rounded-pill mt-3 ${activeView === 'campanias' ? 'btn-light text-primary fw-bold' : 'btn-outline-primary'}`}>
              Campañas
            </button>
          </div>
        </div>

        <div className="col-md">
          <div
            className={`card h-100 shadow-sm border-0 p-3 cursor-pointer ${activeView === 'beneficiarios' ? 'bg-primary text-white' : 'glass'}`}
            style={{ cursor: 'pointer' }}
            onClick={() => setActiveView('beneficiarios')}
          >
            <h6 className="fw-bold mb-1">Beneficiarios</h6>
            <small className={activeView === 'beneficiarios' ? 'text-white-50' : 'text-muted'}>Nómina Global (RUT / IPE)</small>
            <button className={`btn btn-sm rounded-pill mt-3 ${activeView === 'beneficiarios' ? 'btn-light text-primary fw-bold' : 'btn-outline-primary'}`}>
              Ver Inscritos
            </button>
          </div>
        </div>

        <div className="col-md">
          <div
            className={`card h-100 shadow-sm border-0 p-3 cursor-pointer ${activeView === 'nuevo' ? 'bg-primary text-white' : 'glass'}`}
            style={{ cursor: 'pointer' }}
            onClick={() => setActiveView('nuevo')}
          >
            <h6 className="fw-bold mb-1">Ingresar Niño/a</h6>
            <small className={activeView === 'nuevo' ? 'text-white-50' : 'text-muted'}>QR Adulto + RUT/IPE</small>
            <button className={`btn btn-sm rounded-pill mt-3 ${activeView === 'nuevo' ? 'btn-light text-primary fw-bold' : 'btn-outline-primary'}`}>
              Ingresar Nuevo
            </button>
          </div>
        </div>

        <div className="col-md">
          <div
            className={`card h-100 shadow-sm border-0 p-3 cursor-pointer ${activeView === 'auditoria' ? 'bg-primary text-white' : 'glass'}`}
            style={{ cursor: 'pointer' }}
            onClick={() => setActiveView('auditoria')}
          >
            <h6 className="fw-bold mb-1">Auditoría</h6>
            <small className={activeView === 'auditoria' ? 'text-white-50' : 'text-muted'}>Historial de Cambios</small>
            <button className={`btn btn-sm rounded-pill mt-3 ${activeView === 'auditoria' ? 'btn-light text-primary fw-bold' : 'btn-outline-primary'}`}>
              Ver Auditoría
            </button>
          </div>
        </div>
      </div>

      {/* Contenido según vista activa */}
      <div>
        {activeView === 'encargados' && <GestionEncargados />}
        {activeView === 'jjvv' && <GestionJJVV />}
        {activeView === 'campanias' && <GestionCampanias />}
        {activeView === 'beneficiarios' && <TablaBeneficiarios />}
        {activeView === 'nuevo' && <FormularioNiño onViewList={() => setActiveView('beneficiarios')} />}
        {activeView === 'auditoria' && <HistorialAuditoria />}
      </div>
    </div>
  );
}
