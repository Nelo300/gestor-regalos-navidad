from rest_framework import viewsets
from .models import Campania, JuntaVecinal, AdultoResponsable, Beneficiario, TipoJuguete, Inscripcion
from .serializers import CampaniaSerializer, CampaniaSerializer, JuntaVecinalSerializer, AdultoResponsableSerializer, BeneficiarioSerializer, TipoJugueteSerializer, InscripcionSerializer

class CampaniaViewSet(viewsets.ModelViewSet):
    queryset = Campania.objects.all()
    serializer_class = CampaniaSerializer

class JuntaVecinalViewSet(viewsets.ModelViewSet):
    queryset = JuntaVecinal.objects.all()
    serializer_class = JuntaVecinalSerializer

class AdultoResponsableViewSet(viewsets.ModelViewSet):
    queryset = AdultoResponsable.objects.all()
    serializer_class = AdultoResponsableSerializer

class BeneficiarioViewSet(viewsets.ModelViewSet):
    queryset = Beneficiario.objects.all()
    serializer_class = BeneficiarioSerializer

class TipoJugueteViewSet(viewsets.ModelViewSet):
    queryset = TipoJuguete.objects.all()
    serializer_class = TipoJugueteSerializer

class InscripcionViewSet(viewsets.ModelViewSet):
    queryset = Inscripcion.objects.all()
    serializer_class = InscripcionSerializer