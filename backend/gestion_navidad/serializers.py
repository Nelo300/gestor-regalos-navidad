from rest_framework import serializers
from .models import Campania, JuntaVecinal, AdultoResponsable, Beneficiario, TipoJuguete, Inscripcion

class CampaniaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Campania
        fields = '__all__'

class JuntaVecinalSerializer(serializers.ModelSerializer):
    class Meta:
        model = JuntaVecinal
        fields = '__all__'

class AdultoResponsableSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdultoResponsable
        fields = '__all__'

class BeneficiarioSerializer(serializers.ModelSerializer):
    class Meta:
        model = Beneficiario
        fields = '__all__'

class TipoJugueteSerializer(serializers.ModelSerializer):
    class Meta:
        model = TipoJuguete
        fields = '__all__'

class InscripcionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Inscripcion
        fields = '__all__'