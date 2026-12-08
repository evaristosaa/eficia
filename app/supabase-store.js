/* EficIA cloud case store. Uses the public anon key plus the authenticated user session and RLS. */
(() => {
  const client = window.EficiaAuth;
  if (!client) return;

  let organizationId = '';
  let readyPromise;

  const mapStatusToDb = status => ({
    BORRADOR: 'draft',
    PENDIENTE_DATOS: 'pending_data',
    COMPLETA: 'ready_review',
    CERTIFICADO_GENERADO: 'delivered',
  }[status] || 'draft');

  const mapStatusFromDb = status => ({
    draft: 'BORRADOR',
    pending_data: 'PENDIENTE_DATOS',
    ready_review: 'COMPLETA',
    queued: 'COMPLETA',
    processing: 'COMPLETA',
    review: 'COMPLETA',
    delivered: 'CERTIFICADO_GENERADO',
    error: 'PENDIENTE_DATOS',
  }[status] || 'BORRADOR');

  const toRecord = row => ({
    id: row.id,
    estado: mapStatusFromDb(row.status),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    data: row.data || {},
  });

  async function ensureReady() {
    if (organizationId) return organizationId;
    if (readyPromise) return readyPromise;
    readyPromise = (async () => {
      const { data: sessionData } = await client.auth.getSession();
      if (!sessionData.session?.user) {
        await new Promise(resolve => {
          const done = () => { window.removeEventListener('eficia:authenticated', done); resolve(); };
          window.addEventListener('eficia:authenticated', done, { once: true });
        });
      }
      const { data, error } = await client.rpc('ensure_my_workspace');
      if (error) throw error;
      organizationId = data;
      return data;
    })().catch(error => {
      readyPromise = null;
      throw error;
    });
    return readyPromise;
  }

  async function list() {
    const orgId = await ensureReady();
    const { data, error } = await client
      .from('cases')
      .select('id,status,data,created_at,updated_at')
      .eq('organization_id', orgId)
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(toRecord);
  }

  async function save(record) {
    const orgId = await ensureReady();
    const reference = String(record?.data?.['admin.localizacion.referenciaCatastral'] || '').replace(/\s+/g, '').toUpperCase() || null;
    const payload = {
      id: record.id,
      organization_id: orgId,
      reference_cadastral: reference,
      status: mapStatusToDb(record.estado),
      data: record.data || {},
      updated_at: record.updatedAt || new Date().toISOString(),
    };
    if (record.createdAt) payload.created_at = record.createdAt;
    const { data, error } = await client
      .from('cases')
      .upsert(payload, { onConflict: 'id' })
      .select('id,status,data,created_at,updated_at')
      .single();
    if (error) throw error;
    return toRecord(data);
  }

  async function remove(id) {
    await ensureReady();
    const { error } = await client.from('cases').delete().eq('id', id);
    if (error) throw error;
  }

  window.EficiaStore = { ensureReady, list, save, remove };
})();
