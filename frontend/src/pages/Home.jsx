import React from 'react';
import Hero from '../components/Hero';
import SearchBox from '../components/SearchBox';
import NosotrosGallery from '../components/NosotrosGallery';

export default function Home() {
  return (
    <>
      <Hero />
      
      {/* Info Bar */}
      <div className="bg-dark text-white text-center py-3 fs-6">
        Bienvenidos al portal oficial de la Municipalidad San Joaquín - Todo sobre nuestras actividades y campañas solidarias.
      </div>
      
      <SearchBox />
      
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
