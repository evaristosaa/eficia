import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {...corsHeaders, 'Content-Type': 'application/json'},
  });

function base64(bytes: Uint8Array) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', {headers: corsHeaders});
  if (request.method !== 'POST') return json({error: 'Método no permitido'}, 405);

  const authorization = request.headers.get('Authorization') || '';
  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
  const googleMapsKey = Deno.env.get('GOOGLE_MAPS_API_KEY') || '';
  if (!supabaseUrl || !anonKey || !googleMapsKey) return json({error: 'Street View no está configurado'}, 503);

  const supabase = createClient(supabaseUrl, anonKey, {
    global: {headers: {Authorization: authorization}},
    auth: {persistSession: false},
  });
  const {data: {user}, error: authError} = await supabase.auth.getUser();
  if (authError || !user) return json({error: 'Sesión no válida'}, 401);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({error: 'Petición no válida'}, 400);
  }

  const reference = String(body.reference || '').replace(/\s+/g, '').toUpperCase();
  const longitude = Number(String(body.x || '').replace(',', '.'));
  const latitude = Number(String(body.y || '').replace(',', '.'));
  if (!/^[0-9A-Z]{20}$/.test(reference) || !Number.isFinite(longitude) || !Number.isFinite(latitude)) {
    return json({error: 'Referencia o coordenadas no válidas'}, 400);
  }
  if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90) {
    return json({error: 'Coordenadas fuera de rango'}, 400);
  }

  const location = `${latitude},${longitude}`;
  const metadataUrl = new URL('https://maps.googleapis.com/maps/api/streetview/metadata');
  metadataUrl.searchParams.set('location', location);
  metadataUrl.searchParams.set('source', 'outdoor');
  metadataUrl.searchParams.set('key', googleMapsKey);

  const metadataResponse = await fetch(metadataUrl);
  if (!metadataResponse.ok) return json({error: 'Google Street View no respondió'}, 502);
  const metadata = await metadataResponse.json();
  if (metadata.status !== 'OK') return json({available: false, status: metadata.status || 'UNKNOWN'});

  const imageUrl = new URL('https://maps.googleapis.com/maps/api/streetview');
  imageUrl.searchParams.set('size', '640x480');
  imageUrl.searchParams.set('location', location);
  imageUrl.searchParams.set('source', 'outdoor');
  imageUrl.searchParams.set('fov', '80');
  imageUrl.searchParams.set('pitch', '0');
  imageUrl.searchParams.set('key', googleMapsKey);

  const imageResponse = await fetch(imageUrl);
  const contentType = imageResponse.headers.get('content-type') || '';
  if (!imageResponse.ok || !contentType.startsWith('image/')) {
    return json({error: 'No se pudo obtener la imagen de Street View'}, 502);
  }

  const bytes = new Uint8Array(await imageResponse.arrayBuffer());
  return json({
    available: true,
    image: `data:${contentType};base64,${base64(bytes)}`,
    reference,
    capturedAt: metadata.date || null,
    panoId: metadata.pano_id || null,
  });
});
