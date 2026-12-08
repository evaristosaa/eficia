/* EficIA authentication gateway. Never add service_role or database credentials here. */
(() => {
  const config = window.EFICIA_SUPABASE_CONFIG;
  const gate = document.querySelector('#authGate');
  if (!config?.url || !config?.anonKey || !window.supabase || !gate) return;
  const client = window.supabase.createClient(config.url, config.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  window.EficiaAuth = client;
  const status = gate.querySelector('#authStatus');
  const signIn = gate.querySelector('#signInForm');
  const signUp = gate.querySelector('#signUpForm');
  const profile = gate.querySelector('#profileForm');
  const tabs = [...gate.querySelectorAll('[data-auth-panel]')];
  const userBadge = document.querySelector('#authUser');
  let currentUser;

  const setStatus = (message, error = false) => { status.textContent = message || ''; status.classList.toggle('error', error); };
  const show = name => {
    for (const panel of gate.querySelectorAll('[data-auth-view]')) panel.hidden = panel.dataset.authView !== name;
    tabs.forEach(tab => tab.classList.toggle('active', tab.dataset.authPanel === name));
    setStatus('');
  };
  const displayName = user => user?.user_metadata?.full_name || user?.email || 'Cuenta';
  const profileNeedsSetup = data => !data?.onboarding_completed || !data?.first_name || !data?.last_name;
  const renderSignedIn = async user => {
    currentUser = user;
    userBadge.hidden = false; userBadge.textContent = displayName(user);
    const { data, error } = await client.from('profiles').select('first_name,last_name,phone,onboarding_completed').eq('id', user.id).maybeSingle();
    if (error) { setStatus('No se pudo leer tu perfil: ' + error.message, true); show('profile'); return; }
    if (profileNeedsSetup(data)) {
      profile.elements.firstName.value = data?.first_name || user.user_metadata?.first_name || '';
      profile.elements.lastName.value = data?.last_name || user.user_metadata?.last_name || '';
      profile.elements.phone.value = data?.phone || '';
      show('profile'); gate.hidden = false; return;
    }
    gate.hidden = true;
    window.dispatchEvent(new CustomEvent('eficia:authenticated', { detail: { user, profile: data } }));
  };
  const renderSignedOut = () => { currentUser = null; userBadge.hidden = true; gate.hidden = false; show('signin'); };

  tabs.forEach(tab => tab.addEventListener('click', () => show(tab.dataset.authPanel)));
  gate.querySelector('#googleLogin').addEventListener('click', async () => {
    setStatus('Abriendo Google…');
    const { error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + window.location.pathname } });
    if (error) setStatus(error.message, true);
  });
  signIn.addEventListener('submit', async event => {
    event.preventDefault(); setStatus('Entrando…');
    const { error } = await client.auth.signInWithPassword({ email: signIn.elements.email.value.trim(), password: signIn.elements.password.value });
    if (error) setStatus(error.message, true);
  });
  signUp.addEventListener('submit', async event => {
    event.preventDefault(); setStatus('Creando cuenta…');
    const firstName = signUp.elements.firstName.value.trim(), lastName = signUp.elements.lastName.value.trim();
    const { data, error } = await client.auth.signUp({
      email: signUp.elements.email.value.trim(), password: signUp.elements.password.value,
      options: { data: { first_name: firstName, last_name: lastName, full_name: `${firstName} ${lastName}`.trim() } },
    });
    if (error) return setStatus(error.message, true);
    if (!data.session) return setStatus('Cuenta creada. Revisa tu correo para confirmar el acceso.');
    setStatus('Cuenta creada. Completa tus datos básicos.');
  });
  profile.addEventListener('submit', async event => {
    event.preventDefault(); if (!currentUser) return;
    setStatus('Guardando perfil…');
    const firstName = profile.elements.firstName.value.trim(), lastName = profile.elements.lastName.value.trim();
    const { error } = await client.from('profiles').upsert({
      id: currentUser.id, first_name: firstName, last_name: lastName, phone: profile.elements.phone.value.trim(),
      full_name: `${firstName} ${lastName}`.trim(), onboarding_completed: true,
    });
    if (error) return setStatus(error.message, true);
    await renderSignedIn(currentUser);
  });
  gate.querySelector('#authSignOut').addEventListener('click', async () => { await client.auth.signOut(); });
  client.auth.onAuthStateChange((event, session) => { if (event === 'SIGNED_OUT' || !session) renderSignedOut(); else renderSignedIn(session.user); });
  client.auth.getSession().then(({ data }) => data.session ? renderSignedIn(data.session.user) : renderSignedOut());
})();
