
    const app=document.querySelector('#app');
    try{if(localStorage.getItem('linksight-theme')==='light')document.body.classList.add('theme-light')}catch{}
    app.addEventListener('click',e=>{const toggle=e.target.closest('#theme-toggle');if(!toggle)return;const isLight=document.body.classList.toggle('theme-light');try{localStorage.setItem('linksight-theme',isLight?'light':'dark')}catch{}toggle.setAttribute('aria-pressed',String(isLight));toggle.innerHTML=toggle.dataset.compact==='true'?(isLight?'&#9790;':'&#9728;'):(isLight?'&#9790; Modo oscuro':'&#9728; Modo claro');toggle.title=isLight?'Cambiar al modo oscuro':'Cambiar al modo claro';toggle.setAttribute('aria-label',toggle.title)});
    const paths={home:'/page',login:'/iniciar-sesion',signup:'/loginn',dashboard:'/dashboard-2',analysis:'/nuevo-analisis-2',history:'/historial-2',report:'/informe-2',settings:'/ajustes-2',profile:'/perfil'};
    const navItems=[['dashboard','▦','Panel de control'],['analysis','＋','Nuevo análisis'],['history','◷','Historial'],['report','▤','Informes'],['settings','⚙','Ajustes']];
    let toastTimer;
    function route(){let p=decodeURI(location.hash.slice(1))||paths.home;return Object.keys(paths).find(k=>paths[k]===p)||'home'}
    function go(key){location.hash=paths[key]||paths.home}
    function brand(invert=false,target=paths.home){return `<a class="brand ${invert?'brand-invert':''}" href="#${target}"><img class="brand-symbol" src="assets/linksight_simbolo.png" alt=""><span>LinkSight</span></a>`}
    function themeToggle(compact=false){const light=document.body.classList.contains('theme-light');return `<button class="btn btn-outline theme-toggle${compact?' theme-toggle-compact':''}" id="theme-toggle" data-compact="${compact}" type="button" aria-label="Cambiar tema" aria-pressed="${light}" title="Cambiar al modo ${light?'oscuro':'claro'}">${light?'&#9790;'+(compact?'':' Modo oscuro'):'&#9728;'+(compact?'':' Modo claro')}</button>`}
    function notify(message){const el=document.querySelector('#toast');el.textContent=message;el.classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.add('hidden'),3000)}
    function home(){return `<header class="site-header">${brand()}<nav class="site-nav"><a href="#video">V&iacute;deo</a><a href="#como-funciona">C&oacute;mo funciona</a><a href="#deteccion">Detecci&oacute;n</a><a href="#uso-responsable">Uso responsable</a></nav><div class="site-actions">${themeToggle()}<a class="btn btn-quiet" href="#${paths.login}">Iniciar sesi&oacute;n</a><a class="btn btn-primary" href="#${paths.signup}">Crear cuenta</a></div></header>
      <section class="hero"><div><span class="eyebrow">Nuclei + Inteligencia artificial</span><h1>Encuentra vulnerabilidades <em>antes que los atacantes.</em></h1><p class="hero-copy">LinkSight escanea tu web con Nuclei y miles de plantillas mantenidas por la comunidad. Despu&eacute;s, la IA convierte los resultados en un informe claro, priorizado y con la soluci&oacute;n para cada problema.</p><div class="hero-buttons"><a class="btn btn-primary" href="#${paths.signup}">Empieza a analizar <span>&rarr;</span></a><a class="btn btn-outline" href="#video"><span aria-hidden="true">&#9654;</span> Ver el v&iacute;deo</a></div><div class="trust-row"><span>CVEs y configuraciones</span><span>Informes con IA</span><span>Solo con autorizaci&oacute;n</span></div></div><div class="hero-visual" id="resultados"><div class="preview-top"><span>${brand()}</span><span class="pill pill-green">&#9679; Completado</span></div><div style="font:700 12px Manrope;margin:2px 0 10px">Resumen de seguridad <span class="muted" style="font:10px 'DM Sans'">&middot; ejemplo</span></div><div class="preview-metrics"><div class="preview-metric"><b style="color:#d84b55">1</b><span>Cr&iacute;ticas</span></div><div class="preview-metric"><b style="color:#e78b27">1</b><span>Altas</span></div><div class="preview-metric"><b style="color:#d9ae38">1</b><span>Medias</span></div><div class="preview-metric"><b style="color:#2e9d69">7</b><span>Correctas</span></div></div><div class="preview-chart"><div style="display:flex;justify-content:space-between;font-size:9px"><b>Hallazgos detectados</b><span class="muted">Motor: Nuclei</span></div><div class="preview-findings"><div class="finding-line"><span>Inyecci&oacute;n SQL en /login.php</span><span class="pill pill-red">Cr&iacute;tica</span></div><div class="finding-line"><span>Panel admin con clave por defecto</span><span class="pill pill-orange">Alta</span></div><div class="finding-line"><span>Cabeceras de seguridad ausentes</span><span class="pill pill-orange">Media</span></div></div><div class="ai-suggestion"><b>&#10022; Soluci&oacute;n propuesta por la IA</b><code>$pdo-&gt;prepare("SELECT &#63; WHERE email = &#63;")</code></div></div></div></section>
      <section class="video-section" id="video"><div class="video-heading"><span class="eyebrow">En 35 segundos</span><h2>Mira LinkSight en acci&oacute;n</h2><p>Del escaneo con Nuclei al informe generado con IA, con la correcci&oacute;n lista para aplicar.</p></div><div class="promo-video-frame"><video autoplay muted loop playsinline controls preload="auto" aria-label="V&iacute;deo promocional de LinkSight"><source src="/assets/LinkSight_promo.mp4" type="video/mp4">Tu navegador no puede reproducir este v&iacute;deo.</video></div></section>
      <section class="features process-section" id="como-funciona"><div class="features-head"><span class="eyebrow">En tres pasos</span><h2>As&iacute; funciona</h2><p class="page-subtitle">Sin configuraciones complicadas: indicas la web y LinkSight hace el resto.</p></div><div class="process-grid"><article class="card process-card"><span class="step-number">01</span><h3>Indica tu web</h3><p>A&ntilde;ade la URL y confirma que tienes autorizaci&oacute;n para analizarla.</p></article><article class="card process-card"><span class="step-number">02</span><h3>Escaneo con Nuclei</h3><p>Se lanzan las plantillas de Nuclei para detectar vulnerabilidades conocidas y errores de configuraci&oacute;n.</p></article><article class="card process-card"><span class="step-number">03</span><h3>Informe con IA</h3><p>La IA explica cada hallazgo, lo prioriza por riesgo y propone el c&oacute;digo o la configuraci&oacute;n para corregirlo.</p></article></div></section>
      <section class="features detection-section" id="deteccion"><div class="features-head"><span class="eyebrow">Qu&eacute; detecta</span><h2>La cobertura de Nuclei, explicada por IA</h2><p class="page-subtitle">Plantillas actualizadas por la comunidad para los problemas m&aacute;s habituales en aplicaciones web.</p></div><div class="feature-grid detection-grid"><article class="card feature"><div class="feature-icon">&#9678;</div><h3>CVEs conocidos</h3><p>Versiones de software afectadas por vulnerabilidades p&uacute;blicas.</p></article><article class="card feature"><div class="feature-icon">&#9881;</div><h3>Configuraciones incorrectas</h3><p>Cabeceras ausentes, CORS mal definido o servicios expuestos.</p></article><article class="card feature"><div class="feature-icon">&#8981;</div><h3>Exposici&oacute;n de datos</h3><p>Archivos sensibles, copias de seguridad y paneles accesibles.</p></article><article class="card feature"><div class="feature-icon">&#9887;</div><h3>Credenciales por defecto</h3><p>Paneles de administraci&oacute;n con usuarios y claves de f&aacute;brica.</p></article><article class="card feature"><div class="feature-icon">&#9888;</div><h3>Inyecciones y XSS</h3><p>Inyecci&oacute;n SQL, XSS y otros fallos explotables en la aplicaci&oacute;n.</p></article><article class="card feature"><div class="feature-icon">&#10022;</div><h3>Informes con IA</h3><p>Explicaci&oacute;n clara, nivel de riesgo y soluci&oacute;n t&eacute;cnica para cada hallazgo.</p></article></div></section>
      <section class="responsibility-wrap" id="uso-responsable"><div class="responsibility-card"><div class="responsibility-icon">&#x1F6E1;</div><div><span class="eyebrow">Uso responsable</span><p>LinkSight solo debe utilizarse para analizar sistemas propios o aquellos para los que tengas autorizaci&oacute;n expl&iacute;cita del propietario. Antes de cada an&aacute;lisis se solicita confirmar esa autorizaci&oacute;n.</p></div></div></section><section class="closing-cta"><span class="eyebrow">Empieza hoy</span><h2>&iquest;Tu web es realmente segura?</h2><p>Crea tu cuenta y lanza tu primer an&aacute;lisis.</p><a class="btn btn-primary" href="#${paths.signup}">Crear cuenta gratis <span>&rarr;</span></a></section><footer class="site-footer">${brand()}<span>&copy; 2026 LinkSight &middot; linksight.site</span></footer>`}
    function auth(signup){return `<div class="auth-page"><aside class="auth-aside">${brand(true)}<div class="auth-message"><h1>Audita la seguridad de tu web con nosotros.</h1><p>Detecta vulnerabilidades, entiende su impacto y prioriza las mejoras que debes aplicar.</p><div class="auth-benefits"><span>Análisis estáticos y dinámicos</span><span>Informes claros y accionables</span><span>Seguimiento de vulnerabilidades</span><span>Gestión de dependencias</span></div></div><div class="auth-foot">© 2025 LinkSight · Seguridad web más comprensible · <b>Versión 2026.10.30-2</b></div></aside><div class="auth-top-actions">${themeToggle(true)}<a class="auth-back" href="#${paths.home}">← Volver al inicio</a></div><section class="auth-main"><form class="auth-box" data-form="${signup?'signup':'login'}"><h2>${signup?'Crear cuenta':'Iniciar sesión'}</h2><p>${signup?'Empieza a proteger tus proyectos.':'Accede a tu panel de seguridad.'}</p>${signup?`<div class="field"><label for="name">Nombre completo</label><input id="name" name="name" placeholder="Tu nombre" required></div>`:''}<div class="field"><label for="email">Correo electrónico</label><input id="email" type="email" name="email" placeholder="nombre@empresa.com" required></div><div class="field"><label for="password">Contraseña</label><input id="password" type="password" name="password" placeholder="${signup?'Mínimo 8 caracteres':'Tu contraseña'}" minlength="8" required></div>${signup?`<div class="field"><label for="confirm">Confirmar contraseña</label><input id="confirm" type="password" name="confirm" placeholder="Repite tu contraseña" minlength="8" required></div><label class="checkline"><input type="checkbox" required><span>He leído y acepto las <a class="text-link" href="#">condiciones de uso</a> y la política de privacidad.</span></label>`:`<div class="auth-meta"><label class="checkline"><input type="checkbox"><span>Recordarme</span></label><a class="text-link" href="#" data-action="forgot">¿Has olvidado tu contraseña?</a></div>`}<button class="btn btn-primary auth-submit" type="submit">${signup?'Crear cuenta':'Iniciar sesión'}</button><div class="auth-switch">${signup?'¿Ya tienes cuenta?':'¿Todavía no tienes cuenta?'} <a href="#${signup?paths.login:paths.signup}">${signup?'Inicia sesión':'Regístrate'}</a></div></form></section></div>`}
    function navLink(item,current){return `<a class="nav-link ${item[0]===current?'active':''}" href="#${paths[item[0]]}"><span class="nav-icon">${item[1]}</span>${item[2]}</a>`}
    function shell(current,body){return `<div class="app-shell"><header class="topbar"><div class="top-left"><button class="icon-btn mobile-menu" aria-label="Abrir menú" data-action="menu">☰</button>${brand(false,paths.dashboard)}<span class="top-divider"></span><span class="top-crumb">${navItems.find(x=>x[0]===current)?.[2]||'Mi perfil'}</span></div><div class="top-right">${themeToggle(true)}<button class="icon-btn" title="Notificaciones" data-action="notifications">♧</button><div class="profile-wrap"><button class="avatar" data-action="profile-menu">A</button><div class="profile-menu hidden" id="profile-menu"><a href="#${paths.profile}">Mi perfil</a><a href="#${paths.settings}">Ajustes</a><a href="#${paths.dashboard}">Panel de control</a><button class="logout" data-action="logout">Cerrar sesión</button></div></div></div></header><aside class="sidebar" id="sidebar"><div class="side-label">Menú principal</div>${navItems.map(i=>navLink(i,current)).join('')}<div class="side-bottom"><div class="side-label">Cuenta</div>${navLink(['profile','◉','Mi perfil'],current)}<div class="support-card"><b>¿Necesitas ayuda?</b><p>Consulta nuestra guía o contacta con soporte.</p><a href="#" data-action="help">Centro de ayuda →</a></div></div></aside><section class="workspace"><div class="content">${body}</div></section></div>`}
    const scans=[['LS-2025-084','tienda-ejemplo.es','Completo','28 oct 2025','14','Alta','Completado'],['LS-2025-083','api.empresa.com','Dinámico','26 oct 2025','8','Media','Completado'],['LS-2025-082','portal.demo.es','Estático','24 oct 2025','3','Baja','Completado'],['LS-2025-081','tienda-ejemplo.es','Completo','21 oct 2025','17','Crítica','Completado'],['LS-2025-080','app.ejemplo.net','Dinámico','18 oct 2025','6','Media','Completado']];
    function severityPill(s){return `<span class="pill ${s==='Crítica'?'pill-red':s==='Alta'?'pill-orange':s==='Media'?'pill-orange':'pill-green'}">${s}</span>`}
    function scanTable(rows=scans){return `<div class="table-wrap"><table class="data-table"><thead><tr><th>ID</th><th>Sitio web</th><th>Tipo</th><th>Fecha</th><th>Hallazgos</th><th>Severidad máx.</th><th>Estado</th><th></th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${r[0]}</td><td class="url-cell">${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td><td>${severityPill(r[5])}</td><td><span class="pill pill-green">● ${r[6]}</span></td><td><a class="text-link" href="#${paths.report}" data-report="${i}">Ver informe</a></td></tr>`).join('')}</tbody></table></div>`}
   function dashboard(){return shell('dashboard',`<div class="content-header"><div><h1 class="page-title">Panel de control</h1><p class="page-subtitle">Resumen del estado de seguridad de tus proyectos.</p></div><div class="header-actions"><a class="btn btn-primary" href="#${paths.analysis}">＋ Nuevo análisis</a></div></div><div class="stats-grid"><article class="card stat-card"><div class="stat-top"><span>Análisis realizados</span><span class="stat-icon">⌕</span></div><div class="stat-value">0</div><div class="stat-note">Total de análisis</div></article><article class="card stat-card"><div class="stat-top"><span>Vulnerabilidades críticas</span><span class="stat-icon" style="color:var(--red);background:#fff0f0">!</span></div><div class="stat-value">0</div><div class="stat-note">En los análisis visibles</div></article><article class="card stat-card"><div class="stat-top"><span>Dependencias vulnerables</span><span class="stat-icon" style="color:var(--orange);background:#fff5e8">⌘</span></div><div class="stat-value">0</div><div class="stat-note">Registradas en análisis</div></article></div><div class="dash-grid"><article class="card card-pad" id="dashboard-severity"><div class="card-heading"><div><h3>Hallazgos por severidad</h3><p>Vulnerabilidades detectadas en tus análisis</p></div></div><div class="severity-list"><div class="severity-row"><span>Crítica</span><div class="bar"><i style="width:0%;background:#d94f58"></i></div><b>0</b></div><div class="severity-row"><span>Alta</span><div class="bar"><i style="width:0%;background:#ef902d"></i></div><b>0</b></div><div class="severity-row"><span>Media</span><div class="bar"><i style="width:0%;background:#e5b344"></i></div><b>0</b></div><div class="severity-row"><span>Baja</span><div class="bar"><i style="width:0%;background:#36a575"></i></div><b>0</b></div></div></article><article class="card card-pad" id="dashboard-types"><div class="card-heading"><div><h3>Tipos de vulnerabilidad</h3><p>Distribución de hallazgos</p></div></div><div class="severity-list"><p class="muted tiny">Aún no hay hallazgos registrados.</p></div></article></div><div class="dash-grid"><article class="card card-pad" id="dashboard-recent"><div class="card-heading"><div><h3>Últimos análisis</h3><p>Actividad reciente en tus proyectos</p></div><a class="text-link tiny" href="#${paths.history}">Ver historial →</a></div><p class="muted tiny">Todavía no hay análisis</p></article></div>`)}
    function analysis(){return shell('analysis',`<div class="content-header"><div><h1 class="page-title">Nuevo análisis</h1><p class="page-subtitle">Configura la auditoría de seguridad de tu sitio web.</p></div><a class="btn btn-outline" href="#${paths.history}">Ver historial</a></div><form id="analysis-form"><div class="analysis-grid"><div><section class="card form-section"><h3>Objetivo del análisis</h3><p>Indica qué web quieres revisar y cómo quieres analizarla.</p><div class="form-grid"><div class="field full"><label for="url">URL del sitio web</label><input id="url" type="url" placeholder="https://www.ejemplo.com" required></div><div class="field"><label for="scan-type">Tipo de análisis</label><select id="scan-type"><option>Completo</option><option>Dinámico</option></select></div><div class="field"><label for="scan-name">Nombre del análisis</label><input id="scan-name" placeholder="Ej. Auditoría octubre"></div></div></section><section class="card form-section"><h3>Perfil de escaneo</h3><p>Elige cuánto tiempo y profundidad quieres dedicar al análisis.</p><div class="scan-profile-grid"><label class="scan-profile"><input type="radio" name="scan-profile" value="express"><span><b>Express <em>· hasta 15 min</em></b><small>Rápido. Solo altas y críticas, sin pruebas intrusivas ni cabeceras.</small></span></label><label class="scan-profile"><input type="radio" name="scan-profile" value="normal" checked><span><b>Normal <em>· hasta 1 h</em></b><small>Todas las severidades. Incluye pruebas intrusivas y de fuzzing.</small></span></label><label class="scan-profile"><input type="radio" name="scan-profile" value="profundo"><span><b>Profundo <em>· hasta 2 h</em></b><small>Como Normal, más lento y con 2 reintentos. Para webs con WAF.</small></span></label></div></section><section class="card form-section"><h3>Módulos de seguridad</h3><p>Selecciona las comprobaciones que quieres incluir.</p><div class="module-grid"><label class="module"><input type="checkbox" checked><span><b>Análisis estático</b><small>Revisión del código y configuración</small></span></label><label class="module"><input type="checkbox" checked><span><b>Análisis dinámico</b><small>Pruebas sobre la aplicación activa</small></span></label><label class="module"><input type="checkbox" checked><span><b>Dependencias</b><small>Detección de paquetes vulnerables</small></span></label><label class="module"><input type="checkbox"><span><b>Cabeceras y SSL</b><small>Configuración del servidor y TLS</small></span></label></div><div class="field"><label for="source">Código fuente (opcional)</label><input id="source" type="text" placeholder="URL del repositorio o ruta del proyecto"><small class="muted tiny">Añade un repositorio para incluir el análisis de código.</small></div></section><section class="card form-section"><h3>Validación con IA</h3><p>Usa una revisión adicional para reducir falsos positivos y priorizar correcciones.</p><label class="checkline"><input id="ai-validate" type="checkbox" checked><span>Activar validación inteligente de hallazgos</span></label><div class="notice">La validación añade contexto y recomendaciones a los resultados. El análisis puede tardar unos minutos.</div></section><section class="card form-section"><label class="checkline"><input type="checkbox" required><span>Confirmo que tengo autorización para analizar este sitio web.</span></label></section></div><aside class="card summary-card"><h3>Resumen del análisis</h3><div class="summary-row"><span>Objetivo</span><b id="summary-url">Pendiente</b></div><div class="summary-row"><span>Tipo</span><b id="summary-type">Completo</b></div><div class="summary-row"><span>Perfil</span><b id="summary-profile">Normal · hasta 1 h</b></div><div class="summary-row"><span>Módulos</span><b id="summary-modules">3 seleccionados</b></div><div class="summary-total">El análisis revisará el objetivo indicado y mostrará los hallazgos en tu historial.</div><button class="btn btn-primary" type="submit">Iniciar análisis →</button><button class="btn btn-quiet" type="button" style="width:100%" data-action="save-draft">Guardar como borrador</button></aside></div></form>`)}
    function history(){return shell('history',`<div class="content-header"><div><h1 class="page-title">Historial de análisis</h1><p class="page-subtitle">Consulta y compara los análisis realizados en tus proyectos.</p></div><a class="btn btn-primary" href="#${paths.analysis}">＋ Nuevo análisis</a></div><section class="card history-card"><div class="history-toolbar"><div class="toolbar"><label class="searchbox"><input id="history-search" placeholder="Buscar por web o ID..."></label><select class="filter-select" id="type-filter"><option value="">Todos los tipos</option><option>Completo</option><option>Estático</option><option>Dinámico</option></select><select class="filter-select" id="severity-filter"><option value="">Cualquier severidad</option><option>Crítica</option><option>Alta</option><option>Media</option><option>Baja</option></select></div><button class="btn btn-outline btn-small" data-action="export">↓ Exportar CSV</button></div><div id="history-table">${scanTable()}</div><div class="pagination"><button>‹</button><button class="selected">1</button><button>2</button><button>3</button><button>›</button></div></section>`)}
   function report(){return shell('report',`<div class="content-header"><div><h1 class="page-title">Informes</h1><p class="page-subtitle">Informes generados a partir de análisis y hallazgos guardados.</p></div><div class="toolbar"><button class="btn btn-outline btn-small" data-action="markdown">↓ Markdown</button><button class="btn btn-primary btn-small" data-action="pdf">↓ Imprimir / PDF</button></div></div><div class="reports-layout"><section class="card report-list"><div class="card-heading"><div><h3>Informes guardados</h3><p>Cargando informes…</p></div></div></section><section class="card report-detail"><p class="muted">Los informes se cargarán desde MariaDB.</p></section></div>`)}
    function settings(){return shell('settings',`<div class="content-header"><div><h1 class="page-title">Ajustes</h1><p class="page-subtitle">Gestiona tu perfil, integraciones y preferencias de seguridad.</p></div><button class="btn btn-primary" data-action="save-settings">Guardar cambios</button></div><div class="settings-grid"><section class="card setting-card"><h3>Perfil</h3><p>Información básica de tu cuenta.</p><div class="form-grid"><div class="field"><label>Nombre</label><input value="Aleix"></div><div class="field"><label>Apellidos</label><input value="Usuario"></div><div class="field full"><label>Correo electrónico</label><input type="email" value="aleix@ejemplo.com"></div><div class="field full"><label>Zona horaria</label><select><option>Europe/Madrid (UTC+1)</option><option>UTC</option></select></div></div></section><section class="card setting-card"><h3>Conexión con el bastión</h3><p>Configura la conexión segura con tu infraestructura.</p><div class="setting-row"><span>Estado de conexión<small>Última comprobación hace 2 min</small></span><span class="pill pill-green">Conectado</span></div><div class="field"><label>Dirección del bastión</label><input value="bastion.linksight.local"></div><div class="field"><label>Puerto</label><input value="22"></div><button class="btn btn-outline btn-small" data-action="check-connection">Probar conexión</button></section><section class="card setting-card"><h3>Integraciones disponibles</h3><p>Conecta las herramientas de tu equipo.</p>${['GitHub','GitLab','Jira'].map((n,i)=>`<div class="setting-row"><span>${n}<small>${i===0?'Repositorio de código':'Gestión de proyectos'}</small></span><button class="btn btn-outline btn-small" data-action="integration">${i===0?'Conectado':'Conectar'}</button></div>`).join('')}</section><section class="card setting-card"><h3>Informes y notificaciones</h3><p>Personaliza cómo recibes los resultados.</p>${[['Informe en PDF','Incluir resumen ejecutivo'],['Notificaciones por correo','Al finalizar un análisis'],['Alertas críticas','Avisar si se detecta un riesgo crítico']].map((x,i)=>`<div class="setting-row"><span>${x[0]}<small>${x[1]}</small></span><input class="toggle" type="checkbox" ${i!==1?'checked':''}></div>`).join('')}</section><section class="card setting-card"><h3>Seguridad de la cuenta</h3><p>Protege el acceso a tu cuenta de LinkSight.</p><div class="setting-row"><span>Verificación en dos pasos<small>Añade una capa extra de seguridad</small></span><input class="toggle" type="checkbox"></div><div class="field"><label>Sesiones abiertas</label><div class="list-item"><span>Este dispositivo · Madrid, España</span><span class="pill pill-green">Activa</span></div></div><button class="btn btn-outline btn-small" data-action="password">Cambiar contraseña</button></section></div>`)}
   function profile(){return shell('profile',`<div class="content-header"><div><h1 class="page-title">Mi perfil</h1><p class="page-subtitle">Consulta tus datos personales y la actividad de tu cuenta.</p></div></div><div class="profile-grid"><section class="card profile-card"><img class="profile-big" id="profile-photo" src="/assets/avatar-default.svg" alt="Foto de perfil" style="object-fit:cover"><h2>Cargando perfil…</h2><p></p><div class="profile-facts"><div class="profile-fact"><span>Miembro desde</span><b>—</b></div><div class="profile-fact"><span>Análisis realizados</span><b>—</b></div><div class="profile-fact"><span>Proyectos</span><b>—</b></div><div class="profile-fact"><span>Último acceso</span><b>—</b></div></div><button class="btn btn-danger btn-small" style="margin-top:14px" data-action="logout">Cerrar sesión</button></section><div class="profile-panels"><section class="card setting-card"><h3>Información personal</h3><p>Datos asociados a tu cuenta.</p><div class="form-grid"><div class="field"><label>Nombre</label><input readonly></div><div class="field"><label>Apellidos</label><input readonly></div><div class="field"><label>Correo electrónico</label><input readonly></div><div class="field"><label>Rol</label><input readonly></div></div></section><section class="card setting-card"><h3>Seguridad</h3><p>Sesiones activas de la cuenta.</p><div class="setting-row"><span>Cargando sesiones…<small></small></span></div></section></div></div>`)}
    function render(){const key=route();document.title=`${key==='home'?'Seguridad web':({login:'Iniciar sesión',signup:'Crear cuenta',dashboard:'Panel de control',analysis:'Nuevo análisis',history:'Historial',report:'Informes',settings:'Ajustes',profile:'Mi perfil'}[key]||'LinkSight')} · LinkSight`;app.innerHTML=key==='home'?home():key==='login'?auth(false):key==='signup'?auth(true):key==='dashboard'?dashboard():key==='analysis'?analysis():key==='history'?history():key==='report'?report():key==='settings'?settings():profile();if(key==='home'){const video=app.querySelector('.promo-video-frame video');if(video){video.autoplay=true;video.loop=true;video.muted=true;video.defaultMuted=true;video.playsInline=true;const startVideo=()=>{if(document.visibilityState==='visible')video.play().catch(()=>{})};video.addEventListener('canplay',startVideo,{once:true});video.addEventListener('ended',()=>{video.currentTime=0;startVideo()});startVideo()}}window.scrollTo(0,0)}
    app.addEventListener('submit',e=>{const form=e.target;if(form.matches('#analysis-form,form[data-form]'))return;e.preventDefault();if(form.id==='analysis-form'){const url=document.querySelector('#url').value;notify(`Análisis de ${url} añadido a la cola.`);setTimeout(()=>go('history'),900)}else if(form.dataset.form==='signup'){const d=new FormData(form);if(d.get('password')!==d.get('confirm')){notify('Las contraseñas no coinciden.');return}notify('Cuenta creada. Ya puedes iniciar sesión.');setTimeout(()=>go('login'),900)}else if(form.dataset.form==='login'){notify('Sesión iniciada. Bienvenido a LinkSight.');setTimeout(()=>go('dashboard'),700)}});
    app.addEventListener('input',e=>{if(e.target.id==='url')document.querySelector('#summary-url').textContent=e.target.value||'Pendiente';if(e.target.id==='scan-type')document.querySelector('#summary-type').textContent=e.target.value;if(e.target.matches('.module input'))document.querySelector('#summary-modules').textContent=`${document.querySelectorAll('.module input:checked').length} seleccionados`;if(e.target.id?.startsWith('history-')||e.target.id==='type-filter'||e.target.id==='severity-filter')filterHistory()});
    app.addEventListener('change',e=>{if(e.target.id==='scan-type')document.querySelector('#summary-type').textContent=e.target.value;if(e.target.matches('.module input'))document.querySelector('#summary-modules').textContent=`${document.querySelectorAll('.module input:checked').length} seleccionados`;if(['history-search','type-filter','severity-filter'].includes(e.target.id))filterHistory()});
    function filterHistory(){const q=(document.querySelector('#history-search')?.value||'').toLowerCase(),t=document.querySelector('#type-filter')?.value||'',s=document.querySelector('#severity-filter')?.value||'';const rows=scans.filter(r=>(!q||r[0].toLowerCase().includes(q)||r[1].toLowerCase().includes(q))&&(!t||r[2]===t)&&(!s||r[5]===s));const el=document.querySelector('#history-table');if(el)el.innerHTML=rows.length?scanTable(rows):'<p class="muted tiny" style="padding:20px">No hay análisis que coincidan con los filtros.</p>'}
    app.addEventListener('click',e=>{const action=e.target.closest('[data-action]')?.dataset.action;if(action==='save-draft')return;if(action==='menu')document.querySelector('#sidebar')?.classList.toggle('open');if(action==='profile-menu')document.querySelector('#profile-menu')?.classList.toggle('hidden');if(action==='notifications')notify('No tienes notificaciones nuevas.');if(action==='help')notify('El centro de ayuda estará disponible pronto.');if(action==='logout'){notify('Has cerrado la sesión.');setTimeout(()=>go('home'),700)}if(action==='save-settings')notify('Tus ajustes se han guardado.');if(action==='check-connection')notify('Conexión con el bastión verificada.');if(action==='integration')notify('Integración lista para configurar.');if(action==='save-draft')notify('Análisis guardado como borrador.');if(action==='password')notify('Te enviaremos instrucciones para cambiar tu contraseña.');if(action==='edit-profile')notify('Puedes editar tus datos desde Ajustes.');if(action==='forgot') {e.preventDefault();notify('Te enviaremos un enlace para restablecer la contraseña.')}if(action==='export')exportCSV();if(action==='pdf'||action==='markdown')notify('La descarga del informe estará disponible al conectar el servicio de análisis.');const item=e.target.closest('[data-report-item]');if(item){document.querySelectorAll('[data-report-item]').forEach(x=>x.classList.remove('selected'));item.classList.add('selected');notify('Informe seleccionado.')}const reportLink=e.target.closest('[data-report]');if(reportLink){sessionStorage.setItem('selectedReport',reportLink.dataset.report)}});
    function exportCSV(){const rows=[['ID','Sitio web','Tipo','Fecha','Hallazgos','Severidad','Estado'],...scans];const csv=rows.map(r=>r.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='linksight-historial.csv';a.click();URL.revokeObjectURL(a.href);notify('Historial exportado en CSV.')}
    window.addEventListener('hashchange',render);if(!location.hash)location.hash=paths.home;else render();
  
  // The static screens above are the presentation layer. This layer hydrates
  // private views from the PHP API and keeps form actions tied to MariaDB.
  let csrfToken = '';
  let liveScans = [];
  let selectedReport = null;
  let editingDraftId = null;
  const protectedRoutes = new Set(['dashboard','analysis','history','report','settings','profile']);
  const h = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const typeLabel = value => ({completo:'Completo',estatico:'Estático',dinamico:'Dinámico'}[value] || value || '—');
  const stateLabel = value => ({pendiente:'Pendiente',en_curso:'En curso',completado:'Completado',fallido:'Fallido'}[value] || value || '—');
  const severityLabel = value => ({critica:'Crítica',alta:'Alta',media:'Media',baja:'Baja'}[value] || value || '—');
  const prettyDate = value => value ? new Intl.DateTimeFormat('es-ES',{dateStyle:'medium',timeStyle:'short'}).format(new Date(String(value).replace(' ','T'))) : '—';
  // --- Escáner (Nuclei + IA) ---
  // Copia de la configuración del escáner (worker.py: TAGS_MODULO y PERFILES). Si cambia allí, actualizar aquí.
  const scanModules=[['Inyección SQL','Parámetros y formularios vulnerables a SQLi','sqli'],['XSS (Cross-Site Scripting)','Reflexión de código en las respuestas','xss'],['Path traversal','Acceso a ficheros fuera de la web','lfi'],['Open redirect','Redirecciones a dominios externos','redirect'],['Cabeceras de seguridad HTTP','Cabeceras y otras configuraciones inseguras','misconfig']];
  const nucleiProfiles={
    express:{severities:'crítica y alta',rate:150,conc:25,timeout:5,retries:0,max:'15 min',intrusive:false,headers:false},
    normal:{severities:'baja, media, alta y crítica',rate:50,conc:10,timeout:10,retries:0,max:'1 h',intrusive:true,headers:true},
    profundo:{severities:'baja, media, alta y crítica',rate:25,conc:5,timeout:15,retries:2,max:'2 h',intrusive:true,headers:true}
  };
  function renderNucleiPlan(){
    const box=document.querySelector('#nuclei-plan');if(!box)return;
    const profile=document.querySelector('input[name="scan-profile"]:checked')?.value||'normal';const cfg=nucleiProfiles[profile]||nucleiProfiles.normal;
    // Express no revisa cabeceras: se oculta la casilla y se recuerda su estado para cuando se vuelva a otro perfil.
    const headersCard=document.querySelector('.module[data-module="Cabeceras de seguridad HTTP"]');
    if(headersCard){const input=headersCard.querySelector('input');
      if(!cfg.headers&&!headersCard.classList.contains('hidden')){headersCard.dataset.wasChecked=String(input.checked);input.checked=false;headersCard.classList.add('hidden')}
      else if(cfg.headers&&headersCard.classList.contains('hidden')){headersCard.classList.remove('hidden');input.checked=headersCard.dataset.wasChecked!=='false'}}
    const summary=document.querySelector('#summary-modules');if(summary)summary.textContent=`${document.querySelectorAll('.module input:checked').length} seleccionados`;
    const checked=new Set([...document.querySelectorAll('.module:not(.hidden) input:checked')].map(input=>input.closest('.module')?.dataset.module));
    const active=scanModules.filter(([name])=>checked.has(name));
    const rows=active.map(([name,,tag])=>`<li class="plan-on"><span>✔</span><b>${h(name)}</b> <small>plantillas <code>${h(tag)}</code>${tag==='misconfig'?' · cabeceras ausentes, listados de directorios, paneles y ficheros expuestos (incluye avisos informativos)':''}</small></li>`);
    const facts=[`Severidad <b>${cfg.severities}</b>`,cfg.intrusive?'incluye pruebas intrusivas y de fuzzing':'sin pruebas intrusivas, de fuzzing ni de DoS',`${cfg.rate} peticiones/s · ${cfg.conc} en paralelo`,`espera ${cfg.timeout} s por respuesta`,cfg.retries?`${cfg.retries} reintentos`:'sin reintentos',`máx. <b>${cfg.max}</b>`];
    box.innerHTML=`<h4>Qué revisará Nuclei · Perfil ${h(profileLabel(profile))}</h4>${rows.length?`<ul class="nuclei-plan-list">${rows.join('')}</ul>`:'<p class="plan-warning">Con esta selección Nuclei no ejecutaría ninguna prueba: marca al menos un módulo.</p>'}<p class="tiny">${facts.join(' · ')}</p>${cfg.intrusive?'<p class="plan-warning">⚠ Este perfil lanza pruebas intrusivas y de fuzzing que pueden crear datos o cargar la web. Úsalo solo en webs propias o con autorización expresa.</p>':''}`;
  }

  const scanProfiles={express:['Express','hasta 15 min'],normal:['Normal','hasta 1 h'],profundo:['Profundo','hasta 2 h']};
  const profileLabel = value => scanProfiles[value]?.[0] || value || '—';
  const stateClass = value => value==='completado'?'pill-green':value==='fallido'?'pill-red':'pill-purple';
  const severityClass = value => value==='critica'?'pill-red':value==='alta'||value==='media'?'pill-orange':'pill-green';
  const findingStateLabel = value => ({abierto:'Abierto',corregido:'Corregido',falso_positivo:'Falso positivo'}[value] || value || '—');
  const isRunning = value => value==='pendiente'||value==='en_curso';
  const evidenceLabels={nombre:'Nombre',descripcion:'Descripción',template:'Plantilla',matcher:'Matcher',extraido:'Datos extraídos',referencias:'Referencias',cwe_id:'CWE',texto:'Evidencia'};
  // Todo el texto del escáner y de la IA es no confiable: se escapa con h() ANTES de añadir
  // un conjunto cerrado de etiquetas. Nunca se deja pasar HTML del origen ni se generan enlaces.
  function safeMarkdown(source){
    const inline=text=>String(text).split(/(`[^`\n]+`)/).map(part=>/^`[^`\n]+`$/.test(part)?`<code>${h(part.slice(1,-1))}</code>`:h(part).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')).join('');
    const out=[];let para=[],list=null,code=null;
    const flushPara=()=>{if(para.length){out.push(`<p>${para.map(inline).join('<br>')}</p>`);para=[]}};
    const flushList=()=>{if(list){out.push(`<${list.tag}>${list.items.map(item=>`<li>${inline(item)}</li>`).join('')}</${list.tag}>`);list=null}};
    for(const line of String(source??'').replace(/\r\n?/g,'\n').split('\n')){
      if(code!==null){if(/^\s*(```|~~~)/.test(line)){out.push(`<pre><code>${h(code.join('\n'))}</code></pre>`);code=null}else code.push(line);continue}
      if(/^\s*(```|~~~)/.test(line)){flushPara();flushList();code=[];continue}
      if(/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)){flushPara();flushList();out.push('<hr>');continue}
      const heading=line.match(/^\s{0,3}(#{1,6})\s+(.*)$/);
      if(heading){flushPara();flushList();const tag=heading[1].length<=2?'h4':'h5';out.push(`<${tag}>${inline(heading[2].replace(/\s+#+\s*$/,''))}</${tag}>`);continue}
      const bullet=line.match(/^\s*[-*+]\s+(.*)$/),numbered=line.match(/^\s*\d+[.)]\s+(.*)$/);
      if(bullet||numbered){flushPara();const tag=bullet?'ul':'ol';if(!list||list.tag!==tag){flushList();list={tag,items:[]}}list.items.push((bullet||numbered)[1]);continue}
      if(!line.trim()){flushPara();flushList();continue}
      if(list&&/^\s{2,}\S/.test(line)){list.items[list.items.length-1]+=' '+line.trim();continue}
      flushList();para.push(line.replace(/^\s*>\s?/,'').trim());
    }
    if(code!==null)out.push(`<pre><code>${h(code.join('\n'))}</code></pre>`);
    flushPara();flushList();return out.join('');
  }
  function safeLink(value){
    const text=String(value??'');
    try{const url=new URL(text);if(url.protocol==='http:'||url.protocol==='https:')return `<a class="text-link break-text" href="${h(url.href)}" target="_blank" rel="noopener noreferrer">${h(text)}</a>`}catch{}
    return `<span class="break-text">${h(text)}</span>`;
  }
  function evidenceValue(key,value){
    if(value===null||value===undefined||value===''||(Array.isArray(value)&&!value.length))return '<span class="muted">—</span>';
    if(Array.isArray(value))return `<ul class="evidence-list">${value.map(item=>`<li>${key==='referencias'?safeLink(item):`<code class="break-text">${h(typeof item==='object'?JSON.stringify(item):item)}</code>`}</li>`).join('')}</ul>`;
    if(typeof value==='object')return `<pre class="evidence-pre">${h(JSON.stringify(value,null,2))}</pre>`;
    if(key==='referencias')return safeLink(value);
    if(['matcher','extraido','texto'].includes(key))return `<pre class="evidence-pre">${h(value)}</pre>`;
    return `<span class="break-text">${h(value)}</span>`;
  }
  function evidenceObject(finding){return finding.evidencia&&typeof finding.evidencia==='object'&&!Array.isArray(finding.evidencia)?finding.evidencia:{texto:String(finding.evidencia??'')}}
  function orderedEvidenceKeys(evidence){return [...Object.keys(evidenceLabels).filter(k=>Object.hasOwn(evidence,k)),...Object.keys(evidence).filter(k=>!Object.hasOwn(evidenceLabels,k))]}
  function findingDetail(finding){
    const evidence=evidenceObject(finding);
    return `<div class="finding-body"><p class="tiny"><b>URL afectada:</b> <span class="break-text">${h(finding.archivo||'—')}</span></p><h4>Evidencia</h4><dl class="evidence">${orderedEvidenceKeys(evidence).map(k=>`<dt>${h(evidenceLabels[k]||k)}</dt><dd>${evidenceValue(k,evidence[k])}</dd>`).join('')}</dl>${finding.explicacion_ia?`<h4>Explicación (IA)</h4><div class="md-text">${safeMarkdown(finding.explicacion_ia)}</div>`:''}${finding.correccion_ia?`<h4>Corrección propuesta (IA)</h4><div class="md-text">${safeMarkdown(finding.correccion_ia)}</div>`:''}${!finding.explicacion_ia&&!finding.correccion_ia?'<p class="tiny muted">Este hallazgo no tiene explicación ni corrección de la IA.</p>':''}</div>`;
  }
  function findingsTable(list,falsePositives=false){
    return `<div class="table-wrap${falsePositives?' is-fp':''}"><table class="data-table findings-table"><thead><tr><th>Severidad</th><th>Tipo</th><th>CWE</th><th>URL afectada</th><th>Estado</th><th>IA</th><th class="no-print"></th></tr></thead><tbody>${list.map(finding=>{const id=Number(finding.id_hallazgo);return `<tr><td><span class="pill ${severityClass(finding.severidad)}">${h(severityLabel(finding.severidad))}</span></td><td>${h(finding.tipo)}</td><td>${finding.cwe?h(finding.cwe):'—'}</td><td class="finding-url" title="${h(finding.archivo||'')}">${h(finding.archivo||'—')}</td><td>${h(findingStateLabel(finding.estado))}</td><td>${Number(finding.validado_ia)?'<span class="pill pill-purple">Validado</span>':'<span class="tiny muted">No</span>'}</td><td class="no-print"><button class="btn btn-quiet btn-small" type="button" data-action="toggle-finding" data-finding-id="${id}" aria-expanded="false" aria-controls="finding-${id}">Ver detalle</button></td></tr><tr class="finding-detail" id="finding-${id}" hidden><td colspan="7">${findingDetail(finding)}</td></tr>`}).join('')}</tbody></table></div>`;
  }
  function runningText(analysis){
    const limit=scanProfiles[analysis.perfil]?.[1]||'';
    return analysis.estado==='pendiente'
      ? `<b>En cola.</b> El escáner lo recogerá en unos segundos. Esta página se actualiza sola cada 10 s.`
      : `<b>En curso.</b> El escáner está analizando el objetivo (perfil ${h(profileLabel(analysis.perfil))}${limit?`, ${h(limit)}`:''}). Esta página se actualiza sola cada 10 s.`;
  }
  // Polling: una petición cada 10 s (sin solapes) mientras el análisis esté pendiente o en curso.
  let pollTimer=null,pollId=null;
  function stopPolling(){clearTimeout(pollTimer);pollTimer=null;pollId=null}
  function startPolling(id){
    stopPolling();pollId=Number(id);
    const tick=async()=>{
      if(route()!=='report'||pollId!==Number(id)){if(pollId===Number(id))stopPolling();return}
      try{
        const {status}=await api('analysis-status',{query:`&id=${encodeURIComponent(id)}`});
        if(route()!=='report'||pollId!==Number(id))return;
        if(!isRunning(status.estado)){stopPolling();await loadReport(id);notify(status.estado==='completado'?'Análisis completado.':'El análisis ha terminado como fallido.');refreshReportListState(id,status.estado);return}
        const pill=document.querySelector('#report-state');if(pill){pill.className=`pill ${stateClass(status.estado)}`;pill.textContent=stateLabel(status.estado)}
        if(status.estado!=='pendiente')document.querySelector('#cancel-analysis')?.remove();
        const notice=document.querySelector('#run-notice');if(notice)notice.innerHTML=runningText(status);
        refreshReportListState(id,status.estado);
      }catch(error){if(error.status===401){stopPolling();go('login');return}if(error.status===404||error.status===403){stopPolling();showError(error);return}}
      if(pollId===Number(id))pollTimer=setTimeout(tick,10000);
    };
    pollTimer=setTimeout(tick,10000);
  }
  function refreshReportListState(id,state){const pill=document.querySelector(`.report-item[data-analysis-id="${Number(id)}"][data-simulated="0"] .report-state`);if(pill){pill.className=`pill report-state ${stateClass(state)}`;pill.textContent=stateLabel(state)}}
  // Exportación Markdown: el texto no confiable se escapa para que un visor no interprete HTML ni enlaces.
  const mdEscape = value => String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/[\[\]]/g,'\\$&');
  const mdLine = value => mdEscape(value).replace(/\s+/g,' ').trim();
  const mdFence = value => {const text=String(value??'');const size=Math.max(3,...(text.match(/`+/g)||[]).map(x=>x.length+1));const fence='`'.repeat(size);return `${fence}\n${text}\n${fence}`};
  function findingMarkdown(finding,index){
    const evidence=evidenceObject(finding);
    const evidenceLines=orderedEvidenceKeys(evidence).map(k=>{const label=mdLine(evidenceLabels[k]||k),value=evidence[k];
      if(Array.isArray(value))return `- **${label}:**${value.length?'\n'+value.map(item=>`  - ${mdLine(typeof item==='object'?JSON.stringify(item):item)}`).join('\n'):' —'}`;
      if(value&&typeof value==='object')return `- **${label}:**\n\n${mdFence(JSON.stringify(value,null,2))}\n`;
      if(['matcher','extraido','texto'].includes(k)&&String(value??'')!=='')return `- **${label}:**\n\n${mdFence(value)}\n`;
      return `- **${label}:** ${mdLine(value)||'—'}`}).join('\n');
    return `### ${index}. ${severityLabel(finding.severidad)} · ${mdLine(finding.tipo)}${finding.cwe?` · ${mdLine(finding.cwe)}`:''}\n\n- **URL afectada:** ${mdLine(finding.archivo||'—')}\n- **Estado:** ${findingStateLabel(finding.estado)}\n- **Validado por IA:** ${Number(finding.validado_ia)?'Sí':'No'}\n\n#### Evidencia\n\n${evidenceLines}\n${finding.explicacion_ia?`\n#### Explicación (IA)\n\n${mdEscape(finding.explicacion_ia)}\n`:''}${finding.correccion_ia?`\n#### Corrección propuesta (IA)\n\n${mdEscape(finding.correccion_ia)}\n`:''}`;
  }
  function reportMarkdown(data){
    const a=data.analysis,f=data.findings||[],c=data.counts||{};
    const real=f.filter(x=>x.estado!=='falso_positivo'),fp=f.filter(x=>x.estado==='falso_positivo');
    return `# Informe de seguridad · ${mdLine(a.codigo)}\n\n- **Sitio:** ${mdLine(a.objetivo)}\n- **Tipo:** ${typeLabel(a.tipo)}\n- **Perfil:** ${profileLabel(a.perfil)}\n- **Estado:** ${stateLabel(a.estado)}\n- **Creado:** ${prettyDate(a.creado_en)}\n- **Finalizado:** ${prettyDate(a.finalizado_en)}\n\n## Resumen ejecutivo\n\n${data.summary?.resumen_ejecutivo?mdEscape(data.summary.resumen_ejecutivo):'_Sin resumen ejecutivo._'}\n\n## Hallazgos por severidad\n\n| Crítica | Alta | Media | Baja | Falsos positivos |\n|---|---|---|---|---|\n| ${Number(c.critica||0)} | ${Number(c.alta||0)} | ${Number(c.media||0)} | ${Number(c.baja||0)} | ${Number(c.falso_positivo||0)} |\n\n## Hallazgos\n\n${real.length?real.map((x,i)=>findingMarkdown(x,i+1)).join('\n'):'_No se han encontrado vulnerabilidades._\n'}${fp.length?`\n## Falsos positivos (descartados por la IA)\n\n${fp.map((x,i)=>findingMarkdown(x,i+1)).join('\n')}`:''}${data.dependencies?.length?`\n## Dependencias vulnerables\n\n${data.dependencies.map(d=>`- ${mdLine(d.paquete)} ${mdLine(d.version)} · ${mdLine(d.cve_id)} · CVSS ${mdLine(d.cvss)}`).join('\n')}\n`:''}`;
  }
  // PDF: se imprime siempre con el tema claro y con todos los hallazgos desplegados (ver CSS @media print).
  let printThemeAdded=false;
  window.addEventListener('beforeprint',()=>{if(!document.body.classList.contains('theme-light')){document.body.classList.add('theme-light');printThemeAdded=true}});
  window.addEventListener('afterprint',()=>{if(printThemeAdded){document.body.classList.remove('theme-light');printThemeAdded=false}});
  async function parseApiResponse(response) {
    const responseText=await response.text();
    let result;
    try { result=JSON.parse(responseText); }
    catch {
      const phpSource=responseText.trimStart().startsWith('<?php');
      throw new Error(phpSource
        ? 'La ruta /api está devolviendo el archivo PHP sin ejecutarlo. Comprueba que Nginx use nginx/default.conf y reenvíe /api/ al contenedor api; después recrea los servicios.'
        : 'La API devolvió una respuesta que no es JSON.');
    }
    if (result.csrf) csrfToken=result.csrf;
    if (!response.ok || result.ok===false) {
      const error=new Error(result.error||'No se pudo completar la operación.');
      error.status=response.status;
      throw error;
    }
    return result;
  }
  async function api(action, {method='GET', body=null, query=''}={}) {
    if (method !== 'GET' && !csrfToken) {
      const seed = await parseApiResponse(await fetch('/api/index.php?action=csrf',{credentials:'same-origin'}));
      csrfToken = seed.csrf || '';
    }
    const headers = {'Accept':'application/json'};
    if (body !== null && !(body instanceof FormData)) headers['Content-Type']='application/json';
    if (method !== 'GET') headers['X-CSRF-Token']=csrfToken;
    const response=await fetch(`/api/index.php?action=${encodeURIComponent(action)}${query}`,{method,headers,credentials:'same-origin',body:body===null?undefined:body instanceof FormData?body:JSON.stringify(body)});
    return parseApiResponse(response);
  }
  function showError(error){
    const message=String(error?.message||'');
    if(error instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(message)){
      notify('No se alcanza la API PHP. Comprueba que los contenedores frontend y api estén activos.');
      return;
    }
    notify(message||'No se pudo conectar con LinkSight.');
  }
  function scanRows(items){
    if(!items.length)return '<tr><td colspan="8" class="muted">Todavía no hay análisis guardados.</td></tr>';
    return items.map(row=>`<tr><td>${h(row.codigo)}</td><td class="url-cell">${h(row.objetivo)}</td><td>${h(typeLabel(row.tipo))}</td><td>${h(prettyDate(row.fecha||row.creado_en))}</td><td>${Number(row.hallazgos||0)}</td><td>${row.severidad_max?`<span class="pill ${row.severidad_max==='critica'?'pill-red':row.severidad_max==='alta'?'pill-orange':row.severidad_max==='media'?'pill-orange':'pill-green'}">${h(severityLabel(row.severidad_max))}</span>`:'—'}</td><td><span class="pill ${row.estado==='completado'?'pill-green':row.estado==='fallido'?'pill-red':'pill-purple'}">${h(stateLabel(row.estado))}</span></td><td><a class="text-link" href="#${paths.report}" data-analysis-id="${Number(row.id_analisis)}">Ver informe</a></td></tr>`).join('');
  }
  function tableMarkup(items){return `<div class="table-wrap"><table class="data-table"><thead><tr><th>ID</th><th>Sitio web</th><th>Tipo</th><th>Fecha</th><th>Hallazgos</th><th>Severidad máx.</th><th>Estado</th><th></th></tr></thead><tbody>${scanRows(items)}</tbody></table></div>`}
  async function hydrateDashboard(){
    const data=await api('dashboard');
    const stats=[data.counts.analyses,data.counts.critical,data.counts.dependencies];
    document.querySelectorAll('.stat-value').forEach((el,i)=>{if(i<3)el.textContent=Number(stats[i]||0)});
    const severityMap=Object.fromEntries(data.severity.map(x=>[x.severidad,Number(x.total)]));
    const severityMax=Math.max(0,...Object.values(severityMap));
    const severityRows=document.querySelectorAll('#dashboard-severity .severity-row');
    ['critica','alta','media','baja'].forEach((key,i)=>{const row=severityRows[i];if(!row)return;const n=severityMap[key]||0;row.querySelector('b').textContent=n;row.querySelector('.bar i').style.width=`${severityMax?Math.round(n/severityMax*100):0}%`});
    const typesCard=document.querySelector('#dashboard-types');
    if(typesCard){const list=typesCard.querySelector('.severity-list');const max=Math.max(0,...data.types.map(x=>Number(x.total)));list.innerHTML=data.types.length?data.types.map(x=>`<div class="severity-row"><span>${h(x.nombre)}</span><div class="bar"><i style="width:${max?Math.round(Number(x.total)/max*100):0}%"></i></div><b>${Number(x.total)}</b></div>`).join(''):'<p class="muted tiny">Aún no hay hallazgos registrados.</p>'}
    const recentCard=document.querySelector('#dashboard-recent');
    if(recentCard&&data.recent.length)recentCard.querySelector('p.muted')?.replaceWith(document.createRange().createContextualFragment(tableMarkup(data.recent)));
  }
  function historyVisible(){
    const q=(document.querySelector('#history-search')?.value||'').toLocaleLowerCase('es');
    const type=document.querySelector('#type-filter')?.value||'';
    const severity=document.querySelector('#severity-filter')?.value||'';
    return liveScans.filter(r=>(!q||`${r.codigo} ${r.objetivo}`.toLocaleLowerCase('es').includes(q))&&(!type||typeLabel(r.tipo)===type)&&(!severity||severityLabel(r.severidad_max)===severity));
  }
  function repaintHistory(){
    const visible=historyVisible();
    const target=document.querySelector('#history-table');if(target)target.innerHTML=tableMarkup(visible);
  }
  filterHistory=repaintHistory;
  // CSV para Excel en español: separador ';', BOM UTF-8 y solo las filas que se ven con los filtros actuales.
  // Las celdas que empiezan por = + - @ se prefijan con ' para que Excel no las ejecute como fórmula.
  function exportLiveCSV(){
    const visible=historyVisible();
    const cell=value=>{let text=String(value??'');if(/^[=+\-@\t\r]/.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"'};
    const rows=[['ID','Sitio web','Tipo','Perfil','Fecha','Hallazgos','Severidad máxima','Estado'],...visible.map(x=>[x.codigo,x.objetivo,typeLabel(x.tipo),x.perfil?profileLabel(x.perfil):'',prettyDate(x.fecha),Number(x.hallazgos||0),x.severidad_max?severityLabel(x.severidad_max):'',stateLabel(x.estado)])];
    if(!visible.length){notify('No hay análisis que exportar con los filtros actuales.');return}
    const csv=rows.map(row=>row.map(cell).join(';')).join('\r\n');
    const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));link.download=`linksight-historial-${new Date().toISOString().slice(0,10)}.csv`;
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    notify(`${visible.length} ${visible.length===1?'análisis exportado':'análisis exportados'}.`);
  }
  async function hydrateHistory(){const data=await api('history');liveScans=data.items||[];repaintHistory()}
  async function hydrateReport(){
    const data=await api('reports');
    const items=data.items||[];
    const list=document.querySelector('.report-list');
    const me=await api('me');const admin=me.user.rol==='administrador';
    if(list)list.innerHTML=`<div class="card-heading" style="padding:7px 4px 2px"><div><h3>Informes guardados</h3><p>${items.length} informes</p></div></div>${admin?'<div class="field"><label for="demo-url">Informe simulado (solo administrador)</label><input id="demo-url" type="url" placeholder="https://demo.example" value="https://demo.example"></div><div class="field"><label for="demo-summary">Resumen de demostración</label><input id="demo-summary" value="Informe de demostración con resultados sintéticos."></div><button class="btn btn-outline btn-small" data-action="create-demo">＋ Crear informe SIMULADO</button>':''}`+(items.length?items.map(r=>`<article class="report-item ${Number(r.simulado)?'demo-report':''}" data-analysis-id="${Number(r.id)}" data-simulated="${Number(r.simulado)}" data-demo-id="${Number(r.id)}"><h4>${Number(r.simulado)?'SIMULADO · ':''}${h(r.url)}</h4><p>${h(r.codigo)} · ${h(prettyDate(r.fecha))}</p><div style="margin-top:7px"><span class="tiny muted">${Number(r.hallazgos)} hallazgos</span>${Number(r.simulado)?'':` <span class="pill report-state ${stateClass(r.estado)}">${h(stateLabel(r.estado))}</span>`}</div></article>`).join(''):'<p class="tiny muted" style="padding:12px">Todavía no hay informes.</p>');
    const selectedKey=sessionStorage.getItem('selectedReportKey')||'';
    const chosen=items.find(x=>`${Number(x.simulado)?'demo':'analysis'}:${Number(x.id)}`===selectedKey) || items[0];
    if(chosen){if(Number(chosen.simulado))await loadDemoReport(chosen.id);else await loadReport(chosen.id)}else{const detail=document.querySelector('.report-detail');if(detail)detail.innerHTML='<p class="muted">Todavía no hay informes con análisis y resultados guardados.</p>'}
  }
  async function loadDemoReport(id){
    stopPolling();const {demo:d}=await api('report',{query:`&demo_id=${encodeURIComponent(id)}`});selectedReport={demo:d};const detail=document.querySelector('.report-detail');if(!detail)return;
    const counts={critica:0,alta:0,media:0,baja:0};d.hallazgos.forEach(x=>counts[x.severidad]=(counts[x.severidad]||0)+1);
    detail.innerHTML=`<div class="notice" style="border:1px solid #e5a43b;background:#fff7e7;color:#794a00"><b>SIMULADO · DATOS DE DEMOSTRACIÓN</b><br>Generado por ${h(d.generador_nombre)} ${h(d.generador_apellidos)} el ${h(prettyDate(d.creado_en))}.</div><span class="eyebrow">Informe simulado</span><h2>${h(d.url)}</h2><p>Fecha de análisis: ${h(prettyDate(d.fecha_analisis))} · Estado: Demostración</p><div class="report-summary">${[['critica','Críticas','var(--red)'],['alta','Altas','var(--orange)'],['media','Medias','#c39c37'],['baja','Bajas','var(--green)']].map(([k,l,c])=>`<div class="report-mini"><b style="color:${c}">${counts[k]}</b><span>${l}</span></div>`).join('')}</div><div class="notice"><b>Resumen.</b> ${h(d.resumen)}</div><h3>Vulnerabilidades y recomendaciones sintéticas</h3>${d.hallazgos.length?d.hallazgos.map(x=>`<article class="issue"><div class="issue-head"><h4>${h(x.titulo)}</h4><span class="pill ${x.severidad==='critica'?'pill-red':x.severidad==='baja'?'pill-green':'pill-orange'}">${h(severityLabel(x.severidad))}</span></div><p>${h(x.recomendacion)}</p></article>`).join(''):'<p class="muted tiny">El informe no contiene hallazgos.</p>'}<div class="toolbar" style="margin-top:14px"><button class="btn btn-outline btn-small" data-action="edit-demo" data-demo-id="${Number(d.id_informe_demo)}">Editar</button><button class="btn btn-danger btn-small" data-action="delete-demo" data-demo-id="${Number(d.id_informe_demo)}">Eliminar</button></div>`;
  }
  async function loadReport(id){
    stopPolling();
    const data=await api('report',{query:`&id=${encodeURIComponent(id)}`});selectedReport=data;
    const detail=document.querySelector('.report-detail');if(!detail)return;
    const a=data.analysis,f=data.findings||[],c=data.counts||{};
    const real=f.filter(x=>x.estado!=='falso_positivo'),fp=f.filter(x=>x.estado==='falso_positivo');
    const running=isRunning(a.estado);
    const header=`<div class="report-head"><div><span class="eyebrow">Informe de seguridad · ${h(a.codigo)}</span><h2 class="break-text">${h(a.objetivo)}</h2><p>Análisis ${h(typeLabel(a.tipo).toLowerCase())} · Perfil ${h(profileLabel(a.perfil))} · ${h(prettyDate(a.creado_en))}${a.finalizado_en?` · Finalizado: ${h(prettyDate(a.finalizado_en))}`:''}</p></div><div class="toolbar"><span id="report-state" class="pill ${stateClass(a.estado)}">${h(stateLabel(a.estado))}</span>${a.estado==='pendiente'&&a.propio?`<button id="cancel-analysis" class="btn btn-danger btn-small no-print" type="button" data-action="cancel-analysis" data-id="${Number(a.id_analisis)}">Cancelar análisis</button>`:''}</div></div>${a.notas?`<div class="notice">Nota: ${h(a.notas)}</div>`:''}`;
    if(running){detail.innerHTML=`${header}<div class="notice" id="run-notice">${runningText(a)}</div>`;startPolling(a.id_analisis);return}
    const results=`<h3>Resumen ejecutivo</h3>${data.summary?.resumen_ejecutivo?`<div class="md-text">${safeMarkdown(data.summary.resumen_ejecutivo)}</div>`:'<p class="tiny muted">El escáner no ha generado resumen ejecutivo para este análisis.</p>'}<div class="report-summary">${[['critica','Críticas','var(--red)'],['alta','Altas','var(--orange)'],['media','Medias','#c39c37'],['baja','Bajas','var(--green)']].map(([k,l,color])=>`<div class="report-mini"><b style="color:${color}">${Number(c[k]||0)}</b><span>${l}</span></div>`).join('')}</div>${fp.length?`<p class="tiny muted">${fp.length} ${fp.length===1?'hallazgo descartado':'hallazgos descartados'} por la IA como falso positivo (no cuentan en los totales).</p>`:''}<h3>Hallazgos</h3>${real.length?findingsTable(real):'<p class="tiny muted">No se han encontrado vulnerabilidades.</p>'}${fp.length?`<h3>Falsos positivos (${fp.length})</h3><p class="tiny muted">La IA los ha marcado como falsos positivos. Se muestran atenuados por si quieres revisarlos.</p>${findingsTable(fp,true)}`:''}${data.dependencies?.length?`<h3>Dependencias vulnerables</h3>${data.dependencies.map(d=>`<article class="issue"><h4>${h(d.paquete)} ${h(d.version)} · ${h(d.cve_id)}</h4><p>CVSS ${h(d.cvss)} · Fuente ${h(d.fuente)}</p></article>`).join('')}`:''}`;
    const failed=a.estado==='fallido'?`<div class="notice notice-error"><b>Análisis fallido.</b> Se canceló, la autorización no era válida, el objetivo no resolvía a una IP pública o el escáner tuvo un error.</div>`:'';
    detail.innerHTML=header+failed+(a.estado==='fallido'&&!f.length&&!data.summary?'':results);
  }
  async function hydrateSettings(){
    const {settings:s}=await api('settings');if(!s)return;
    const fields=document.querySelectorAll('.settings-grid .setting-card:first-child input,.settings-grid .setting-card:first-child select');
    if(fields[0])fields[0].value=s.nombre||'';if(fields[1])fields[1].value=s.apellidos||'';if(fields[2])fields[2].value=s.email||'';if(fields[3])fields[3].value=s.zona_horaria||'Europe/Madrid';
    const toggles=document.querySelectorAll('.settings-grid .setting-card:nth-child(4) .toggle');
    [s.incluir_correcciones_ia,s.incluir_resumen,s.avisar_fin_analisis,s.avisar_criticas,s.resumen_semanal].forEach((v,i)=>{if(toggles[i])toggles[i].checked=Boolean(Number(v))});
  }
  function prepareSettings(){
    const card=document.querySelector('.settings-grid .setting-card:nth-child(4)');if(!card||card.dataset.dynamic==='yes')return;
    card.dataset.dynamic='yes';const rows=card.querySelectorAll('.setting-row');
    const labels=[['Correcciones sugeridas','Incluir recomendaciones en los informes'],['Notificaciones por correo','Al finalizar un análisis'],['Alertas críticas','Avisar si aparece un riesgo crítico']];
    rows.forEach((row,i)=>{if(labels[i])row.querySelector('span').innerHTML=`${labels[i][0]}<small>${labels[i][1]}</small>`});
    const weekly=document.createElement('div');weekly.className='setting-row';weekly.innerHTML='<span>Resumen semanal<small>Recibe una síntesis semanal de actividad</small></span><input class="toggle" type="checkbox">';card.append(weekly);
    const summary=document.createElement('div');summary.className='setting-row';summary.innerHTML='<span>Resumen ejecutivo<small>Incluir resumen al comienzo del informe</small></span><input class="toggle" type="checkbox" checked>';rows[0]?.after(summary);
  }
  function prepareSignup(){
    const name=document.querySelector('#name');if(name){name.closest('.field')?.querySelector('label')?.replaceChildren('Nombre');name.name='name';
      if(!document.querySelector('#surname'))name.closest('.field')?.insertAdjacentHTML('afterend','<div class="field"><label for="surname">Apellidos</label><input id="surname" name="surname" placeholder="Tus apellidos" required></div>');}
    document.querySelectorAll('#password,#confirm').forEach(field=>{field.minLength=10;field.maxLength=72;field.placeholder=field.id==='password'?'10 a 72 caracteres':'Repite tu contraseña'});
  }
  function prepareAnalysis(){
    const grid=document.querySelector('.module-grid');if(!grid)return;
    grid.innerHTML=scanModules.map(([name,hint])=>`<label class="module" data-module="${h(name)}"><input type="checkbox" checked><span><b>${h(name)}</b><small>${h(hint)}</small></span></label>`).join('');
    if(!document.querySelector('#nuclei-plan'))grid.insertAdjacentHTML('afterend','<div id="nuclei-plan" class="nuclei-plan" aria-live="polite"></div>');
    renderNucleiPlan();
    const summary=document.querySelector('#summary-modules');if(summary)summary.textContent=`${scanModules.length} seleccionados`;
    const aside=document.querySelector('.summary-card');
    if(aside&&!document.querySelector('#draft-editor'))aside.insertAdjacentHTML('beforeend',`<section id="draft-editor" style="margin-top:14px;border-top:1px solid var(--line);padding-top:12px"><h3>Borrador</h3><div class="field"><label for="draft-notes">Notas</label><textarea id="draft-notes" maxlength="10000" rows="3" placeholder="Notas del análisis"></textarea></div><div class="field"><label for="draft-progress">Progreso disponible (%)</label><input id="draft-progress" type="number" min="0" max="100" value="0"></div><div class="field"><label for="draft-findings">Hallazgos guardados (JSON)</label><textarea id="draft-findings" rows="4">[]</textarea><small class="tiny muted">Formato: lista de objetos con severidad, titulo y recomendacion.</small></div><div id="draft-actions" class="toolbar"></div><h3 style="margin-top:14px">Mis borradores</h3><div id="draft-list"><p class="tiny muted">Cargando borradores…</p></div></section>`);
  }
  function readDraftForm(){
    let findings;try{findings=JSON.parse(document.querySelector('#draft-findings')?.value||'[]')}catch{throw new Error('Los hallazgos deben tener formato JSON válido.')}
    const typeMap={Completo:'completo',Estático:'estatico','Dinámico':'dinamico'};
    return {url:document.querySelector('#url')?.value||'',type:typeMap[document.querySelector('#scan-type')?.value]||'completo',modules:[...document.querySelectorAll('.module input:checked')].map(x=>x.closest('.module').dataset.module),notes:document.querySelector('#draft-notes')?.value||'',progress:Number(document.querySelector('#draft-progress')?.value||0),findings};
  }
  async function hydrateDrafts(){
    const {items}=await api('drafts');const list=document.querySelector('#draft-list');if(!list)return;
    list.innerHTML=items.length?items.map(d=>`<article class="list-item" style="align-items:flex-start;gap:8px"><div><b>${h(d.url)}</b><small>${h(typeLabel(d.tipo))} · ${Number(d.progreso)}% · ${h(d.estado)} · ${h(prettyDate(d.actualizado_en))}</small></div><div class="toolbar">${d.estado==='borrador'?`<button class="btn btn-outline btn-small" data-draft-action="edit" data-draft-id="${Number(d.id_borrador)}">Abrir</button><button class="btn btn-primary btn-small" data-draft-action="finish" data-draft-id="${Number(d.id_borrador)}">Terminar</button><button class="btn btn-danger btn-small" data-draft-action="delete" data-draft-id="${Number(d.id_borrador)}">Eliminar</button>`:d.id_analisis?`<button class="btn btn-outline btn-small" data-draft-action="view-analysis" data-analysis-id="${Number(d.id_analisis)}">Ver análisis</button>`:'Análisis terminado'}</div></article>`).join(''):'<p class="tiny muted">Todavía no hay borradores.</p>';
  }
  async function editDraft(id){
    const {draft:d}=await api('draft',{query:`&id=${encodeURIComponent(id)}`});editingDraftId=Number(id);
    document.querySelector('#url').value=d.url;document.querySelector('#scan-type').value=({completo:'Completo',estatico:'Estático',dinamico:'Dinámico'})[d.tipo];
    document.querySelectorAll('.module input').forEach(x=>x.checked=(d.modulos||[]).includes(x.closest('.module').dataset.module));
    document.querySelector('#draft-notes').value=d.notas||'';document.querySelector('#draft-progress').value=Number(d.progreso);document.querySelector('#draft-findings').value=JSON.stringify(d.hallazgos||[],null,2);
    document.querySelector('#summary-url').textContent=d.url;document.querySelector('#summary-type').textContent=document.querySelector('#scan-type').value;document.querySelector('#summary-modules').textContent=`${d.modulos.length} seleccionados`;
    const submit=document.querySelector('#analysis-form [type="submit"]');if(submit)submit.textContent='Terminar borrador';
    document.querySelector('#draft-actions').innerHTML='<span class="tiny muted">Editando borrador</span>';window.scrollTo({top:0,behavior:'smooth'});renderNucleiPlan();
  }
  async function hydrateProfile(){
    const {user,stats,sessions}=await api('profile');
    const name=`${user.nombre} ${user.apellidos}`.trim();const card=document.querySelector('.profile-card');if(!card)return;
    const photoUrl=user.avatar_ruta?`/api/index.php?action=avatar&v=${encodeURIComponent(user.avatar_ruta)}`:'/assets/avatar-default.svg';
    const photo=card.querySelector('.profile-big');photo.outerHTML=`<img class="profile-big" id="profile-photo" src="${photoUrl}" alt="Foto de perfil" style="object-fit:cover">`;
    if(!document.querySelector('#profile-photo-controls'))document.querySelector('#profile-photo').insertAdjacentHTML('afterend','<div id="profile-photo-controls" class="toolbar" style="justify-content:center;margin:8px 0"><label class="btn btn-outline btn-small">Cambiar foto<input id="profile-photo-file" type="file" accept="image/jpeg,image/png,image/webp" hidden></label><button class="btn btn-quiet btn-small" data-action="delete-avatar">Eliminar foto</button></div>');
    card.querySelector('h2').textContent=name;card.querySelector('p').textContent=`${user.rol||'auditor'} · ${user.organizacion||'Cuenta personal'}`;
    const facts=card.querySelectorAll('.profile-fact b');if(facts[0])facts[0].textContent=prettyDate(user.creado_en);if(facts[1])facts[1].textContent=stats.analisis_realizados||0;if(facts[2])facts[2].textContent=stats.proyectos||0;if(facts[3])facts[3].textContent=prettyDate(user.ultimo_acceso);
    const fields=document.querySelectorAll('.profile-panels input[readonly]');if(fields[0])fields[0].value=user.nombre||'';if(fields[1])fields[1].value=user.apellidos||'';if(fields[2])fields[2].value=user.email||'';if(fields[3])fields[3].value=user.rol||'auditor';
    const session=document.querySelector('.profile-panels .setting-card:last-child .setting-row');if(session){const current=sessions?.[0];if(current){session.querySelector('span').childNodes[0].textContent=`${current.sistema||'Web'} · ${current.navegador||'Navegador'}`;session.querySelector('small').textContent=`${current.ciudad||'Ubicación no disponible'} · Último uso ${prettyDate(current.ultimo_uso)}`}else{session.querySelector('span').childNodes[0].textContent='Sin sesiones activas';session.querySelector('small').textContent=stats.ultimo_acceso?`Último acceso ${prettyDate(stats.ultimo_acceso)}`:'No hay sesiones registradas'}}
  }
  async function hydrate(key){
    if(!protectedRoutes.has(key))return;
    try{
      const me=await api('me');if(route()!==key)return;
      const avatar=document.querySelector('.avatar');if(avatar){if(me.user.avatar_ruta)avatar.innerHTML=`<img src="/api/index.php?action=avatar&v=${encodeURIComponent(me.user.avatar_ruta)}" alt="" style="width:30px;height:30px;border-radius:50%;object-fit:cover">`;else avatar.innerHTML=`<img src="/assets/avatar-default.svg" alt="" style="width:30px;height:30px;border-radius:50%;object-fit:cover">`}
      if(key==='dashboard')await hydrateDashboard();if(key==='analysis'){prepareAnalysis();await hydrateDrafts()}if(key==='history')await hydrateHistory();if(key==='report')await hydrateReport();if(key==='settings'){prepareSettings();await hydrateSettings()}if(key==='profile')await hydrateProfile();
    }catch(error){if(error.status===401){go('login');return}showError(error)}
  }
  function clearPrivatePlaceholders(key){
    if(key==='dashboard'){
      document.querySelectorAll('.stat-value').forEach((node,i)=>{if(i<3)node.textContent='—'});
      const recent=[...document.querySelectorAll('.card')].find(card=>card.querySelector('h3')?.textContent==='Últimos análisis');
      const body=recent?.querySelector('tbody');if(body)body.innerHTML='<tr><td colspan="8" class="muted">Cargando tus análisis…</td></tr>';
    }
    if(key==='history'){const table=document.querySelector('#history-table');if(table)table.innerHTML='<p class="muted tiny" style="padding:18px">Cargando historial…</p>'}
    if(key==='report'){const list=document.querySelector('.report-list');if(list)list.innerHTML='<p class="muted tiny">Cargando informes…</p>';const detail=document.querySelector('.report-detail');if(detail)detail.innerHTML='<p class="muted">Cargando informe…</p>'}
    if(key==='settings'){document.querySelectorAll('.settings-grid .setting-card:first-child input').forEach(input=>{input.value=''});const connection=document.querySelector('.settings-grid .setting-card:nth-child(2) .pill');if(connection){connection.textContent='Sin configurar';connection.className='pill pill-orange'}}
    if(key==='profile'){const card=document.querySelector('.profile-card');if(card){card.querySelector('h2').textContent='Cargando…';card.querySelector('.profile-big').textContent='…';card.querySelectorAll('.profile-fact b').forEach(x=>x.textContent='—')}}
  }
  const baseRender=render;
  window.removeEventListener('hashchange',baseRender);
  render=function(){stopPolling();baseRender();const key=route();if(key==='signup')prepareSignup();if(protectedRoutes.has(key))clearPrivatePlaceholders(key);hydrate(key)};
  window.addEventListener('hashchange',render);
  app.addEventListener('click',e=>{
    if(route()!=='home')return;const link=e.target.closest('a[href^="#"]');if(!link)return;
    const targetId=link.getAttribute('href').slice(1);if(!targetId||targetId.startsWith('/'))return;
    const section=document.getElementById(targetId);if(section){e.preventDefault();history.replaceState(null,'',`#${targetId}`);section.scrollIntoView({behavior:'smooth',block:'start'})}
  },true);
  app.addEventListener('submit',async e=>{
    const form=e.target;
    if(!form.matches('form[data-form],#analysis-form'))return;
    e.preventDefault();e.stopImmediatePropagation();
    const button=form.querySelector('[type="submit"]');if(button){button.disabled=true;button.dataset.oldText=button.textContent;button.textContent='Guardando…'}
    try{
      if(form.dataset.form==='signup'){
        const fd=new FormData(form);if(fd.get('password')!==fd.get('confirm'))throw new Error('Las contraseñas no coinciden.');
        await api('register',{method:'POST',body:{name:fd.get('name'),surname:fd.get('surname'),email:fd.get('email'),password:fd.get('password')}});notify('Cuenta creada. Ya puedes empezar.');go('dashboard');
      } else if(form.dataset.form==='login'){
        const fd=new FormData(form);await api('login',{method:'POST',body:{email:fd.get('email'),password:fd.get('password')}});notify('Sesión iniciada.');go('dashboard');
      } else if(form.id==='analysis-form'){
        const checked=[...form.querySelectorAll('.module input:checked')];const names=checked.map(input=>input.closest('.module').dataset.module).filter(Boolean);
        const typeMap={Completo:'completo',Estático:'estatico','Dinámico':'dinamico'};
        const authorized=form.querySelector('input[type="checkbox"][required]')?.checked;
        if(editingDraftId){await api('draft',{method:'PATCH',query:`&id=${editingDraftId}`,body:readDraftForm()});const result=await api('draft',{method:'PATCH',query:`&id=${editingDraftId}`,body:{intent:'complete',authorized:Boolean(authorized)}});sessionStorage.setItem('selectedAnalysis',result.analysis_id);editingDraftId=null;notify('Borrador terminado y análisis guardado como pendiente.');go('history')}
        else {const result=await api('analysis',{method:'POST',body:{url:form.querySelector('#url').value,type:typeMap[form.querySelector('#scan-type').value]||'completo',profile:form.querySelector('input[name="scan-profile"]:checked')?.value||'normal',modules:names,ai:Boolean(form.querySelector('#ai-validate')?.checked),authorized}});sessionStorage.setItem('selectedReportKey',`analysis:${Number(result.analysis.id)}`);notify('Análisis en cola. El escáner lo recogerá en unos segundos.');go('report')}
      }
    }catch(error){showError(error)}finally{if(button){button.disabled=false;button.textContent=button.dataset.oldText||button.textContent}}
  },true);
  app.addEventListener('click',async e=>{
    const target=e.target.closest('[data-action],[data-analysis-id],[data-draft-action]');if(!target)return;
    if(target.dataset.draftAction){
      e.preventDefault();e.stopImmediatePropagation();const id=Number(target.dataset.draftId);
      if(target.dataset.draftAction==='view-analysis'){sessionStorage.setItem('selectedReportKey',`analysis:${Number(target.dataset.analysisId)}`);sessionStorage.setItem('selectedAnalysis',target.dataset.analysisId);go('report');return}
      try{if(target.dataset.draftAction==='edit')await editDraft(id);else if(target.dataset.draftAction==='delete'){await api('draft',{method:'DELETE',query:`&id=${id}`});notify('Borrador eliminado.');await hydrateDrafts()}else if(target.dataset.draftAction==='finish'){if(!confirm('Confirma que tienes autorización para analizar este sitio.'))return;const {draft}=await api('draft',{query:`&id=${id}`});const result=await api('draft',{method:'PATCH',query:`&id=${id}`,body:{intent:'complete',authorized:true}});sessionStorage.setItem('selectedAnalysis',result.analysis_id);go('history');notify('Borrador terminado y análisis guardado como pendiente.')}}catch(error){showError(error)}return;
    }
    if(target.dataset.action==='save-draft'){
      e.preventDefault();e.stopImmediatePropagation();try{const body=readDraftForm();if(editingDraftId)await api('draft',{method:'PATCH',query:`&id=${editingDraftId}`,body});else await api('drafts',{method:'POST',body});editingDraftId=null;notify('Borrador guardado en MariaDB.');await hydrateDrafts()}catch(error){showError(error)}return;
    }
    if(target.dataset.action==='create-demo'){
      e.preventDefault();e.stopImmediatePropagation();try{const result=await api('demo-reports',{method:'POST',body:{url:document.querySelector('#demo-url').value,summary:document.querySelector('#demo-summary').value}});sessionStorage.setItem('selectedReportKey',`demo:${result.id}`);notify('Informe SIMULADO guardado.');await hydrateReport()}catch(error){showError(error)}return;
    }
    if(target.dataset.action==='delete-demo'){
      e.preventDefault();e.stopImmediatePropagation();try{await api('demo-report',{method:'DELETE',query:`&id=${Number(target.dataset.demoId)}`});notify('Informe simulado eliminado.');await hydrateReport()}catch(error){showError(error)}return;
    }
    if(target.dataset.action==='edit-demo'){
      e.preventDefault();e.stopImmediatePropagation();try{const {report:d}=await api('demo-report',{query:`&id=${Number(target.dataset.demoId)}`});const url=prompt('URL del informe simulado',d.url);if(url===null)return;const date=prompt('Fecha de análisis (AAAA-MM-DD HH:MM:SS)',d.fecha_analisis);if(date===null)return;const summary=prompt('Resumen simulado',d.resumen);if(summary===null)return;const findings=prompt('Hallazgos JSON',JSON.stringify(d.hallazgos));if(findings===null)return;await api('demo-report',{method:'PATCH',query:`&id=${Number(d.id_informe_demo)}`,body:{url,date,summary,findings:JSON.parse(findings)}});notify('Informe simulado actualizado.');await loadDemoReport(d.id_informe_demo)}catch(error){showError(error)}return;
    }
    if(target.dataset.action==='toggle-finding'){
      e.preventDefault();e.stopImmediatePropagation();const row=document.getElementById(`finding-${Number(target.dataset.findingId)}`);if(row){row.hidden=!row.hidden;target.setAttribute('aria-expanded',String(!row.hidden));target.textContent=row.hidden?'Ver detalle':'Ocultar'}return;
    }
    if(target.dataset.action==='cancel-analysis'){
      e.preventDefault();e.stopImmediatePropagation();const id=Number(target.dataset.id);if(!confirm('¿Cancelar este análisis? Quedará marcado como fallido.'))return;
      target.disabled=true;try{await api('analysis-cancel',{method:'POST',query:`&id=${id}`});notify('Análisis cancelado.');refreshReportListState(id,'fallido')}catch(error){showError(error)}
      await loadReport(id).catch(showError);return;
    }
    if(target.dataset.action==='notifications'){
      e.preventDefault();e.stopImmediatePropagation();notify('No hay un servicio de notificaciones conectado todavía.');
    } else if(target.dataset.action==='integration'){
      e.preventDefault();e.stopImmediatePropagation();notify('La integración requiere configurar primero sus credenciales.');
    } else if(target.dataset.action==='check-connection'){
      e.preventDefault();e.stopImmediatePropagation();notify('Configura el servicio bastión antes de probar la conexión.');
    } else if(target.dataset.action==='forgot'){
      e.preventDefault();e.stopImmediatePropagation();notify('La recuperación por correo requiere configurar el servicio de correo.');
    } else if(target.dataset.action==='logout'){
      e.preventDefault();e.stopImmediatePropagation();try{await api('logout',{method:'POST'});csrfToken='';go('home')}catch(error){showError(error)}
    } else if(target.dataset.action==='save-settings'){
      e.preventDefault();e.stopImmediatePropagation();
      const cards=document.querySelectorAll('.settings-grid .setting-card');const fields=cards[0]?.querySelectorAll('input,select')||[];const toggles=cards[3]?.querySelectorAll('.toggle')||[];
      try{await api('settings',{method:'POST',body:{name:fields[0]?.value,surname:fields[1]?.value,email:fields[2]?.value,timezone:fields[3]?.value,format:'md_pdf',ai:toggles[0]?.checked,summary:toggles[1]?.checked,notify:toggles[2]?.checked,critical:toggles[3]?.checked,weekly:toggles[4]?.checked}});notify('Ajustes guardados.')}catch(error){showError(error)}
    } else if(target.dataset.analysisId){
      sessionStorage.setItem('selectedAnalysis',target.dataset.analysisId);
      if(!Number(target.dataset.simulated))sessionStorage.setItem('selectedReportKey',`analysis:${Number(target.dataset.analysisId)}`);
      if(route()==='report'){e.preventDefault();e.stopImmediatePropagation();sessionStorage.setItem('selectedReportKey',`${Number(target.dataset.simulated)?'demo':'analysis'}:${Number(target.dataset.analysisId)}`);document.querySelectorAll('[data-analysis-id]').forEach(x=>x.classList.toggle('selected',x===target));(Number(target.dataset.simulated)?loadDemoReport(target.dataset.demoId):loadReport(target.dataset.analysisId)).catch(showError)}
    } else if(target.dataset.action==='export'){
      e.preventDefault();e.stopImmediatePropagation();exportLiveCSV();
    } else if(target.dataset.action==='markdown'&&selectedReport?.demo){
      e.preventDefault();e.stopImmediatePropagation();const d=selectedReport.demo;const text=`# SIMULADO · DATOS DE DEMOSTRACIÓN\n\n- URL: ${d.url}\n- Fecha de análisis: ${prettyDate(d.fecha_analisis)}\n- Generado por: ${d.generador_nombre} ${d.generador_apellidos}\n- Estado: Demostración\n\n${d.resumen}\n\n${d.hallazgos.map(x=>`## ${severityLabel(x.severidad)} · ${x.titulo}\n\nRecomendación sintética: ${x.recomendacion}`).join('\n\n')}`;const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([text],{type:'text/markdown;charset=utf-8'}));link.download=`SIMULADO-${d.id_informe_demo}.md`;link.click();URL.revokeObjectURL(link.href);
    } else if(target.dataset.action==='markdown'&&selectedReport){
      e.preventDefault();e.stopImmediatePropagation();const a=selectedReport.analysis;const blob=new Blob([reportMarkdown(selectedReport)],{type:'text/markdown;charset=utf-8'});const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=`${String(a.codigo).replace(/[^A-Za-z0-9_-]/g,'')||'informe'}.md`;link.click();URL.revokeObjectURL(link.href);
    } else if(target.dataset.action==='pdf'){
      e.preventDefault();e.stopImmediatePropagation();window.print();
    }
  },true);
  app.addEventListener('change',e=>{
    if(e.target.name!=='scan-profile')return;
    const [label,limit]=scanProfiles[e.target.value]||['—',''];const summary=document.querySelector('#summary-profile');if(summary)summary.textContent=`${label} · ${limit}`;
    renderNucleiPlan();
  });
  app.addEventListener('change',e=>{if(e.target.matches('.module input'))renderNucleiPlan()});
  app.addEventListener('change',async e=>{
    if(e.target.id!=='profile-photo-file'||!e.target.files?.[0])return;e.stopImmediatePropagation();
    const form=new FormData();form.append('photo',e.target.files[0]);
    try{await api('avatar',{method:'POST',body:form});notify('Foto de perfil actualizada.');await hydrateProfile()}catch(error){showError(error)}
  },true);
  app.addEventListener('click',async e=>{
    const button=e.target.closest('[data-action="delete-avatar"]');if(!button)return;e.preventDefault();e.stopImmediatePropagation();
    try{await api('avatar',{method:'DELETE'});notify('Foto de perfil eliminada.');await hydrateProfile()}catch(error){showError(error)}
  },true);
  if(!location.hash)location.hash=paths.home;
  render();
