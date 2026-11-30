import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';
import QRScannerAdulto from './QRScannerAdulto';

export default function TablaBeneficiarios({ filterAdultsOnly = false, onlyCurrentJJVV = false }) {
  const { profile } = useAuth();
  const [beneficiarios, setBeneficiarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSector, setSelectedSector] = useState('ALL');
  const [showSectorModal, setShowSectorModal] = useState(false);
  const [juntasList, setJuntasList] = useState([]);
  const [selectedAdultModal, setSelectedAdultModal] = useState(null);
  const [showResumenGastos, setShowResumenGastos] = useState(true);
  const [tiposRegaloList, setTiposRegaloList] = useState([]);
  const [dbConnected, setDbConnected] = useState(true);

  // Búsqueda manual (no en tiempo real)
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [actionMsg, setActionMsg] = useState({ type: '', text: '' });

  // Modales para resolver inscripción duplicada (POR_CONFIRMAR) y registrar entrega
  const [rejectModalItem, setRejectModalItem] = useState(null);
  const [motivoRechazo, setMotivoRechazo] = useState('');
  const [entregaModalItem, setEntregaModalItem] = useState(null);
  const [entregaStep, setEntregaStep] = useState(1); // 1: elegir tipo de retiro (Normal vs Subsidiario), 2: escanear QR y confirmar
  const [entregaForm, setEntregaForm] = useState({
    recibio_encargado: false,
    observaciones: '',
    qrScanned: null,
    qrError: ''
  });
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchBeneficiarios();
    fetchJuntas();
  }, []);

  const fetchJuntas = async () => {
    try {
      const { data, error } = await supabase
        .from('lugar_inscripcion')
        .select('*')
        .order('id', { ascending: true });

      if (!error && data) {
        const fetchedNames = data.map(j => j.nombre).filter(Boolean);
        setJuntasList(Array.from(new Set(fetchedNames)));
      }
    } catch (err) {
      console.error("Error al cargar sectores desde Supabase:", err);
    }
  };

  useEffect(() => {
    if (beneficiarios.length > 0) {
      const bJuntas = beneficiarios
        .map(b => (typeof b.junta_vecinal === 'object' ? b.junta_vecinal?.nombre : b.junta_vecinal))
        .filter(Boolean);
      if (bJuntas.length > 0) {
        setJuntasList(prev => Array.from(new Set([...prev, ...bJuntas])));
      }
    }
  }, [beneficiarios]);

  const fetchBeneficiarios = async () => {
    setLoading(true);
    try {
      const [resInscripciones, resAdultos, resRegalos] = await Promise.all([
        supabase
          .from('inscripcion')
          .select(`
            *,
            beneficiario (*, persona (*)),
            lugar_inscripcion (*),
            perfil_usuario (*, lugar_inscripcion (*)),
            campania (*)
          `)
          .neq('estado', 'CANCELADA')
          .order('id', { ascending: false }),
        supabase
          .from('adulto_responsable')
          .select('*, persona (*)'),
        supabase
          .from('tipo_regalo')
          .select('*')
      ]);

      if (resInscripciones.error) {
        console.warn("Error consultando inscripciones:", resInscripciones.error);
        setDbConnected(false);
        setBeneficiarios([]);
        return;
      }

      setDbConnected(true);

      const tiposRegalo = resRegalos.data || [];
      setTiposRegaloList(tiposRegalo);
      const getRangoEdad = (edadNum) => {
        const e = Number(edadNum);
        if (isNaN(e) || e < 0) return '';
        if (e <= 3) return '0-3';
        if (e <= 7) return '4-7';
        return '8-10';
      };

      const findRegaloForNino = (edad, sexo, campaniaId = null) => {
        const rango = getRangoEdad(edad);
        const sexoClean = String(sexo || '').toUpperCase();
        if (!rango || !sexoClean) return null;

        if (campaniaId) {
          const exact = tiposRegalo.find(
            r => Number(r.campania) === Number(campaniaId) && r.rango_edad === rango && r.sexo_dirigido === sexoClean
          );
          if (exact) return exact;
        }
        return tiposRegalo.find(
          r => r.rango_edad === rango && r.sexo_dirigido === sexoClean
        ) || null;
      };

      const adultosMap = new Map();
      (resAdultos.data || []).forEach(ad => {
        adultosMap.set(ad.id, {
          id: ad.id,
          rut: ad.persona?.identificacion || 'Sin RUT',
          nombre: ad.persona?.nombre || 'Sin Nombre',
          contacto: ad.contacto || 'Sin contacto'
        });
      });

      const mappedRecords = [];

      // Mapear desde inscripciones activas usando el lugar de la inscripción o el lugar del encargado que la registró
      (resInscripciones.data || []).forEach(insc => {
        const ben = insc.beneficiario;
        if (!ben) return;

        const ident = ben.persona?.identificacion || '';
        const nombreNino = ben.persona?.nombre || '';
        const adulto = adultosMap.get(insc.adulto_responsable_id);
        const lugarObj = insc.lugar_inscripcion || insc.perfil_usuario?.lugar_inscripcion;
        const lugarNombre = lugarObj?.nombre || 'Sin Sector';
        const lugarId = insc.lugar_inscripcion_id || lugarObj?.id || insc.perfil_usuario?.lugar_inscripcion;
        const regaloMatch = findRegaloForNino(ben.edad, ben.sexo, insc.campania_id);

        mappedRecords.push({
          id: insc.id,
          inscripcion_id: insc.id,
          beneficiario_id: ben.id,
          campania_id: insc.campania_id,
          rut: ident,
          identificador: ident,
          nombre: nombreNino,
          edad: ben.edad,
          rango_edad: getRangoEdad(ben.edad),
          sexo: ben.sexo,
          regalo_nombre: regaloMatch?.nombre || 'Sin regalo asignado',
          regalo_precio: regaloMatch?.precio ?? 0,
          estado_inscripcion: insc.estado,
          campania_estado: insc.campania?.estado || '',
          observaciones: insc.observaciones || '',
          junta_vecinal: lugarNombre,
          lugar_inscripcion_id: lugarId,
          adulto_nombre: adulto?.nombre || 'Tutor Responsable',
          adulto_rut: adulto?.rut || 'Sin RUT',
          adulto_contacto: adulto?.contacto || 'Sin contacto',
          fecha_inscripcion: insc.fecha_inscripcion,
          fecha_hora_entrega: insc.fecha_hora_entrega
        });
      });

      setBeneficiarios(mappedRecords);
    } catch (err) {
      console.error("Error al cargar beneficiarios desde Supabase:", err);
      setDbConnected(false);
      setBeneficiarios([]);
    } finally {
      setLoading(false);
    }
  };


  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setActiveSearch(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setActiveSearch('');
  };

  // Resolver inscripción duplicada (CONFIRMADA / CANCELADA) invocando RPC resolver_inscripcion
  const handleResolverInscripcion = async (inscripcionId, resultado, motivo = null) => {
    setActionLoading(true);
    setActionMsg({ type: '', text: '' });
    try {
      const { error } = await supabase.rpc('resolver_inscripcion', {
        p_inscripcion_id: Number(inscripcionId),
        p_resultado: resultado,
        p_motivo: motivo
      });

      if (error) {
        setActionMsg({
          type: 'danger',
          text: (error.code === '42501' || error.code === '28000') ? 'No tienes permisos.' : (error.message || 'No se pudo resolver la inscripción.')
        });
        return;
      }

      setRejectModalItem(null);
      setMotivoRechazo('');
      await fetchBeneficiarios();
      setActionMsg({
        type: 'success',
        text: resultado === 'CONFIRMADA'
          ? 'Inscripción confirmada exitosamente.'
          : 'Inscripción rechazada y cancelada.'
      });
    } catch (err) {
      setActionMsg({ type: 'danger', text: err.message || 'Error al resolver la inscripción.' });
    } finally {
      setActionLoading(false);
    }
  };

  // Seleccionar tipo de retiro (Paso 1 -> Paso 2)
  const handleSelectTipoRetiro = (esSubsidiario) => {
    setEntregaForm({
      recibio_encargado: esSubsidiario,
      observaciones: '',
      qrScanned: null,
      qrError: ''
    });
    setEntregaStep(2);
  };

  // Callback al escanear QR en el Paso 2 de Entrega
  const handleEntregaQRScan = (parsedData) => {
    if (!entregaModalItem) return;

    const cleanScanned = (parsedData.rut || '').replace(/[^0-9kK]/g, '').toUpperCase();
    const cleanExpected = (entregaModalItem.adulto_rut || '').replace(/[^0-9kK]/g, '').toUpperCase();

    // Si es retiro normal y el adulto tiene un RUT válido registrado, verificar coincidencia
    if (!entregaForm.recibio_encargado && cleanExpected && cleanExpected !== 'SINRUT') {
      if (cleanScanned !== cleanExpected) {
        setEntregaForm(prev => ({
          ...prev,
          qrScanned: null,
          qrError: `El carnet escaneado (${parsedData.rut}) no coincide con el Adulto Responsable inscrito (${entregaModalItem.adulto_rut}). Si retira un tercero o encargado, vuelve atrás y elige "Retiro Subsidiario".`
        }));
        return;
      }
    }

    setEntregaForm(prev => ({
      ...prev,
      qrScanned: parsedData,
      qrError: ''
    }));
  };

  // Registrar entrega de regalo invocando RPC registrar_entrega
  const handleRegistrarEntrega = async (e) => {
    e.preventDefault();
    if (!entregaModalItem) return;

    if (!entregaForm.qrScanned) {
      setEntregaForm(prev => ({
        ...prev,
        qrError: 'Debes escanear obligatoriamente el código QR de la cédula de identidad antes de confirmar la entrega.'
      }));
      return;
    }

    setActionLoading(true);
    setActionMsg({ type: '', text: '' });

    try {
      const qrNote = `[QR Verificado RUT: ${entregaForm.qrScanned.rut}${entregaForm.qrScanned.serial ? ` Serie: ${entregaForm.qrScanned.serial}` : ''}]`;
      const userObs = (entregaForm.observaciones || '').trim();
      const finalObs = entregaForm.recibio_encargado
        ? `${userObs} ${qrNote}`.trim()
        : (userObs ? `${userObs} ${qrNote}` : qrNote);

      const payload = {
        id_inscripcion: String(entregaModalItem.inscripcion_id),
        recibio_encargado: Boolean(entregaForm.recibio_encargado),
        observaciones: finalObs,
        ...(entregaModalItem.lugar_inscripcion_id ? { lugar_entrega_id: String(entregaModalItem.lugar_inscripcion_id) } : {})
      };

      const { data, error } = await supabase.rpc('registrar_entrega', {
        p_payload: payload
      });

      if (error) {
        setEntregaForm(prev => ({
          ...prev,
          qrError: (error.code === '42501' || error.code === '28000') ? 'No tienes permisos.' : (error.message || 'No se pudo registrar la entrega.')
        }));
        return;
      }

      if (data && data.ok === false) {
        setEntregaForm(prev => ({
          ...prev,
          qrError: data.mensaje || 'No se pudo registrar la entrega.'
        }));
        return;
      }

      setEntregaModalItem(null);
      setEntregaStep(1);
      setEntregaForm({ recibio_encargado: false, observaciones: '', qrScanned: null, qrError: '' });
      await fetchBeneficiarios();
      setActionMsg({ type: 'success', text: data?.mensaje || 'Entrega de regalo registrada correctamente.' });
    } catch (err) {
      setEntregaForm(prev => ({
        ...prev,
        qrError: err.message || 'Error al registrar la entrega.'
      }));
    } finally {
      setActionLoading(false);
    }
  };

  // Exportar nómina actual a CSV (compatible con Excel)
  const handleExportCSV = () => {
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
    const rows = filtered.map(b => [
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

    const csvContent = '\uFEFF' + [headers, ...rows]
      .map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';'))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `nomina_beneficiarios_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Exportar Excel (.xls) detallando el resumen de gastos aproximados y los regalos por cada niño según su sexo y edad
  const handleExportRegalosExcel = () => {
    const escapeHtml = (str) =>
      String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const summaryData = getResumenGastos();

    const resumenRowsHtml = summaryData.categorias.map(cat => `
      <tr>
        <td>${escapeHtml(cat.label)}</td>
        <td><strong>${escapeHtml(cat.regalo_nombre)}</strong></td>
        <td style="text-align:right;">$${Number(cat.precio_unitario).toLocaleString('es-CL')}</td>
        <td style="text-align:center;">${cat.cantidad}</td>
        <td style="text-align:right; font-weight:bold;">$${Number(cat.subtotal).toLocaleString('es-CL')}</td>
      </tr>
    `).join('');

    const rowsHtml = filtered.map(b => {
      const jName = typeof b.junta_vecinal === 'object' ? (b.junta_vecinal?.nombre || '') : (b.junta_vecinal || '');
      const sexoLabel = b.sexo === 'F' ? 'Femenino (F)' : 'Masculino (M)';
      const precioNum = Number(b.regalo_precio) || 0;
      return `
        <tr>
          <td>${escapeHtml(b.identificador || b.rut)}</td>
          <td>${escapeHtml(b.nombre)}</td>
          <td style="text-align:center;">${escapeHtml(b.edad)}</td>
          <td style="text-align:center;">${escapeHtml(b.rango_edad ? `${b.rango_edad} años` : '-')}</td>
          <td style="text-align:center;">${escapeHtml(sexoLabel)}</td>
          <td><strong>${escapeHtml(b.regalo_nombre || 'Sin regalo asignado')}</strong></td>
          <td style="text-align:right;">$${precioNum.toLocaleString('es-CL')}</td>
          <td>${escapeHtml(b.adulto_nombre)}</td>
          <td>${escapeHtml(jName)}</td>
          <td style="text-align:center;">${escapeHtml(b.estado_inscripcion || 'REGISTRADO')}</td>
        </tr>
      `;
    }).join('');

    const excelHtml = `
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

    const blob = new Blob(['\uFEFF', excelHtml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `regalos_y_gastos_${new Date().toISOString().slice(0, 10)}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isAdminOrSuperAdmin = profile?.rol === 'admin' || profile?.rol === 'superadmin';
  const isEncargado = (profile?.rol === 'jjvv' || onlyCurrentJJVV) && !isAdminOrSuperAdmin;
  const userJjvvName = profile?.junta_vecinal || '';

  // 1. Filtrar por Junta Vecinal si aplica
  const listByScope = beneficiarios.filter(b => {
    // Si es Encargado JJVV, restringido a su lugar de inscripción asignado
    if (isEncargado) {
      if (profile?.lugar_inscripcion_id && b.lugar_inscripcion_id) {
        return Number(b.lugar_inscripcion_id) === Number(profile.lugar_inscripcion_id);
      }
      const jName = typeof b.junta_vecinal === 'object' ? (b.junta_vecinal?.nombre || '') : (b.junta_vecinal || '');
      if (!jName || !userJjvvName) return true;
      return jName.toLowerCase().includes(userJjvvName.toLowerCase());
    }

    // Si es Admin / SuperAdmin y tiene un sector seleccionado
    if (isAdminOrSuperAdmin) {
      if (selectedSector === 'ALL' || !selectedSector) return true;
      const jName = typeof b.junta_vecinal === 'object' ? (b.junta_vecinal?.nombre || '') : (b.junta_vecinal || '');
      if (!jName) return false;
      const cleanJname = jName.toLowerCase().trim();
      const cleanSelected = selectedSector.toLowerCase().trim();
      return cleanJname === cleanSelected || cleanJname.includes(cleanSelected) || cleanSelected.includes(cleanJname);
    }

    return true;
  });

  // 2. Aplicar filtro de búsqueda manual
  const filtered = listByScope.filter(b => {
    if (!activeSearch) return true;
    const search = activeSearch.toLowerCase();
    const rutNiño = (b.rut || '').toLowerCase();
    const nombreNiño = (b.nombre || '').toLowerCase();
    const nombreAdulto = (b.adulto_nombre || b.adulto_responsable?.nombre || '').toLowerCase();
    const rutAdulto = (b.adulto_rut || b.adulto_responsable?.rut || '').toLowerCase();
    return rutNiño.includes(search) || nombreNiño.includes(search) || nombreAdulto.includes(search) || rutAdulto.includes(search);
  });

  // Agrupar por Adulto Responsable para eliminar redundancia si filterAdultsOnly es verdadero
  const getGroupedAdults = () => {
    const map = new Map();
    filtered.forEach(item => {
      const aNombre = item.adulto_nombre || item.adulto_responsable?.nombre || 'Tutor Sin Nombre';
      const aRut = item.adulto_rut || item.adulto_responsable?.rut || 'Sin RUT';
      const aContacto = item.adulto_contacto || item.adulto_responsable?.contacto || 'Sin contacto';
      const aJunta = typeof item.junta_vecinal === 'object' ? (item.junta_vecinal?.nombre || 'JJVV San Joaquín') : (item.junta_vecinal || 'JJVV San Joaquín');

      const groupKey = (aRut && aRut !== 'Sin RUT') ? aRut.toLowerCase().trim() : aNombre.toLowerCase().trim();

      if (!map.has(groupKey)) {
        map.set(groupKey, {
          adulto_nombre: aNombre,
          adulto_rut: aRut,
          adulto_contacto: aContacto,
          junta_vecinal: aJunta,
          ninos: []
        });
      }

      map.get(groupKey).ninos.push({
        rut: item.rut,
        nombre: item.nombre,
        edad: item.edad,
        sexo: item.sexo
      });
    });

    return Array.from(map.values());
  };

  const groupedAdults = filterAdultsOnly ? getGroupedAdults() : [];

  // Calcular resumen de gastos aproximados por categoría de edad y sexo según los niños filtrados
  const getResumenGastos = () => {
    const tramos = [
      { rango_edad: '0-3', sexo: 'M', label: '0 a 3 años - Masculino (M)' },
      { rango_edad: '0-3', sexo: 'F', label: '0 a 3 años - Femenino (F)' },
      { rango_edad: '4-7', sexo: 'M', label: '4 a 7 años - Masculino (M)' },
      { rango_edad: '4-7', sexo: 'F', label: '4 a 7 años - Femenino (F)' },
      { rango_edad: '8-10', sexo: 'M', label: '8 a 10 años - Masculino (M)' },
      { rango_edad: '8-10', sexo: 'F', label: '8 a 10 años - Femenino (F)' }
    ];

    let totalGasto = 0;
    const categorias = tramos.map(tr => {
      const ninosEnTramo = filtered.filter(
        b => b.rango_edad === tr.rango_edad && String(b.sexo || '').toUpperCase() === tr.sexo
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
      const subtotal = ninosEnTramo.reduce((sum, b) => sum + (Number(b.regalo_precio) || precioUnitario), 0);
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
      totalNinos: filtered.length,
      totalGasto
    };
  };

  const resumenGastos = !filterAdultsOnly ? getResumenGastos() : null;

  return (
    <div className="card shadow-sm border-0 rounded-4 glass">
      <div className="card-header bg-dark text-white p-3 rounded-top-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h5 className="fw-bold mb-0">
            {filterAdultsOnly ? 'Nómina de Adultos Responsables' : 'Niños Registrados'}
          </h5>
          {isAdminOrSuperAdmin && (
            <small className="text-warning-emphasis fw-semibold">
              {selectedSector === 'ALL' ? 'Mostrando todos los sectores' : `Filtrado por: ${selectedSector}`}
            </small>
          )}
        </div>
        <div className="d-flex flex-wrap align-items-center gap-2">
          {isAdminOrSuperAdmin && filtered.length > 0 && (
            <>
              <button
                className="btn btn-warning btn-sm rounded-pill fw-semibold text-dark"
                onClick={handleExportRegalosExcel}
                title="Exportar Excel con el resumen de gastos y el regalo asignado a cada niño/a según su edad y sexo"
              >
                Exportar Excel (Regalos)
              </button>
              <button
                className="btn btn-success btn-sm rounded-pill fw-semibold"
                onClick={handleExportCSV}
                title="Descargar nómina en CSV"
              >
                Descargar CSV
              </button>
            </>
          )}
          <button
            className="btn btn-outline-light btn-sm rounded-pill"
            onClick={fetchBeneficiarios}
            title="Actualizar nómina"
          >
            Actualizar
          </button>
          <span className="badge bg-danger fs-6">
            {filterAdultsOnly ? `${groupedAdults.length} Adultos` : `${filtered.length} Niños`}
          </span>
        </div>
      </div>

      <div className="card-body p-4">
        {actionMsg.text && (
          <div className={`alert alert-${actionMsg.type} rounded-3 py-2 small mb-3`}>
            {actionMsg.text}
          </div>
        )}
        {/* Banner de selección de sector para Administradores */}
        {isAdminOrSuperAdmin && (
          <div className="alert alert-info py-2 px-3 mb-3 rounded-3 border-0 d-flex flex-wrap align-items-center justify-content-between gap-2 small shadow-sm">
            <div>
              <strong>Filtro de Sector (Admin):</strong>{' '}
              {selectedSector === 'ALL' ? (
                <span className="badge bg-primary fs-6 ms-1">Ver todos los sectores</span>
              ) : (
                <span className="badge bg-success fs-6 ms-1">{selectedSector}</span>
              )}
            </div>
            <button
              type="button"
              className="btn btn-sm btn-primary rounded-pill px-3 fw-bold shadow-sm d-flex align-items-center gap-1"
              onClick={() => setShowSectorModal(true)}
            >
              Seleccionar Sector / Junta Vecinal
            </button>
          </div>
        )}

        {/* Buscador manual */}
        <form onSubmit={handleSearchSubmit} className="mb-4">
          <label className="form-label fw-bold text-secondary small mb-1">
            Búsqueda de Beneficiarios (presiona "Buscar" para ejecutar)
          </label>
          <div className="input-group">
            <input
              type="text"
              className="form-control form-control-lg rounded-start-pill px-4 shadow-sm"
              placeholder="Ingresa RUT o Nombre del niño/a o adulto..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-danger btn-lg px-4 fw-bold shadow-sm"
            >
              Buscar
            </button>
            {activeSearch && (
              <button
                type="button"
                className="btn btn-outline-secondary btn-lg rounded-end-pill px-3"
                onClick={handleClearSearch}
                title="Limpiar búsqueda"
              >
                Limpiar
              </button>
            )}
          </div>
        </form>

        {activeSearch && (
          <div className="mb-3 d-flex align-items-center gap-2">
            <span className="badge bg-secondary p-2">
              Filtro activo: "{activeSearch}"
            </span>
            <button
              className="btn btn-link btn-sm text-danger p-0 text-decoration-none"
              onClick={handleClearSearch}
            >
              (Quitar filtro)
            </button>
          </div>
        )}

        {loading ? (
          <div className="text-center py-5"><div className="spinner-border text-danger"></div></div>
        ) : (filterAdultsOnly ? groupedAdults.length === 0 : filtered.length === 0) ? (
          <div className="text-center py-5 bg-light rounded-4 my-2">
            <h6 className="fw-bold text-secondary">No se encontraron registros</h6>
            <p className="text-muted small mb-0">
              {activeSearch
                ? `No existen coincidencias para "${activeSearch}". Intenta con otro RUT o nombre.`
                : 'No hay datos que coincidan con el filtro actual.'}
            </p>
          </div>
        ) : filterAdultsOnly ? (
          /* VISTA DE ADULTOS RESPONSABLES (SIN REDUNDANCIA, CLIC EN NOMBRE PARA VER NIÑOS) */
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-dark">
                <tr>
                  <th>Adulto Responsable</th>
                  <th>RUT Adulto</th>
                  <th>Contacto</th>
                  <th>Junta Vecinal</th>
                  <th>Niños Inscritos</th>
                </tr>
              </thead>
              <tbody>
                {groupedAdults.map((adult, idx) => (
                  <tr key={idx}>
                    <td>
                      <button
                        className="btn btn-link text-danger fw-bold p-0 text-start text-decoration-none"
                        onClick={() => setSelectedAdultModal(adult)}
                        title="Haz clic para ver niños a cargo"
                      >
                        {adult.adulto_nombre}
                      </button>
                    </td>
                    <td>{adult.adulto_rut}</td>
                    <td>{adult.adulto_contacto}</td>
                    <td>
                      <span className="badge bg-secondary">{adult.junta_vecinal}</span>
                    </td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline-danger rounded-pill fw-bold px-3"
                        onClick={() => setSelectedAdultModal(adult)}
                      >
                        {adult.ninos.length} {adult.ninos.length === 1 ? 'niño' : 'niños'} (Ver detalle)
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* VISTA DE NIÑOS REGISTRADOS */
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-dark">
                <tr>
                  <th>Identificación (RUT / IPE)</th>
                  <th>Nombre Niño/a</th>
                  <th>Edad / Sexo</th>
                  <th>Adulto Responsable</th>
                  <th>Junta Vecinal</th>
                  <th>Estado / Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, idx) => {
                  const isIpe = item.tipo_identificacion === 'IPE' ||
                    String(item.rut || '').toUpperCase().startsWith('IPE') ||
                    (item.identificador && String(item.identificador).toUpperCase().startsWith('IPE'));
                  const idValue = item.identificador || item.rut;

                  return (
                    <tr key={item.id || idx}>
                      <td>
                        <span className={`badge ${isIpe ? 'bg-warning text-dark' : 'bg-light text-danger border'} me-1`}>
                          {isIpe ? 'IPE' : 'RUT'}
                        </span>
                        <strong className="text-danger">{idValue}</strong>
                      </td>
                      <td>
                        <span className="fw-bold text-dark d-block">{item.nombre}</span>
                        {item.observaciones && (
                          <small className="text-muted fst-italic">Obs: {item.observaciones}</small>
                        )}
                      </td>
                      <td>
                        <div>{item.edad} años ({item.sexo === 'F' ? 'Femenino' : 'Masculino'})</div>
                        {item.regalo_nombre && (
                          <div className="small text-secondary">
                            {item.regalo_nombre}{' '}
                            {item.regalo_precio > 0 && (
                              <span className="fw-semibold text-success">
                                (${Number(item.regalo_precio).toLocaleString('es-CL')})
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="fw-medium">
                          {item.adulto_nombre || item.adulto_responsable?.nombre || 'Tutor'}
                        </div>
                        <div className="small text-muted">{item.adulto_contacto || item.adulto_responsable?.contacto || item.adulto_rut || ''}</div>
                      </td>
                      <td>
                        <span className="badge bg-secondary">
                          {typeof item.junta_vecinal === 'object' ? (item.junta_vecinal?.nombre || 'Sin Sector') : (item.junta_vecinal || 'Sin Sector')}
                        </span>
                      </td>
                      <td>
                        <div className="d-flex flex-wrap align-items-center gap-1">
                          {item.estado_inscripcion === 'POR_CONFIRMAR' && (
                            <span className="badge bg-warning text-dark">POR CONFIRMAR</span>
                          )}
                          {item.estado_inscripcion === 'CONFIRMADA' && (
                            <span className="badge bg-success">CONFIRMADA</span>
                          )}
                          {item.estado_inscripcion === 'ENTREGADA' && (
                            <span className="badge bg-primary">ENTREGADA</span>
                          )}
                          {!item.estado_inscripcion && (
                            <span className="badge bg-light text-dark border">REGISTRADO</span>
                          )}

                          {/* Botones de revisión para Admin/SuperAdmin si está POR_CONFIRMAR */}
                          {isAdminOrSuperAdmin && item.estado_inscripcion === 'POR_CONFIRMAR' && item.inscripcion_id && (
                            <div className="d-flex gap-1 ms-1">
                              <button
                                type="button"
                                className="btn btn-sm btn-success py-0 px-2"
                                disabled={actionLoading}
                                onClick={() => handleResolverInscripcion(item.inscripcion_id, 'CONFIRMADA')}
                                title="Confirmar inscripción duplicada"
                              >
                                Aprobar
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger py-0 px-2"
                                disabled={actionLoading}
                                onClick={() => {
                                  setRejectModalItem(item);
                                  setMotivoRechazo('');
                                }}
                                title="Rechazar inscripción duplicada"
                              >
                                Rechazar
                              </button>
                            </div>
                          )}

                          {/* Botón para registrar entrega si la inscripción está CONFIRMADA */}
                          {item.estado_inscripcion === 'CONFIRMADA' && item.inscripcion_id && (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary py-0 px-2 ms-1"
                              onClick={() => {
                                setEntregaModalItem(item);
                                setEntregaStep(1);
                                setEntregaForm({
                                  recibio_encargado: false,
                                  observaciones: '',
                                  qrScanned: null,
                                  qrError: ''
                                });
                              }}
                              title="Registrar entrega de juguete"
                            >
                              Entregar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal para ver niños asociados al hacer clic en un Adulto Responsable */}
      {selectedAdultModal && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)', zIndex: 1050 }}
          onClick={() => setSelectedAdultModal(null)}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header bg-danger text-white rounded-top-4">
                <h5 className="modal-title fw-bold mb-0">
                  Adulto Responsable: {selectedAdultModal.adulto_nombre}
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setSelectedAdultModal(null)}
                ></button>
              </div>
              <div className="modal-body p-4">
                <div className="alert alert-light border rounded-3 p-3 mb-4">
                  <div className="row g-2">
                    <div className="col-md-4">
                      <strong>RUT Adulto:</strong> {selectedAdultModal.adulto_rut}
                    </div>
                    <div className="col-md-4">
                      <strong>Teléfono:</strong> {selectedAdultModal.adulto_contacto}
                    </div>
                    <div className="col-md-4">
                      <strong>Sector / JJVV:</strong> {selectedAdultModal.junta_vecinal}
                    </div>
                  </div>
                </div>

                <h6 className="fw-bold text-danger mb-3">
                  Niños/as Registrados a su Cargo ({selectedAdultModal.ninos.length})
                </h6>

                <div className="table-responsive">
                  <table className="table table-bordered align-middle mb-0">
                    <thead className="table-dark">
                      <tr>
                        <th>RUT Niño/a</th>
                        <th>Nombre Completo</th>
                        <th>Edad</th>
                        <th>Sexo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedAdultModal.ninos.map((nino, i) => (
                        <tr key={i}>
                          <td><strong className="text-danger">{nino.rut}</strong></td>
                          <td><span className="fw-bold text-dark">{nino.nombre}</span></td>
                          <td>{nino.edad} años</td>
                          <td>{nino.sexo === 'F' ? 'Femenino' : 'Masculino'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="modal-footer border-0">
                <button
                  type="button"
                  className="btn btn-secondary rounded-pill px-4 fw-bold"
                  onClick={() => setSelectedAdultModal(null)}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal para seleccionar sector / Junta Vecinal (Solo Admins) */}
      {showSectorModal && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.65)', zIndex: 1050 }}
          onClick={() => setShowSectorModal(false)}
        >
          <div
            className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg"
            style={{ maxWidth: '580px', width: '92%' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-content rounded-4 border-0 shadow-lg overflow-hidden">
              <div className="modal-header bg-dark text-white p-3 px-4">
                <h5 className="modal-title fw-bold mb-0 d-flex align-items-center gap-2">
                  Filtrar por Sector / Junta Vecinal
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowSectorModal(false)}
                ></button>
              </div>
              <div className="modal-body p-3 p-md-4">
                <p className="text-secondary small mb-3">
                  Selecciona la Junta Vecinal que deseas consultar o visualiza la nómina general de todos los sectores:
                </p>

                <div className="list-group rounded-3 shadow-sm">
                  <button
                    type="button"
                    className={`list-group-item list-group-item-action d-flex align-items-center justify-content-between p-3 gap-3 text-start ${
                      selectedSector === 'ALL' ? 'active bg-primary border-primary text-white fw-bold' : ''
                    }`}
                    onClick={() => {
                      setSelectedSector('ALL');
                      setShowSectorModal(false);
                    }}
                  >
                    <div className="d-flex align-items-center gap-2">
                      <span className="fs-6">Ver todos los sectores (Nómina General)</span>
                    </div>
                    {selectedSector === 'ALL' && (
                      <span className="badge bg-light text-primary border px-3 py-2 flex-shrink-0">
                        Seleccionado
                      </span>
                    )}
                  </button>

                  {juntasList.map((jName, idx) => {
                    const isSelected = selectedSector === jName;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`list-group-item list-group-item-action d-flex align-items-center justify-content-between p-3 gap-3 text-start ${
                          isSelected ? 'active bg-primary border-primary text-white fw-bold' : ''
                        }`}
                        onClick={() => {
                          setSelectedSector(jName);
                          setShowSectorModal(false);
                        }}
                      >
                        <div className="d-flex align-items-center gap-2">
                          <span className="fs-6">{jName}</span>
                        </div>
                        {isSelected && (
                          <span className="badge bg-light text-primary border px-3 py-2 flex-shrink-0">
                            Seleccionado
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="modal-footer border-top bg-light p-3 px-4">
                <button
                  type="button"
                  className="btn btn-secondary rounded-pill px-4 fw-bold shadow-sm"
                  onClick={() => setShowSectorModal(false)}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal para rechazar inscripción duplicada con motivo obligatorio */}
      {rejectModalItem && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)', zIndex: 1055 }}
          onClick={() => setRejectModalItem(null)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
            <div className="modal-content border-0 shadow rounded-3">
              <div className="modal-header bg-danger text-white">
                <h5 className="modal-title fw-bold mb-0">Rechazar Inscripción: {rejectModalItem.nombre}</h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setRejectModalItem(null)}
                />
              </div>
              <div className="modal-body p-4">
                <label className="form-label fw-semibold small text-dark">
                  Motivo de rechazo / cancelación (obligatorio) *
                </label>
                <textarea
                  className="form-control"
                  rows="3"
                  placeholder="Indica el motivo para rechazar esta inscripción duplicada..."
                  value={motivoRechazo}
                  onChange={e => setMotivoRechazo(e.target.value)}
                  required
                />
              </div>
              <div className="modal-footer bg-light">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setRejectModalItem(null)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn-danger fw-semibold"
                  disabled={actionLoading || !motivoRechazo.trim()}
                  onClick={() => handleResolverInscripcion(rejectModalItem.inscripcion_id, 'CANCELADA', motivoRechazo.trim())}
                >
                  {actionLoading ? 'Procesando...' : 'Confirmar Rechazo'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal para registrar entrega de regalo (Paso 1: Tipo de Retiro -> Paso 2: Escaneo QR) */}
      {entregaModalItem && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.55)', zIndex: 1055 }}
          onClick={() => setEntregaModalItem(null)}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-content border-0 shadow rounded-4 overflow-hidden">
              <div className="modal-header bg-dark text-white px-4 py-3">
                <div>
                  <h5 className="modal-title fw-bold mb-0">Entrega de Regalo — Paso {entregaStep} de 2</h5>
                  <small className="text-white-50">
                    Beneficiario/a: {entregaModalItem.nombre} ({entregaModalItem.identificador || entregaModalItem.rut})
                  </small>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setEntregaModalItem(null)}
                />
              </div>

              {entregaStep === 1 ? (
                /* PASO 1: SELECCIONAR ENTRE RETIRO NORMAL O RETIRO SUBSIDIARIO */
                <div className="modal-body p-4">
                  <div className="p-3 bg-light rounded-3 border mb-4 small">
                    <div className="row g-2">
                      <div className="col-md-4">
                        <span className="text-muted d-block">Niño/a Inscrito/a:</span>
                        <strong className="text-dark">{entregaModalItem.nombre}</strong>
                      </div>
                      <div className="col-md-4">
                        <span className="text-muted d-block">Adulto Responsable:</span>
                        <strong className="text-dark">{entregaModalItem.adulto_nombre}</strong> ({entregaModalItem.adulto_rut})
                      </div>
                      <div className="col-md-4">
                        <span className="text-muted d-block">Lugar / JJVV:</span>
                        <strong className="text-dark">{entregaModalItem.junta_vecinal}</strong>
                      </div>
                    </div>
                  </div>

                  <h6 className="fw-bold text-dark text-center mb-3">
                    Selecciona la modalidad de retiro antes de escanear la cédula:
                  </h6>

                  <div className="row g-3">
                    <div className="col-md-6">
                      <button
                        type="button"
                        className="card h-100 w-100 text-start p-4 border-2 border-primary shadow-sm rounded-4 bg-white"
                        style={{ cursor: 'pointer', transition: 'transform 0.2s' }}
                        onClick={() => handleSelectTipoRetiro(false)}
                      >
                        <div className="d-flex align-items-center justify-content-between mb-2">
                          <span className="badge bg-primary px-3 py-2">Opción 1</span>
                        </div>
                        <h5 className="fw-bold text-dark mb-1">Retiro Normal</h5>
                        <p className="text-secondary small mb-0">
                          Retira directamente el <strong>Adulto Responsable</strong> inscrito ({entregaModalItem.adulto_nombre}) presentando su cédula de identidad para escaneo QR.
                        </p>
                      </button>
                    </div>

                    <div className="col-md-6">
                      <button
                        type="button"
                        className="card h-100 w-100 text-start p-4 border-2 border-warning shadow-sm rounded-4 bg-white"
                        style={{ cursor: 'pointer', transition: 'transform 0.2s' }}
                        onClick={() => handleSelectTipoRetiro(true)}
                      >
                        <div className="d-flex align-items-center justify-content-between mb-2">
                          <span className="badge bg-warning text-dark px-3 py-2">Opción 2</span>
                        </div>
                        <h5 className="fw-bold text-dark mb-1">Retiro Subsidiario</h5>
                        <p className="text-secondary small mb-0">
                          Retira el <strong>Encargado o Representante Subsidiario</strong> en nombre del tutor, escaneando su cédula de identidad y registrando el motivo.
                        </p>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* PASO 2: ESCANEAR QR Y CONFIRMAR ENTREGA */
                <form onSubmit={handleRegistrarEntrega}>
                  <div className="modal-body p-4">
                    <div className="d-flex flex-wrap justify-content-between align-items-center p-3 bg-light rounded-3 border mb-3">
                      <div>
                        <span className="text-muted small d-block">Modalidad seleccionada:</span>
                        {entregaForm.recibio_encargado ? (
                          <span className="badge bg-warning text-dark fs-6">Retiro Subsidiario (Encargado / Tercero)</span>
                        ) : (
                          <span className="badge bg-primary fs-6">Retiro Normal (Adulto Responsable: {entregaModalItem.adulto_rut})</span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary rounded-pill fw-semibold"
                        onClick={() => setEntregaStep(1)}
                      >
                        &larr; Cambiar modalidad
                      </button>
                    </div>

                    {entregaForm.qrError && (
                      <div className="alert alert-danger py-2 small mb-3">
                        {entregaForm.qrError}
                      </div>
                    )}

                    <div className="mb-3">
                      <QRScannerAdulto
                        onScanSuccess={handleEntregaQRScan}
                        title={
                          entregaForm.recibio_encargado
                            ? 'Escaneo QR de Cédula (Retiro Subsidiario)'
                            : 'Escaneo QR de Cédula (Adulto Responsable)'
                        }
                        subtitle={
                          entregaForm.recibio_encargado
                            ? 'Escanea el código QR del reverso de la cédula de quien realiza el retiro subsidiario.'
                            : `Escanea el código QR del reverso de la cédula de ${entregaModalItem.adulto_nombre} (${entregaModalItem.adulto_rut}).`
                        }
                      />
                    </div>

                    <div>
                      <label className="form-label fw-semibold small text-dark">
                        Observaciones de la entrega {entregaForm.recibio_encargado ? '(Obligatorio en Retiro Subsidiario) *' : '(Opcional)'}
                      </label>
                      <textarea
                        className="form-control"
                        rows="2"
                        placeholder={
                          entregaForm.recibio_encargado
                            ? 'Indica el motivo por el cual se realiza el retiro subsidiario...'
                            : 'Observaciones adicionales de la entrega...'
                        }
                        value={entregaForm.observaciones}
                        onChange={e => setEntregaForm(prev => ({ ...prev, observaciones: e.target.value }))}
                        required={entregaForm.recibio_encargado}
                      />
                    </div>
                  </div>

                  <div className="modal-footer bg-light d-flex justify-content-between">
                    <button
                      type="button"
                      className="btn btn-outline-secondary rounded-pill px-4"
                      onClick={() => setEntregaStep(1)}
                    >
                      &larr; Volver
                    </button>
                    <button
                      type="submit"
                      className="btn btn-danger rounded-pill px-4 fw-bold"
                      disabled={
                        actionLoading ||
                        !entregaForm.qrScanned ||
                        (entregaForm.recibio_encargado && !entregaForm.observaciones.trim())
                      }
                    >
                      {actionLoading ? 'Registrando Entrega...' : 'Confirmar Entrega de Regalo'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
