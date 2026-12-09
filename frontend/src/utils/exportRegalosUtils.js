/**
 * Utilidades para cálculo de tramos de regalo, resumen de gastos municipales
 * y generación de archivos Excel (.xls) y CSV de beneficiarios.
 */

export const TRAMOS_REGALO = [
  { rango_edad: '0-3', sexo: 'M', label: '0 a 3 años - Masculino (M)' },
  { rango_edad: '0-3', sexo: 'F', label: '0 a 3 años - Femenino (F)' },
  { rango_edad: '4-7', sexo: 'M', label: '4 a 7 años - Masculino (M)' },
  { rango_edad: '4-7', sexo: 'F', label: '4 a 7 años - Femenino (F)' },
  { rango_edad: '8-10', sexo: 'M', label: '8 a 10 años - Masculino (M)' },
  { rango_edad: '8-10', sexo: 'F', label: '8 a 10 años - Femenino (F)' }
];

/**
 * Retorna el rango etario correspondiente según edad (0-3, 4-7, 8-10).
 */
export function getRangoEdad(edadNum) {
  const e = Number(edadNum);
  if (isNaN(e) || e < 0) return '';
  if (e <= 3) return '0-3';
  if (e <= 7) return '4-7';
  return '8-10';
}

/**
 * Busca el tipo de regalo configurado para una combinación de edad, sexo y campaña.
 */
export function findRegaloForNino(tiposRegalo, edad, sexo, campaniaId = null) {
  const rango = getRangoEdad(edad);
  const sexoClean = String(sexo || '').toUpperCase();
  if (!rango || !sexoClean || !Array.isArray(tiposRegalo)) return null;

  if (campaniaId) {
    const exact = tiposRegalo.find(
      r => Number(r.campania) === Number(campaniaId) && r.rango_edad === rango && r.sexo_dirigido === sexoClean
    );
    if (exact) return exact;
  }
  return tiposRegalo.find(
    r => r.rango_edad === rango && r.sexo_dirigido === sexoClean
  ) || null;
}

/**
 * Escapa caracteres especiales HTML para evitar inyección en planillas Excel XML/HTML.
 */
export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Calcula cantidad de niños y gasto total aproximado agrupado por rango de edad y sexo.
 */
export function calcularResumenGastos(beneficiarios = [], tiposRegaloList = []) {
  let totalGasto = 0;
  const categorias = TRAMOS_REGALO.map(tr => {
    const ninosEnTramo = beneficiarios.filter(
      b => (b.rango_edad || getRangoEdad(b.edad)) === tr.rango_edad &&
        String(b.sexo || '').toUpperCase() === tr.sexo
    );
    const regaloConfig = tiposRegaloList.find(
      r => r.rango_edad === tr.rango_edad && r.sexo_dirigido === tr.sexo
    );
    const regaloNombre = ninosEnTramo[0]?.regalo_nombre && ninosEnTramo[0]?.regalo_nombre !== 'Sin regalo asignado'
      ? ninosEnTramo[0].regalo_nombre
      : (regaloConfig?.nombre || 'Sin regalo configurado');
    const precioUnitario = ninosEnTramo[0]?.regalo_precio
      ? Number(ninosEnTramo[0].regalo_precio)
      : (Number(regaloConfig?.precio) || 0);
    const cantidad = ninosEnTramo.length;
    const subtotal = ninosEnTramo.reduce(
      (sum, b) => sum + (b.regalo_precio !== undefined && b.regalo_precio !== null ? Number(b.regalo_precio) : precioUnitario),
      0
    );
    totalGasto += subtotal;

    return {
      ...tr,
      regalo_nombre: regaloNombre,
      precio_unitario: precioUnitario,
      cantidad,
      subtotal
    };
  });

  return {
    categorias,
    totalNinos: beneficiarios.length,
    totalGasto
  };
}

/**
 * Genera el contenido CSV con separador `;` y BOM UTF-8 para Excel.
 */
export function generarNominaCSV(beneficiarios = []) {
  const headers = [
    'Identificacion',
    'Nombre Nino/a',
    'Edad',
    'Rango Edad',
    'Sexo',
    'Regalo Asignado',
    'Precio Juguete ($)',
    'Adulto Responsable',
    'RUT Adulto',
    'Contacto',
    'Lugar / JJVV',
    'Estado'
  ];

  const rows = beneficiarios.map(b => [
    b.identificador || b.rut || '',
    b.nombre || '',
    b.edad ?? '',
    b.rango_edad ? `${b.rango_edad} años` : '',
    b.sexo === 'F' ? 'Femenino' : 'Masculino',
    b.regalo_nombre || 'Sin regalo asignado',
    b.regalo_precio ?? 0,
    b.adulto_nombre || '',
    b.adulto_rut || '',
    b.adulto_contacto || '',
    typeof b.junta_vecinal === 'object' ? (b.junta_vecinal?.nombre || '') : (b.junta_vecinal || ''),
    b.estado_inscripcion || 'REGISTRADO'
  ]);

  return '\uFEFF' + [headers, ...rows]
    .map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';'))
    .join('\n');
}

/**
 * Genera el documento HTML compatible con Excel (.xls) con el resumen presupuestario y nómina.
 */
export function generarExcelRegalosHTML(beneficiarios = [], tiposRegaloList = []) {
  const summaryData = calcularResumenGastos(beneficiarios, tiposRegaloList);

  const resumenRowsHtml = summaryData.categorias.map(cat => `
    <tr>
      <td>${escapeHtml(cat.label)}</td>
      <td><strong>${escapeHtml(cat.regalo_nombre)}</strong></td>
      <td style="text-align:right;">$${Number(cat.precio_unitario).toLocaleString('es-CL')}</td>
      <td style="text-align:center;">${cat.cantidad}</td>
      <td style="text-align:right; font-weight:bold;">$${Number(cat.subtotal).toLocaleString('es-CL')}</td>
    </tr>
  `).join('');

  const rowsHtml = beneficiarios.map(b => {
    const jName = typeof b.junta_vecinal === 'object' ? (b.junta_vecinal?.nombre || '') : (b.junta_vecinal || '');
    const sexoLabel = b.sexo === 'F' ? 'Femenino (F)' : 'Masculino (M)';
    const precioNum = Number(b.regalo_precio) || 0;
    const rango = b.rango_edad || getRangoEdad(b.edad);
    return `
      <tr>
        <td>${escapeHtml(b.identificador || b.rut)}</td>
        <td>${escapeHtml(b.nombre)}</td>
        <td style="text-align:center;">${escapeHtml(b.edad)}</td>
        <td style="text-align:center;">${escapeHtml(rango ? `${rango} años` : '-')}</td>
        <td style="text-align:center;">${escapeHtml(sexoLabel)}</td>
        <td><strong>${escapeHtml(b.regalo_nombre || 'Sin regalo asignado')}</strong></td>
        <td style="text-align:right;">$${precioNum.toLocaleString('es-CL')}</td>
        <td>${escapeHtml(b.adulto_nombre)}</td>
        <td>${escapeHtml(jName)}</td>
        <td style="text-align:center;">${escapeHtml(b.estado_inscripcion || 'REGISTRADO')}</td>
      </tr>
    `;
  }).join('');

  return `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="UTF-8" />
      <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Regalos y Gastos</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
    </head>
    <body>
      <h3>RESUMEN DE GASTOS APROXIMADOS SEGÚN NIÑOS REGISTRADOS</h3>
      <table border="1" style="border-collapse:collapse; font-family:Segoe UI, Arial, sans-serif; font-size:12px; margin-bottom:24px;">
        <thead>
          <tr style="background-color:#991b1b; color:#ffffff; font-weight:bold;">
            <th>Tramo de Edad y Sexo</th>
            <th>Regalo / Juguete Asignado</th>
            <th>Precio Unitario ($)</th>
            <th>Niños Registrados</th>
            <th>Gasto Subtotal Aproximado ($)</th>
          </tr>
        </thead>
        <tbody>
          ${resumenRowsHtml}
        </tbody>
        <tfoot>
          <tr style="background-color:#f3f4f6; font-weight:bold;">
            <td colspan="3" style="text-align:right;">GASTO TOTAL APROXIMADO:</td>
            <td style="text-align:center;">${summaryData.totalNinos}</td>
            <td style="text-align:right;">$${Number(summaryData.totalGasto).toLocaleString('es-CL')}</td>
          </tr>
        </tfoot>
      </table>

      <h3>DETALLE DE REGALOS POR CADA NIÑO/A</h3>
      <table border="1" style="border-collapse:collapse; font-family:Segoe UI, Arial, sans-serif; font-size:12px;">
        <thead>
          <tr style="background-color:#1f2937; color:#ffffff; font-weight:bold;">
            <th>Identificación (RUT / IPE)</th>
            <th>Nombre Niño/a</th>
            <th>Edad</th>
            <th>Tramo Edad</th>
            <th>Sexo</th>
            <th>Regalo Asignado (según Edad y Sexo)</th>
            <th>Precio Juguete ($)</th>
            <th>Adulto Responsable</th>
            <th>Junta Vecinal / Lugar</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
        <tfoot>
          <tr style="background-color:#f3f4f6; font-weight:bold;">
            <td colspan="6" style="text-align:right;">TOTAL PRESUPUESTO REGALOS (${summaryData.totalNinos} niños/as):</td>
            <td style="text-align:right;">$${Number(summaryData.totalGasto).toLocaleString('es-CL')}</td>
            <td colspan="3"></td>
          </tr>
        </tfoot>
      </table>
    </body>
    </html>
  `;
}
