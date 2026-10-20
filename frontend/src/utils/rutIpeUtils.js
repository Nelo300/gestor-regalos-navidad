/**
 * Utilidades para validación y formateo de RUT chileno e IPE (Identificador Provisorio Escolar),
 * y parseo del código QR ubicado al reverso de la Cédula de Identidad chilena.
 */

/**
 * Limpia un RUT eliminando puntos, guiones y espacios.
 */
export function cleanRut(rut) {
  if (!rut) return '';
  return rut.toString().replace(/[^0-9kK]/g, '').toUpperCase();
}

/**
 * Valida un RUT chileno mediante el algoritmo Módulo 11.
 */
export function validateRut(rut) {
  const clean = cleanRut(rut);
  if (clean.length < 8 || clean.length > 9) return false;

  const cuerpo = clean.slice(0, -1);
  const dv = clean.slice(-1);

  // Calcular dígito verificador esperado
  let suma = 0;
  let multiplo = 2;

  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += multiplo * parseInt(cuerpo.charAt(i), 10);
    multiplo = multiplo < 7 ? multiplo + 1 : 2;
  }

  const dvEsperadoNum = 11 - (suma % 11);
  let dvEsperado = '';
  if (dvEsperadoNum === 11) dvEsperado = '0';
  else if (dvEsperadoNum === 10) dvEsperado = 'K';
  else dvEsperado = dvEsperadoNum.toString();

  return dv === dvEsperado;
}

/**
 * Calcula y retorna el dígito verificador esperado para un cuerpo de RUT dado.
 */
export function getExpectedDv(rut) {
  const clean = cleanRut(rut);
  if (!clean || clean.length < 7) return null;
  const cuerpo = clean.length >= 8 ? clean.slice(0, -1) : clean;
  let suma = 0;
  let multiplo = 2;

  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += multiplo * parseInt(cuerpo.charAt(i), 10);
    multiplo = multiplo < 7 ? multiplo + 1 : 2;
  }

  const dvEsperadoNum = 11 - (suma % 11);
  if (dvEsperadoNum === 11) return '0';
  if (dvEsperadoNum === 10) return 'K';
  return dvEsperadoNum.toString();
}

/**
 * Formatea un RUT como XX.XXX.XXX-Y
 */
export function formatRut(rut) {
  const clean = cleanRut(rut);
  if (!clean) return '';
  const cuerpo = clean.slice(0, -1);
  const dv = clean.slice(-1);
  if (!cuerpo) return dv;

  let formatted = '';
  let count = 0;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    formatted = cuerpo.charAt(i) + formatted;
    count++;
    if (count % 3 === 0 && i > 0) {
      formatted = '.' + formatted;
    }
  }

  return `${formatted}-${dv}`;
}

/**
 * Valida un Identificador Provisorio Escolar (IPE) otorgado por el MINEDUC.
 * Los IPE habitualmente constan de 8 a 12 caracteres alfanuméricos/numéricos,
 * comúnmente iniciando en series 100.xxx.xxx o prefijo IPE-.
 */
export function validateIpe(ipe) {
  if (!ipe) return false;
  const clean = ipe.toString().trim().toUpperCase().replace(/[\s.-]/g, '');
  // Un IPE válido tiene al menos 6 y hasta 15 caracteres alfanuméricos
  if (clean.length < 6 || clean.length > 15) return false;
  return /^[A-Z0-9]+$/.test(clean);
}

/**
 * Formatea un IPE para visualización legible.
 */
export function formatIpe(ipe) {
  if (!ipe) return '';
  const clean = ipe.toString().trim().toUpperCase();
  if (clean.startsWith('IPE-')) return clean;
  // Si es puramente numérico y parece RUT de serie 100 millones, formatear estéticamente
  const numsOnly = clean.replace(/[^0-9kK]/g, '');
  if (numsOnly.length >= 8 && numsOnly.length <= 10) {
    const cuerpo = numsOnly.slice(0, -1);
    const dv = numsOnly.slice(-1);
    let formatted = '';
    let count = 0;
    for (let i = cuerpo.length - 1; i >= 0; i--) {
      formatted = cuerpo.charAt(i) + formatted;
      count++;
      if (count % 3 === 0 && i > 0) {
        formatted = '.' + formatted;
      }
    }
    return `${formatted}-${dv}`;
  }
  return clean;
}

/**
 * Parsea el contenido de un código QR del reverso de la Cédula de Identidad chilena.
 * El QR típicamente contiene una URL del Servicio de Registro Civil e Identificación (SIDIV):
 * Ejemplos habituales:
 * - https://portal.sidiv.registrocivil.cl/docstatus?RUN=15678901-2&type=CEDULA&serial=A12345678
 * - https://portal.sidiv.registrocivil.cl/docstatus?RUN=156789012&type=CEDULA...
 * - O texto estructurado con RUN=..., RUT=..., o RUN plano.
 */
export function parseChileanCedulaQR(qrText) {
  if (!qrText || typeof qrText !== 'string') {
    return { isValid: false, error: 'Código QR vacío o no legible.' };
  }

  const text = qrText.trim();

  try {
    // Caso 0: Es un JSON estructurado con datos del carnet
    if (text.startsWith('{') && text.endsWith('}')) {
      try {
        const json = JSON.parse(text);
        const rutCandidate = json.run || json.RUN || json.rut || json.RUT;
        if (rutCandidate) {
          return {
            isValid: true,
            rut: formatRut(rutCandidate),
            rawRut: cleanRut(rutCandidate),
            serial: json.serial || json.serie || '',
            type: json.type || 'CEDULA',
            nombre: json.nombre || json.name || json.titular || '',
            contacto: json.contacto || json.telefono || json.phone || '',
            sourceUrl: text
          };
        }
      } catch {
        // Continuar con los demás formatos
      }
    }

    // Caso 1: Es una URL de SIDIV o similar
    if (text.startsWith('http://') || text.startsWith('https://')) {
      const url = new URL(text);
      const params = url.searchParams;

      // Buscar parámetro RUN o rut
      const runParam = params.get('RUN') || params.get('run') || params.get('rut') || params.get('RUT');
      const serialParam = params.get('serial') || params.get('SERIAL') || params.get('serie') || '';
      const typeParam = params.get('type') || params.get('TYPE') || 'CEDULA';
      const nameParam = params.get('name') || params.get('nombre') || params.get('NOMBRE') || params.get('titular') || '';
      const phoneParam = params.get('phone') || params.get('telefono') || params.get('contacto') || '';

      if (runParam) {
        const formatted = formatRut(runParam);
        return {
          isValid: true,
          rut: formatted,
          rawRut: cleanRut(runParam),
          serial: serialParam,
          type: typeParam,
          nombre: nameParam ? decodeURIComponent(nameParam) : '',
          contacto: phoneParam ? decodeURIComponent(phoneParam) : '',
          sourceUrl: text
        };
      }
    }

    // Caso 2: Parámetros clave=valor en texto plano (ej. "RUN=15678901-2&serial=12345&nombre=Maria Perez")
    const runMatch = text.match(/(?:RUN|RUT|run|rut)\s*[:=]\s*([0-9kK.-]{7,12})/i);
    if (runMatch && runMatch[1]) {
      const raw = runMatch[1];
      const serialMatch = text.match(/(?:serial|serie)\s*[:=]\s*([A-Za-z0-9]+)/i);
      const nameMatch = text.match(/(?:name|nombre|titular)\s*[:=]\s*([^&;\n]+)/i);
      const phoneMatch = text.match(/(?:phone|telefono|contacto)\s*[:=]\s*([^&;\n]+)/i);
      return {
        isValid: true,
        rut: formatRut(raw),
        rawRut: cleanRut(raw),
        serial: serialMatch ? serialMatch[1] : '',
        type: 'CEDULA',
        nombre: nameMatch ? decodeURIComponent(nameMatch[1].trim()) : '',
        contacto: phoneMatch ? decodeURIComponent(phoneMatch[1].trim()) : '',
        sourceUrl: text
      };
    }

    // Caso 3: Es directamente un RUT chileno
    const directClean = cleanRut(text);
    if (directClean.length >= 8 && directClean.length <= 9 && validateRut(directClean)) {
      return {
        isValid: true,
        rut: formatRut(directClean),
        rawRut: directClean,
        serial: '',
        type: 'CEDULA',
        sourceUrl: text
      };
    }

    return {
      isValid: false,
      error: 'El código QR no corresponde a una Cédula de Identidad chilena válida.'
    };
  } catch (err) {
    return {
      isValid: false,
      error: 'Error al interpretar el código QR: ' + err.message
    };
  }
}
