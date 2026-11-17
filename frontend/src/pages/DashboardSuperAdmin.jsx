import React, { useState } from 'react';
import GestionUsuarios from '../components/GestionUsuarios';
import GestionJJVV from '../components/GestionJJVV';
import GestionCampanias from '../components/GestionCampanias';
import TablaBeneficiarios from '../components/TablaBeneficiarios';
import FormularioNiño from '../components/FormularioNiño';
import GestionEncargados from '../components/GestionEncargados';
import HistorialAuditoria from '../components/HistorialAuditoria';

export default function DashboardSuperAdmin() {
  const [activeTab, setActiveTab] = useState('usuarios');

  return (
    <div className="container py-5">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4">
        <div>
          <h1 className="fw-bold mb-1 text-danger">Dashboard Super Administrador</h1>
          <p className="fs-5 text-secondary mb-0">Panel supremo de control de la Municipalidad San Joaquín. Acceso total.</p>
        </div>
        <span className="badge bg-danger px-3 py-2 fs-6 mt-3 mt-md-0">Super Admin Único</span>
      </div>

      {/* Tarjetas de Acceso Rápido / Navegación */}
      <div className="row g-3 mb-5">
        <div className="col-md-4 col-lg">
          <button
            className={`card h-100 shadow-sm border-0 w-100 text-start p-3 ${activeTab === 'usuarios' ? 'bg-danger text-white' : 'glass text-dark'}`}
            onClick={() => setActiveTab('usuarios')}
          >
            <h6 className="fw-bold mb-1">Usuarios y Roles</h6>
            <small className={activeTab === 'usuarios' ? 'text-white-50' : 'text-muted'}>Crear Admins y Roles</small>
          </button>
        </div>

        <div className="col-md-4 col-lg">
          <button
            className={`card h-100 shadow-sm border-0 w-100 text-start p-3 ${activeTab === 'encargados' ? 'bg-danger text-white' : 'glass text-dark'}`}
            onClick={() => setActiveTab('encargados')}
          >
            <h6 className="fw-bold mb-1">Encargados JJVV</h6>
            <small className={activeTab === 'encargados' ? 'text-white-50' : 'text-muted'}>Gestión de Personal JJVV</small>
          </button>
        </div>

        <div className="col-md-4 col-lg">
          <button
            className={`card h-100 shadow-sm border-0 w-100 text-start p-3 ${activeTab === 'campanias' ? 'bg-danger text-white' : 'glass text-dark'}`}
            onClick={() => setActiveTab('campanias')}
          >
            <h6 className="fw-bold mb-1">Campañas</h6>
            <small className={activeTab === 'campanias' ? 'text-white-50' : 'text-muted'}>Campaña Única Activa</small>
          </button>
        </div>

        <div className="col-md-4 col-lg">
          <button
            className={`card h-100 shadow-sm border-0 w-100 text-start p-3 ${activeTab === 'jjvv' ? 'bg-danger text-white' : 'glass text-dark'}`}
            onClick={() => setActiveTab('jjvv')}
          >
            <h6 className="fw-bold mb-1">Juntas Vecinales</h6>
            <small className={activeTab === 'jjvv' ? 'text-white-50' : 'text-muted'}>Gestionar Territorios</small>
          </button>
        </div>

        <div className="col-md-4 col-lg">
          <button
            className={`card h-100 shadow-sm border-0 w-100 text-start p-3 ${activeTab === 'beneficiarios' ? 'bg-danger text-white' : 'glass text-dark'}`}
            onClick={() => setActiveTab('beneficiarios')}
          >
            <h6 className="fw-bold mb-1">Beneficiarios</h6>
            <small className={activeTab === 'beneficiarios' ? 'text-white-50' : 'text-muted'}>Nómina RUT / IPE</small>
          </button>
        </div>

        <div className="col-md-4 col-lg">
          <button
            className={`card h-100 shadow-sm border-0 w-100 text-start p-3 ${activeTab === 'nuevo_nino' ? 'bg-danger text-white' : 'glass text-dark'}`}
            onClick={() => setActiveTab('nuevo_nino')}
          >
            <h6 className="fw-bold mb-1">Inscribir Niño/a</h6>
            <small className={activeTab === 'nuevo_nino' ? 'text-white-50' : 'text-muted'}>Formulario Completo</small>
          </button>
        </div>

        <div className="col-md-4 col-lg">
          <button
            className={`card h-100 shadow-sm border-0 w-100 text-start p-3 ${activeTab === 'auditoria' ? 'bg-danger text-white' : 'glass text-dark'}`}
            onClick={() => setActiveTab('auditoria')}
          >
            <h6 className="fw-bold mb-1">Auditoría</h6>
            <small className={activeTab === 'auditoria' ? 'text-white-50' : 'text-muted'}>Registro de Eventos</small>
          </button>
        </div>
      </div>

      {/* Vista Dinámica según Tab seleccionada */}
      <div>
        {activeTab === 'usuarios' && <GestionUsuarios />}
        {activeTab === 'encargados' && <GestionEncargados />}
        {activeTab === 'campanias' && <GestionCampanias />}
        {activeTab === 'jjvv' && <GestionJJVV />}
        {activeTab === 'beneficiarios' && <TablaBeneficiarios />}
        {activeTab === 'nuevo_nino' && <FormularioNiño onViewList={() => setActiveTab('beneficiarios')} />}
        {activeTab === 'auditoria' && <HistorialAuditoria />}
      </div>
    </div>
  );
}
