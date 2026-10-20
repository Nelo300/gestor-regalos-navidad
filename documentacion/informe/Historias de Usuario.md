# HISTORIAS DE USUARIO

ID: HU-01 | Título: Creación de nueva campaña | Prioridad: Must 
Enunciado: 
Como Administrador, quiero crear una nueva campaña de juguetes, para permitir las inscripciones de niños de este año. 
Criterios de Aceptación: 
Escenario 1 (Creación exitosa): Dado que el administrador ha iniciado sesión con rol autorizado, cuando pulsa el apartado de nueva campaña, entonces el sistema crea una nueva campaña, habilitando a los encargados para subir inscripciones.
Escenario 2 (Campaña ya existente): Dado que ya existe una campaña abierta para este año, cuando pulsa el apartado de nueva campaña, el sistema bloquea la acción y muestra una alerta: "Ya hay una campaña en curso para este año". 

ID: HU-02 | Título: Inscripción de Beneficiario | Prioridad: Must 
Enunciado:
Como encargado de junta vecinal, quiero inscribir a un niño en el sistema mediante el escaneo del código QR del carnet del adulto responsable o ingreso manual, permitiendo RUT o IPE para el niño, para que este reciba su regalo a final de año. 
Criterios de Aceptación: 
Escenario 1 (Inscripción exitosa con escaneo QR de adulto y RUT/IPE de niño): Dado que el encargado ha iniciado sesión y el adulto representante presenta su cédula de identidad, cuando el encargado escanea el código QR del reverso del carnet del adulto responsable (o selecciona ingresar datos manualmente) e ingresa el RUT o IPE del niño/a junto a su nombre y edad válida, entonces el sistema registrará la inscripción exitosamente. 
Escenario 2 (Datos inválidos): Dado que el RUT o IPE proporcionado no es válido o el niño no pertenece a los rangos de edad adecuados (0 a 15 años), cuando el encargado intente avanzar, entonces el sistema bloquea la acción y muestra una alerta: "Los datos ingresados no son válidos". 
Escenario 3 (Inscripción duplicada): Dado que el niño (por RUT o IPE) ya fue inscrito con anterioridad en la campaña activa, cuando el encargado ingrese los datos, entonces el sistema bloquea la acción y muestra una alerta: "Este niño ya fue inscrito" junto a la información de inscripción. 

ID: HU-03 | Título: Selección de regalos | Prioridad: Must 
Enunciado: 
Como Administrador quiero seleccionar los tipos de regalos que serán entregados, para evaluar costes y cantidades necesarias. 
Criterios de Aceptación:
Escenario 1 (selección exitosa): Dado que el administrador ha iniciado sesión con rol autorizado, cuando ingrese la información de hasta 6 tipos de regalo (para cada rango de edad y sexo), entonces el sistema registrará la información y calculará la cantidad necesaria de cada tipo de regalo y los costes asociados. 
Escenario 2 (selección de menos de 6 tipos de juguete): Dado que el administrador planea entregar 1 tipo de regalo a dos o más rango de edad o sexo, cuando ingrese la información de los tipos de regalo, entonces el sistema muestra una alerta: "No se ha ingresado un tipo de regalo para cada rango de edad / sexo, ¿Quieres continuar?", dándole al administrador la opción de asignar un mismo tipo de regalo a varios rangos de edad o sexo. 

ID: HU-04 | Título: Descarga de datos | Prioridad: Must 
Enunciado: 
Como Administrador, quiero descargar los datos del sistema, para poder presentarlos a la contraloría. 
Criterios de Aceptación: 
Dado que el administrador ha iniciado sesión con rol autorizado, cuando solicite en la interfaz la descarga de los datos, entonces el sistema guarda en el dispositivo del administrador todos los datos disponibles en formato .xlsx. 

ID: HU-05 | Título: Ingreso de datos manuales | Prioridad: Could 
Enunciado: 
Como Administrador, quiero ingresar datos que hayan sido recopilados manualmente, para no perder efectividad en caso de fallas del sistema o la red. 
Criterios de Aceptación: 
Escenario 1 (Ingreso exitoso): Dado que el administrador, ha iniciado sesión con rol autorizado, cuando ingrese un archivo en formato .xlsx al sistema, entonces el sistema almacena las inscripciones luego de realizar las validaciones correspondientes. 
Escenario 2 (Datos inválidos): Dado que en algunas de las inscripciones ingresadas los RUT proporcionados no son válidos o el niño no pertenece a los rangos de edad adecuados, cuando el encargado ingrese los datos, entonces el sistema bloquea el registro de esas inscripciones y muestra una alerta: "Algunas inscripciones ingresadas no son válidas", mostrando la información de las inscripciones invalidas. 
Escenario 3 (Inscripción duplicada): Dado que en algunas de las inscripciones ingresadas el niño ya fué inscrito con anterioridad, cuando el encargado ingrese los datos, entonces el sistema bloquea el registro de esas inscripciones y muestra una alerta: "Algunas inscripciones corresponden a niños ya inscritos" junto a la fecha de inscripción y el nombre del adulto responsable de cada inscripción duplicada. 

ID: HU-06 | Título: Consulta de información de inscripciones | Prioridad: Must 
Enunciado: 
Como Administrador, quiero consultar la información sobre las inscripciones para tomar decisiones acordes. 
Criterios de Aceptación: 
Dado que el administrador ha iniciado sesión con rol autorizado, cuando selecciona una campaña en la interfaz, entonces el sistema mostrará información sobre las inscripciones.

ID: HU-07 | Título: Consulta de información de regalos | Prioridad: Should
Enunciado:
Como Administrador, quiero consultar la información sobre los regalos seleccionados para la campaña actual, para tomar decisiones acordes.
Criterios de Aceptación:
Dado que el administrador ha iniciado sesión con rol autorizado y los regalos fueron seleccionados, cuando el administrador selecciona una campaña en la interfaz, entonces el sistema mostrará información sobre regalos seleccionados y costes. 

ID: HU-08 | Título: Consulta de información de entregas de regalos | Prioridad: Must
Enunciado:
Como Administrador, quiero consultar la información sobre las entregas de regalos de la campaña actual para tomar decisiones acordes.
Criterios de Aceptación
Dado que el administrador ha iniciado sesión con rol autorizado y la entrega de regalos ha iniciado, cuando el administrador selecciona una campaña en la interfaz, entonces el sistema mostrará información sobre la entrega de regalos.

ID: HU-09 | Título: Entrega de juguetes | Prioridad: Must 
Enunciado: 
Como encargado de junta vecinal, quiero registrar la entrega de un regalo, para rendir cuentas de la cantidad de entregas exitosas. 
Criterios de Aceptación: 
Dado que el representante se presentó y validó su identidad, cuando el encargado de la junta de vecinos realice la entrega del regalo correspondiente, entonces el sistema registrará la entrega e impedirá que otro regalo sea entregado a ese mismo niño.

ID: HU-10 | Título: Finalización de la campaña | Prioridad: Must 
Enunciado: 
Como Administrador, quiero finalizar la campaña del año actual, para obtener resultados finales e impedir nuevas entregas de juguetes. 
Criterios de Aceptación:  
Dado que se acerca el fin del ciclo de entregas de juguetes este año, cuando el administrador indica en la interfaz del sistema que quiere finalizar la campaña, entonces el sistema cierra todas las nuevas operaciones (inscripciones y entregas) y calcula resultados finales de la campaña, por último, permite el inicio de una nueva campaña. 

ID: HU-11 | Título: Registro de Encargado | Prioridad: Should
Enunciado: Como Administrador, quiero registrar encargados de juntas vecinales en el sistema, para que estos puedan realizar las inscripciones de beneficiarios
Criterios de Aceptación: Dado que el Administrador ingresó los datos del Encargado JJVV en el sistema, cuando el dueño de la cuenta creada acceda por primera vez, entonces el sistema le pedirá un cambio de contraseña para concretar la creación definitiva de la cuenta.

ID: HU-12 | Título: Verificación de Inscripción | Prioridad: Could
Enunciado: Como usuario autenticado, quiero consultar el estado de inscripción de un beneficiario, para verificar sin tener que repetir la inscripción.
Criterios de aceptación: Dado que el usuario ha iniciado sesión con rol autorizado, cuando el usuario ingrese el RUT y nombre del beneficiario que desea consultar, entonces el sistema mostrará si el beneficiario está inscrito.

ID: HU-13 | Título: Cierre de inscripciones | Prioridad: Should
Enunciado: Como administrador, quiero cerrar las inscripciones para obtener la cantidad final de regalos que deben comprarse.
Criterios de aceptación: Dado que el administrador ha iniciado sesion con rol autorizado, cuando el administrador presione el boton de cerrar inscripciones y confirme, entonces el sistema dejará de aceptar inscripciones de cuaqluier fuente.

ID: HU-14 | Título: Estimación de regalos | Prioridad: Could
Enunciado: Como administrador, quiero poder estimar la cantidad de regalos que será necesario comprar para tomar desiciones acordes.
Criterios de aceptación: Dado que el administrador ha iniciado sesión con rol autorizado y las inscripciones hayan iniciado, cuando el administrador selecciona una campaña en la interfaz, entonces el sistema mostrará estimaciones de inscripciones, cantidad de regalos por tipo y costes para la campaña actual.

ID: HU-15 | Título: Inscripción de beneficiario con datos del tutor manuales | Prioridad: Could
Enunciado: 
Como encargado de junta vecinal, quiero inscribir manualmente a un niño en el sistema, para que reciba su regalo a final de año. De manera opcional, el encargado puede anotar los datos del carnet del adulto responsable de manera manual.
Criterios de Aceptación:
Escenario 1 (Inscripción exitosa): Dado que el encargado ha iniciado sesión y el adulto representante de un niño ha solicitado su inscripción, cuando el encargado ingrese manualmente los datos del niño y del tutor, entonces el sistema registrará la inscripción.
Escenario 2 (Datos inválidos): Dado que los RUT proporcionados no son válidos o el niño no pertenece a los rangos de edad adecuados, cuando el encargado ingrese los datos, entonces el sistema bloquea la acción y muestra una alerta: "Los datos ingresados no son válidos".