from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    CampaniaViewSet, JuntaVecinalViewSet, AdultoResponsableViewSet,
    BeneficiarioViewSet, TipoJugueteViewSet, InscripcionViewSet
)

# Creamos el router que organizará las URLs
router = DefaultRouter()
router.register(r'campanias', CampaniaViewSet)
router.register(r'juntas-vecinales', JuntaVecinalViewSet)
router.register(r'adultos-responsables', AdultoResponsableViewSet)
router.register(r'beneficiarios', BeneficiarioViewSet)
router.register(r'tipos-juguetes', TipoJugueteViewSet)
router.register(r'inscripciones', InscripcionViewSet)

urlpatterns = [
    # Incluimos las rutas autogeneradas
    path('', include(router.urls)),
]