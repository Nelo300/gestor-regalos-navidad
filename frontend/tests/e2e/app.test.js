import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

import {
  validateRut,
  formatRut,
  validateIpe,
  parseChileanCedulaQR
} from '../../src/utils/rutIpeUtils.js';
import {
  TRAMOS_REGALO,
  findRegaloForNino,
  calcularResumenGastos,
  generarNominaCSV,
  generarExcelRegalosHTML
} from '../../src/utils/exportRegalosUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIR = path.resolve(__dirname, '../..');

function loadEnvFile(envPath) {
  const result = {};
  if (!fs.existsSync(envPath)) return result;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    result[key] = val;
  }
  return result;
}

const envVars = loadEnvFile(path.join(FRONTEND_DIR, '.env'));
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || envVars.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || envVars.VITE_SUPABASE_ANON_KEY;

assert.ok(SUPABASE_URL, 'VITE_SUPABASE_URL debe estar definida en frontend/.env');
assert.ok(SUPABASE_ANON_KEY, 'VITE_SUPABASE_ANON_KEY debe estar definida en frontend/.env');

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
});

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const address = srv.address();
      srv.close(() => resolve(address.port));
    });
    srv.on('error', reject);
  });
}

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function waitForHttpReady(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Servidor aun iniciando
    }
    await sleep(200);
  }
  throw new Error(`Tiempo de espera agotado esperando ${url}`);
}

class SimpleCDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
  }

  async connect() {
    await new Promise((resolve, reject) => {
      const onOpen = () => {
        cleanup();
        resolve();
      };
      const onError = (err) => {
        cleanup();
        reject(err instanceof Error ? err : new Error('Error conectando WebSocket CDP'));
      };
      const cleanup = () => {
        this.ws.removeEventListener('open', onOpen);
        this.ws.removeEventListener('error', onError);
      };
      this.ws.addEventListener('open', onOpen);
      this.ws.addEventListener('error', onError);
    });

    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) {
          reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        } else {
          resolve(msg.result);
        }
      }
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || 'Error evaluando expresión en navegador');
    }
    return res.result?.value;
  }

  async waitFor(fnExpression, timeoutMs = 12000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const val = await this.evaluate(fnExpression);
      if (val) return val;
      await sleep(150);
    }
    throw new Error(`Condición no cumplida en navegador dentro de ${timeoutMs}ms`);
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // ignorar cierre
    }
  }
}

async function withBrowserSession(fn) {
  const browserExe = findBrowserExecutable();
  assert.ok(browserExe, 'Debe existir Chrome o Edge instalado para ejecutar pruebas E2E');

  const appPort = await getFreePort();
  const cdpPort = await getFreePort();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'grn-e2e-chrome-'));
  const baseUrl = `http://127.0.0.1:${appPort}`;

  const viteBin = path.join(FRONTEND_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  const viteProc = spawn(
    process.execPath,
    [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(appPort), '--strictPort'],
    { cwd: FRONTEND_DIR, stdio: 'pipe' }
  );

  let browserProc = null;
  let cdp = null;

  try {
    await waitForHttpReady(baseUrl, 15000);

    browserProc = spawn(
      browserExe,
      [
        '--headless=new',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-gpu',
        '--disable-extensions',
        '--window-size=1280,800',
        `--remote-debugging-port=${cdpPort}`,
        `--user-data-dir=${userDataDir}`,
        `${baseUrl}/`
      ],
      { stdio: 'pipe' }
    );

    const targetsUrl = `http://127.0.0.1:${cdpPort}/json/list`;
    let pageTarget = null;
    const start = Date.now();
    while (Date.now() - start < 15000) {
      try {
        const res = await fetch(targetsUrl);
        if (res.ok) {
          const targets = await res.json();
          pageTarget = targets.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
          if (pageTarget) break;
        }
      } catch {
        // CDP iniciando
      }
      await sleep(150);
    }

    assert.ok(pageTarget?.webSocketDebuggerUrl, 'No se pudo obtener WebSocket CDP de Chrome headless');

    cdp = new SimpleCDPClient(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    return await fn({ cdp, baseUrl });
  } finally {
    if (cdp) cdp.close();
    if (browserProc && !browserProc.killed) {
      browserProc.kill();
    }
    if (viteProc && !viteProc.killed) {
      viteProc.kill();
    }
    await sleep(300);
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // en Windows algún lock menor puede tardar en liberarse
    }
  }
}

test('Caso 1 (E2E Navegador): carga del portal, modo oscuro, protección de rutas y login fallido controlado', async () => {
  await withBrowserSession(async ({ cdp, baseUrl }) => {
    // 1. Verificar carga del portal principal y alternancia real de Modo Oscuro / Modo Claro
    await cdp.waitFor(`document.body && document.body.innerText.includes('Campaña Navideña')`);
    await cdp.evaluate(`
      (() => {
        const themeBtn = Array.from(document.querySelectorAll('button'))
          .find(b => b.textContent.includes('Modo Oscuro'));
        if (themeBtn) themeBtn.click();
      })()
    `);
    await cdp.waitFor(`document.documentElement.classList.contains('dark-mode')`);

    // 2. Navegar a ruta protegida sin sesión y validar redirección automática a /login
    await cdp.send('Page.navigate', { url: `${baseUrl}/dashboard-admin` });
    await cdp.waitFor(`window.location.pathname === '/login' && document.body.innerText.includes('Iniciar Sesión')`);

    // 3. Intentar login con credenciales inválidas y comprobar mensaje genérico seguro
    await cdp.evaluate(`
      (() => {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        const emailInput = document.querySelector('input[type="email"]');
        const passInput = document.querySelector('input[type="password"]');
        setter.call(emailInput, 'prueba.invalida@sanjoaquin.cl');
        emailInput.dispatchEvent(new Event('input', { bubbles: true }));
        setter.call(passInput, 'ClaveIncorrecta2026');
        passInput.dispatchEvent(new Event('input', { bubbles: true }));
        const submitBtn = document.querySelector('form button[type="submit"]');
        submitBtn.click();
      })()
    `);

    await cdp.waitFor(`document.body.innerText.includes('Correo electrónico o contraseña incorrecto.')`);
  });
});

test('Caso 2 (Funcional Identidad y QR): validación Módulo 11 de RUT, IPE MINEDUC y escaneo QR de cédula chilena', () => {
  // RUT válido (Módulo 11) vs RUT con dígito verificador alterado
  assert.equal(validateRut('11.111.111-1'), true);
  assert.equal(validateRut('24.567.890-8'), true);
  assert.equal(validateRut('24.567.890-1'), false);
  assert.equal(formatRut('245678908'), '24.567.890-8');

  // IPE MINEDUC válido e inválido
  assert.equal(validateIpe('100.234.567-8'), true);
  assert.equal(validateIpe('IPE-987654'), true);
  assert.equal(validateIpe('123'), false);

  // Parseo de URL QR oficial SIDIV (reverso de Cédula de Identidad chilena)
  const qrValido = 'https://portal.sidiv.registrocivil.cl/docstatus?RUN=15678901-1&type=CEDULA&serial=A12345678';
  const parsed = parseChileanCedulaQR(qrValido);
  assert.equal(parsed.isValid, true);
  assert.equal(parsed.rut, '15.678.901-1');
  assert.equal(parsed.serial, 'A12345678');
  assert.equal(parsed.type, 'CEDULA');

  // Rechazo de QR corrupto o ajeno
  const qrInvalido = parseChileanCedulaQR('TEXTO_ALEATORIO_SIN_CEDULA');
  assert.equal(qrInvalido.isValid, false);
});

test('Caso 3 (Integración Supabase): verificación de campaña activa, sedes y catálogo de 6 tipos de regalo por edad y sexo', async () => {
  const [resCampanias, resLugares, resRegalos] = await Promise.all([
    supabase.from('campania').select('id, nombre, anio, estado').order('id', { ascending: false }),
    supabase.from('lugar_inscripcion').select('id, nombre, territorio'),
    supabase.from('tipo_regalo').select('id, campania, nombre, precio, rango_edad, sexo_dirigido')
  ]);

  assert.equal(resCampanias.error, null);
  assert.equal(resLugares.error, null);
  assert.equal(resRegalos.error, null);

  assert.ok(resCampanias.data.length >= 1, 'Debe existir al menos una campaña en base de datos');
  assert.ok(resLugares.data.length >= 1, 'Debe existir al menos una Junta Vecinal o sede municipal');

  const campaniaPrincipal = resCampanias.data[0];
  const regalosCampania = resRegalos.data.filter(r => Number(r.campania) === Number(campaniaPrincipal.id));
  assert.equal(regalosCampania.length, 6, 'La campaña debe tener configuradas las 6 combinaciones de edad y sexo');

  // Verificar asignación automática según edad y sexo
  const regalo2F = findRegaloForNino(regalosCampania, 2, 'F', campaniaPrincipal.id);
  const regalo6M = findRegaloForNino(regalosCampania, 6, 'M', campaniaPrincipal.id);
  const regalo9F = findRegaloForNino(regalosCampania, 9, 'F', campaniaPrincipal.id);

  assert.equal(regalo2F?.rango_edad, '0-3');
  assert.equal(regalo6M?.rango_edad, '4-7');
  assert.equal(regalo9F?.rango_edad, '8-10');
});

test('Caso 4 (Seguridad RBAC / RLS): bloqueo de escritura, RPCs críticas y Edge Function sin sesión autorizada', async () => {
  // 1. Bloqueo RLS en INSERT directo sobre campania y lugar_inscripcion
  const { error: errCampania } = await supabase
    .from('campania')
    .insert({ nombre: 'Campaña No Autorizada', anio: 2026, observaciones: 'Prueba RLS' });
  assert.ok(errCampania, 'RLS debe rechazar INSERT anónimo en campania');

  const { error: errLugar } = await supabase
    .from('lugar_inscripcion')
    .insert({ nombre: 'JJVV Falsa', territorio: 'Sin Permiso' });
  assert.ok(errLugar, 'RLS debe rechazar INSERT anónimo en lugar_inscripcion');

  // 2. Bloqueo en RPCs protegidas (inscripción, entrega y auditoría)
  const { error: errAuditoria } = await supabase.rpc('leer_auditoria', { p_limite: 5 });
  assert.ok(errAuditoria, 'RPC leer_auditoria debe rechazar llamadas sin rol Admin/SuperAdmin');

  const { error: errEntrega } = await supabase.rpc('registrar_entrega', {
    p_inscripcion_id: 1,
    p_recibio_encargado: false,
    p_observaciones: 'Intento sin sesión'
  });
  assert.ok(errEntrega, 'RPC registrar_entrega debe rechazar llamadas no autenticadas');

  // 3. Bloqueo HTTP en Edge Function gestionar-usuarios sin JWT válido
  const fnResponse = await fetch(`${SUPABASE_URL}/functions/v1/gestionar-usuarios`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`
    },
    body: JSON.stringify({ action: 'listar_usuarios' })
  });
  assert.ok(
    fnResponse.status === 401 || fnResponse.status === 403,
    `Edge Function gestionar-usuarios debe denegar acceso sin JWT de usuario (status recibido: ${fnResponse.status})`
  );
});

test('Caso 5 (Funcional Exportación): cálculo presupuestario y generación de planillas Excel (.xls) y CSV', async () => {
  const { data: tiposRegalo, error } = await supabase
    .from('tipo_regalo')
    .select('id, campania, nombre, precio, rango_edad, sexo_dirigido');

  assert.equal(error, null);
  const campaniaId = tiposRegalo[0]?.campania;
  const catalogo = tiposRegalo.filter(r => Number(r.campania) === Number(campaniaId));
  assert.equal(catalogo.length, 6);

  const muestraNinos = [
    {
      identificador: '24.567.890-K',
      nombre: 'Mateo Nicolás Pérez',
      edad: 2,
      rango_edad: '0-3',
      sexo: 'M',
      adulto_nombre: 'María Josefa Pérez',
      adulto_rut: '15.678.901-2',
      adulto_contacto: '+56987654321',
      junta_vecinal: 'Municipalidad Central',
      estado_inscripcion: 'CONFIRMADA'
    },
    {
      identificador: '100.234.567-8',
      nombre: 'Sofía Valentina Rojas',
      edad: 6,
      rango_edad: '4-7',
      sexo: 'F',
      adulto_nombre: 'Carla Rojas',
      adulto_rut: '16.543.210-9',
      adulto_contacto: '+56911223344',
      junta_vecinal: 'JJVV N°12 Oriente',
      estado_inscripcion: 'ENTREGADA'
    },
    {
      identificador: '23.456.789-5',
      nombre: 'Lucas Gabriel Díaz',
      edad: 9,
      rango_edad: '8-10',
      sexo: 'M',
      adulto_nombre: 'Pedro Díaz',
      adulto_rut: '14.222.333-4',
      adulto_contacto: '+56999887766',
      junta_vecinal: 'Municipalidad Central',
      estado_inscripcion: 'CONFIRMADA'
    }
  ].map(n => {
    const regalo = findRegaloForNino(catalogo, n.edad, n.sexo, campaniaId);
    return {
      ...n,
      regalo_nombre: regalo?.nombre || 'Sin regalo asignado',
      regalo_precio: regalo?.precio ?? 0
    };
  });

  const resumen = calcularResumenGastos(muestraNinos, catalogo);
  const sumaSubtotales = resumen.categorias.reduce((acc, c) => acc + c.subtotal, 0);
  const sumaIndividual = muestraNinos.reduce((acc, n) => acc + Number(n.regalo_precio), 0);

  assert.equal(resumen.categorias.length, TRAMOS_REGALO.length);
  assert.equal(resumen.totalNinos, 3);
  assert.equal(resumen.totalGasto, sumaSubtotales);
  assert.equal(resumen.totalGasto, sumaIndividual);
  assert.ok(resumen.totalGasto > 0, 'El presupuesto total calculado debe ser mayor que 0');

  const excelHtml = generarExcelRegalosHTML(muestraNinos, catalogo);
  assert.ok(excelHtml.includes('RESUMEN DE GASTOS APROXIMADOS SEGÚN NIÑOS REGISTRADOS'));
  assert.ok(excelHtml.includes('DETALLE DE REGALOS POR CADA NIÑO/A'));
  assert.ok(excelHtml.includes('Mateo Nicolás Pérez'));
  assert.ok(excelHtml.includes('Sofía Valentina Rojas'));

  const csv = generarNominaCSV(muestraNinos);
  assert.ok(csv.startsWith('\uFEFF'), 'El CSV debe incluir BOM UTF-8 para abrir tildes en Excel');
  assert.ok(csv.includes('"24.567.890-K";"Mateo Nicolás Pérez"'));
});
