from django.db import models
from django.contrib.auth.models import User

class Campania(models.Model):
    nombre = models.CharField(max_length=150, default="Campaña Navideña San Joaquín")
    anio = models.IntegerField(unique=True, verbose_name="Año de la Campaña")
    observaciones = models.TextField(blank=True, null=True)
    activa = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.nombre} {self.anio}"

class JuntaVecinal(models.Model):
    # Relacionado con los usuarios encargados (RF-02)
    nombre = models.CharField(max_length=150)
    territorio = models.CharField(max_length=100)
    encargado = models.OneToOneField(User, on_delete=models.SET_NULL, null=True, blank=True)

    def __str__(self):
        return self.nombre

class AdultoResponsable(models.Model):
    # RF-05: Datos del representante
    rut = models.CharField(max_length=12, unique=True)
    nombre = models.CharField(max_length=200)
    contacto = models.CharField(max_length=100, blank=True, null=True)

    def __str__(self):
        return f"{self.nombre} ({self.rut})"

class Beneficiario(models.Model):
    SEXO_CHOICES = [
        ('M', 'Masculino'),
        ('F', 'Femenino'),
    ]
    # RF-05: Datos del niño
    rut = models.CharField(max_length=12, unique=True)
    nombre = models.CharField(max_length=200)
    edad = models.IntegerField()
    sexo = models.CharField(max_length=1, choices=SEXO_CHOICES)
    
    junta_vecinal = models.ForeignKey(JuntaVecinal, on_delete=models.CASCADE, related_name='ninos')
    adulto_responsable = models.ForeignKey(AdultoResponsable, on_delete=models.CASCADE, related_name='ninos_a_cargo')

    def __str__(self):
        return f"{self.nombre} - {self.rut}"

class TipoJuguete(models.Model):
    RANGO_EDAD_CHOICES = [
        ('0-3', '0 a 3 años'),
        ('4-7', '4 a 7 años'),
        ('8-10', '8 a 10 años'),
    ]
    SEXO_DIRIGIDO_CHOICES = [
        ('M', 'Masculino'),
        ('F', 'Femenino'),
        
    ]
    
    campania = models.ForeignKey('Campania', on_delete=models.CASCADE, related_name='juguetes')
    nombre = models.CharField(max_length=200)
    precio = models.DecimalField(max_digits=10, decimal_places=0) # Cambiado a 0 decimales (pesos chilenos)
    rango_edad = models.CharField(max_length=10, choices=RANGO_EDAD_CHOICES)
    sexo = models.CharField(max_length=1, choices=SEXO_DIRIGIDO_CHOICES)

    def __str__(self):
        return f"{self.nombre} ({self.rango_edad} años - {self.get_sexo_display()})"

class Inscripcion(models.Model):
    # HU-02 e Inscripciones
    campania = models.ForeignKey(Campania, on_delete=models.CASCADE, related_name='inscripciones')
    beneficiario = models.ForeignKey(Beneficiario, on_delete=models.CASCADE, related_name='historial_inscripciones')
    fecha_inscripcion = models.DateTimeField(auto_now_add=True)
    
    # HU-06 y RF-15: Registro de la entrega
    juguete_asignado = models.ForeignKey(TipoJuguete, on_delete=models.SET_NULL, null=True, blank=True)
    entregado = models.BooleanField(default=False)
    fecha_hora_entrega = models.DateTimeField(null=True, blank=True)

    class Meta:
        # HU-02 Escenario 3: Previene que un mismo niño sea inscrito dos veces en la misma campaña
        unique_together = ('campania', 'beneficiario')

    def __str__(self):
        return f"Inscripción {self.beneficiario.nombre} - {self.campania.anio}"