const supabaseUrl = Deno.env.get('SUPABASE_URL');
if (!supabaseUrl) throw new Error('SUPABASE_URL is required');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
};

type JsonRecord = Record<string, unknown>;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function asRecord(value: unknown): JsonRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function statusForSqlState(code: unknown): number {
  switch (code) {
    case '28000': return 401;
    case '42501': return 403;
    case '22023': return 400;
    case 'P0002': return 404;
    case '55000':
    case '23505': return 409;
    default: return 500;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ ok: false, mensaje: 'Método no permitido.' }, 405);

  const authorization = req.headers.get('Authorization');
  const apiKey = req.headers.get('apikey');
  if (!authorization?.match(/^Bearer\s+\S+/i) || !apiKey) {
    return jsonResponse({ ok: false, mensaje: 'Se requiere una sesión autenticada.' }, 401);
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ ok: false, mensaje: 'El cuerpo debe contener JSON válido.' }, 400);
  }

  const input = asRecord(payload);
  const rawId = input.inscripcion_id;
  const validId = (typeof rawId === 'number' && Number.isSafeInteger(rawId) && rawId > 0)
    || (typeof rawId === 'string' && /^[1-9][0-9]*$/.test(rawId));
  if (!validId) {
    return jsonResponse({ ok: false, mensaje: 'inscripcion_id debe ser un entero positivo.' }, 400);
  }

  const resultado = typeof input.resultado === 'string' ? input.resultado.trim().toUpperCase() : '';
  if (resultado !== 'CONFIRMADA' && resultado !== 'CANCELADA') {
    return jsonResponse({ ok: false, mensaje: 'resultado debe ser CONFIRMADA o CANCELADA.' }, 400);
  }

  const motivo = typeof input.motivo === 'string' ? input.motivo.trim() : null;
  if (resultado === 'CANCELADA' && !motivo) {
    return jsonResponse({ ok: false, mensaje: 'motivo es obligatorio para cancelar una inscripción.' }, 400);
  }

  try {
    const rpcResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/resolver_inscripcion`, {
      method: 'POST',
      headers: {
        apikey: apiKey,
        Authorization: authorization,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        p_inscripcion_id: rawId,
        p_resultado: resultado,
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
      const message = typeof errorData.message === 'string'
        ? errorData.message
        : 'No se pudo resolver la inscripción.';
      const code = typeof errorData.code === 'string' ? errorData.code : null;
      return jsonResponse({ ok: false, mensaje: message, ...(code ? { codigo: code } : {}) }, statusForSqlState(code));
    }

    return jsonResponse({ ok: true, revision: responseData });
  } catch {
    return jsonResponse({ ok: false, mensaje: 'No fue posible comunicarse con la base de datos.' }, 502);
  }
});