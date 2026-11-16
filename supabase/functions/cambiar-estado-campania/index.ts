const supabaseUrl = Deno.env.get('SUPABASE_URL');
if (!supabaseUrl) throw new Error('SUPABASE_URL is required');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
};

const estados = new Set(['INSCRIPCIONES', 'ENTREGAS', 'COMPLETADA', 'CANCELADA']);
const erroresDominio = new Set([
  'HAY_POR_CONFIRMAR',
  'REGALOS_INCOMPLETOS',
  'TRANSICION_NO_PERMITIDA',
  'ESTADO_DESACTUALIZADO',
  'MOTIVO_REQUERIDO',
  'NO_AUTORIZADO',
  'CAMPANIA_NO_ENCONTRADA',
]);

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function statusForCode(code: string): number {
  switch (code) {
    case 'NO_AUTORIZADO': return 403;
    case 'CAMPANIA_NO_ENCONTRADA': return 404;
    case 'MOTIVO_REQUERIDO': return 400;
    case 'HAY_POR_CONFIRMAR':
    case 'REGALOS_INCOMPLETOS':
    case 'TRANSICION_NO_PERMITIDA':
    case 'ESTADO_DESACTUALIZADO': return 409;
    default: return 500;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ ok: false, codigo: 'METODO_NO_PERMITIDO' }, 405);

  const authorization = req.headers.get('Authorization');
  const apiKey = req.headers.get('apikey');
  if (!authorization?.match(/^Bearer\s+\S+/i) || !apiKey) {
    return jsonResponse({ ok: false, codigo: 'NO_AUTORIZADO', mensaje: 'Se requiere una sesión autenticada.' }, 401);
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ ok: false, codigo: 'JSON_INVALIDO', mensaje: 'El cuerpo debe ser JSON válido.' }, 400);
  }

  const input = asRecord(payload);
  const rawId = input.p_campania_id;
  const validId = (typeof rawId === 'number' && Number.isSafeInteger(rawId) && rawId > 0)
    || (typeof rawId === 'string' && /^[1-9][0-9]*$/.test(rawId));
  if (!validId) {
    return jsonResponse({ ok: false, codigo: 'CAMPANIA_NO_ENCONTRADA', mensaje: 'p_campania_id debe ser un entero positivo.' }, 400);
  }

  const estadoNuevo = typeof input.p_estado_nuevo === 'string' ? input.p_estado_nuevo.trim().toUpperCase() : '';
  const estadoEsperado = typeof input.p_estado_esperado === 'string' ? input.p_estado_esperado.trim().toUpperCase() : '';
  if (!estados.has(estadoNuevo)) {
    return jsonResponse({ ok: false, codigo: 'TRANSICION_NO_PERMITIDA', mensaje: 'p_estado_nuevo no es un estado válido.' }, 400);
  }
  if (!estadoEsperado) {
    return jsonResponse({ ok: false, codigo: 'ESTADO_DESACTUALIZADO', mensaje: 'Debe indicar p_estado_esperado.' }, 409);
  }

  const motivo = typeof input.p_motivo === 'string' ? input.p_motivo.trim() : null;
  if (estadoNuevo === 'CANCELADA' && !motivo) {
    return jsonResponse({ ok: false, codigo: 'MOTIVO_REQUERIDO', mensaje: 'Indique un motivo para cancelar la campaña.' }, 400);
  }

  try {
    const rpcResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/cambiar_estado_campania`, {
      method: 'POST',
      headers: {
        apikey: apiKey,
        Authorization: authorization,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        p_campania_id: rawId,
        p_estado_nuevo: estadoNuevo,
        p_estado_esperado: estadoEsperado,
        p_motivo: motivo,
      }),
    });

    const responseText = await rpcResponse.text();
    let responseData: unknown = null;
    if (responseText) {
      try {
        responseData = JSON.parse(responseText) as unknown;
      } catch {
        responseData = null;
      }
    }

    if (!rpcResponse.ok) {
      const errorData = asRecord(responseData);
      const dbMessage = typeof errorData.message === 'string' ? errorData.message : '';
      const dbCode = typeof errorData.code === 'string' ? errorData.code : '';
      const codigo = erroresDominio.has(dbMessage)
        ? dbMessage
        : erroresDominio.has(dbCode)
        ? dbCode
        : 'ERROR_INTERNO';
      const mensaje = typeof errorData.details === 'string'
        ? errorData.details
        : typeof errorData.hint === 'string'
        ? errorData.hint
        : dbMessage || 'No se pudo cambiar el estado de la campaña.';
      return jsonResponse({ ok: false, codigo, mensaje }, statusForCode(codigo));
    }

    return jsonResponse({ ok: true, resultado: responseData });
  } catch {
    return jsonResponse({ ok: false, codigo: 'ERROR_SERVIDOR', mensaje: 'No fue posible comunicarse con la base de datos.' }, 502);
  }
});