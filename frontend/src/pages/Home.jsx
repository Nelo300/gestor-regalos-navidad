import React from 'react';
import { Link } from 'react-router-dom';
import Hero from '../components/Hero';
import NosotrosGallery from '../components/NosotrosGallery';

export default function Home() {
  return (
    <>
      <Hero />
      
      {/* Info Bar */}
      <div className="bg-dark text-white text-center py-3 fs-6">
        Bienvenidos al portal oficial de la Municipalidad San Joaquín - Todo sobre nuestras actividades y campañas solidarias.
      </div>
      
      {/* Banner Informativo sobre Gestión e Inscripción Autenticada */}
      <div className="container position-relative" style={{ marginTop: '-40px', zIndex: 10 }}>
        <div
          className="p-4 p-md-5 rounded-4 shadow text-center"
          style={{ background: 'linear-gradient(135deg, #a80000 0%, #680000 100%)', color: 'white' }}
        >
          <h2 className="fw-bold mb-2">🎁 Programa Navideño San Joaquín 2026</h2>
          <p className="fs-5 mb-4 opacity-90 mx-auto" style={{ maxWidth: '750px' }}>
            La inscripción de niños/as y la consulta de beneficiarios se realiza directamente de forma segura a través de los Encargados de Juntas Vecinales y el Panel Municipal.
          </p>
          <div className="d-flex flex-wrap justify-content-center gap-3">
            <Link to="/login" className="btn btn-light btn-lg rounded-pill px-4 fw-bold text-danger shadow-sm">
              🔑 Acceso Privado Encargados (JJVV)
            </Link>
            <a href="#nosotros" className="btn btn-outline-light btn-lg rounded-pill px-4 fw-bold">
              ℹ️ Saber Más sobre la Campaña
            </a>
          </div>
        </div>
      </div>
      
      <NosotrosGallery />
      
      {/* Features Cards */}
      <div className="container my-5 pb-5">
        <div className="row g-4">
          <div className="col-md-4">
            <div className="bg-white p-4 rounded-4 shadow-sm h-100 d-flex align-items-center gap-3" style={{ transition: 'transform 0.3s', cursor: 'pointer' }} onMouseOver={e => e.currentTarget.style.transform = 'translateY(-5px)'} onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}>
              <div className="bg-danger bg-opacity-10 text-danger rounded-4 d-flex align-items-center justify-content-center" style={{ width: '60px', height: '60px', fontSize: '1.5rem' }}>
                🎁
              </div>
              <div>
                <h6 className="text-secondary fw-bold mb-1" style={{ letterSpacing: '1px' }}>INSCRIPCIÓN DE NIÑOS</h6>
                <h5 className="fw-bold mb-0 text-dark">Conoce los plazos y requisitos</h5>
              </div>
            </div>
          </div>
          
          <div className="col-md-4">
            <div className="bg-white p-4 rounded-4 shadow-sm h-100 d-flex align-items-center gap-3" style={{ transition: 'transform 0.3s', cursor: 'pointer' }} onMouseOver={e => e.currentTarget.style.transform = 'translateY(-5px)'} onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}>
              <div className="bg-danger bg-opacity-10 text-danger rounded-4 d-flex align-items-center justify-content-center" style={{ width: '60px', height: '60px', fontSize: '1.5rem' }}>
                🏢
              </div>
              <div>
                <h6 className="text-secondary fw-bold mb-1" style={{ letterSpacing: '1px' }}>JUNTAS VECINALES</h6>
                <h5 className="fw-bold mb-0 text-dark">Encuentra tu junta más cercana</h5>
              </div>
            </div>
          </div>

          <div className="col-md-4">
            <div className="bg-white p-4 rounded-4 shadow-sm h-100 d-flex align-items-center gap-3" style={{ transition: 'transform 0.3s', cursor: 'pointer' }} onMouseOver={e => e.currentTarget.style.transform = 'translateY(-5px)'} onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}>
              <div className="bg-danger bg-opacity-10 text-danger rounded-4 d-flex align-items-center justify-content-center" style={{ width: '60px', height: '60px', fontSize: '1.5rem' }}>
                🤝
              </div>
              <div>
                <h6 className="text-secondary fw-bold mb-1" style={{ letterSpacing: '1px' }}>VOLUNTARIADO</h6>
                <h5 className="fw-bold mb-0 text-dark">Súmate como ayudante de Santa</h5>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

