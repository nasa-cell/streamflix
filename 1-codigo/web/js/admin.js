// Panel del administrador: solo mira las cuentas, sus perfiles y lo que la IA les recomienda.
(() => {
  const $ = s => document.querySelector(s);
  const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const portada = archivo => archivo ? medio("portadas/chicas/" + archivo) : "";

  const ICONOS = {
    usuarios: '<path d="M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1"/><circle cx="9" cy="7" r="4"/><path d="M22 19v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    perfiles: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
    estrella: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    peli: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
    ojo: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    corazon: '<path d="M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 22l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/>',
    nuevo: '<path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/>',
    candado: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    ok: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    idea: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
    buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'
  };
  const ico = (n, t = 18) => `<svg class="ico" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONOS[n]}</svg>`;
  const COLORES = ["#ff7b7f", "#ff9e80", "#ffa94d", "#f783ac", "#ff8a65", "#e8890c"];
  const SKINS = [["coral", "#ff7b7f", "Coral"], ["durazno", "#ffb38a", "Durazno"], ["mango", "#ffc43d", "Mango"], ["miel", "#f2c27a", "Miel"]];

  let datos = null, elegido = null, detalle = null;
  let pestana = "cuenta", perfilFiltro = -1, recoElegida = 0;
  let filtro = "todos", orden = "reciente", texto = "";

  // ===== Colores =====
  function ponerSkin(nombre) {
    document.body.className = "skin-" + nombre;
    localStorage.setItem("sf_admin_skin", nombre);
    document.querySelectorAll(".punto-skin").forEach(b => b.classList.toggle("activo", b.dataset.skin === nombre));
  }
  $("#skins").insertAdjacentHTML("beforeend", SKINS.map(([n, c, t]) =>
    `<button class="punto-skin" type="button" title="${t}" aria-label="Colores ${t}" data-skin="${n}" style="background:${c}"></button>`).join(""));
  document.querySelectorAll(".punto-skin").forEach(b => b.onclick = () => ponerSkin(b.dataset.skin));
  ponerSkin(localStorage.getItem("sf_admin_skin") || "coral");

  $("#salir").onclick = async () => {
    try { await api("/cuenta/salir", {}); } catch (e) { /* aunque falle, se vuelve al ingreso */ }
    location.href = "ingresar.html";
  };

  const iniciales = nombre => String(nombre || "?").trim().split(/\s+/).slice(0, 2).map(s => s[0]).join("").toUpperCase();
  const avatar = u => `<div class="avatar" style="background:${COLORES[u.id % COLORES.length]}">${esc(iniciales(u.nombre))}</div>`;
  const iniPerfil = (p, chica) => `<span class="ini${chica ? " chica" : ""}" style="background:${/^#[0-9a-f]{3,8}$/i.test(p.color || "") ? p.color : "#ff8a65"}">${esc(iniciales(p.nombre))}</span>`;
  const estrellas = n => "★".repeat(n) + "☆".repeat(5 - n);

  // ===== Cifras =====
  function pintarCifras() {
    const t = datos.totales;
    const lista = [["Usuarios", t.usuarios, "usuarios"], ["Nuevos esta semana", t.nuevos, "nuevo", "nuevos"], ["Perfiles", t.perfiles, "perfiles"],
      ["Calificaciones", t.calificaciones, "estrella"], ["Vistas", t.vistas, "ojo"], ["Género favorito", t.generoFavorito, "corazon"]];
    $("#cifras").innerHTML = lista.map(([n, v, ic, accion], i) => {
      const etiqueta = accion ? "button" : "div";
      return `<${etiqueta} class="cifra sube" ${accion ? `type="button" data-accion="${accion}" title="Ver solo los nuevos"` : ""} style="animation-delay:${i * 70}ms">
        <span class="icono-cifra">${ico(ic, 26)}</span><small>${n}</small><b ${typeof v === "number" ? `data-num="${v}"` : ""}>${typeof v === "number" ? 0 : esc(v)}</b></${etiqueta}>`;
    }).join("");
    document.querySelectorAll("[data-num]").forEach(el => {
      const fin = Number(el.dataset.num), pasos = Math.min(fin, 40); let i = 0;
      if (!fin) { el.textContent = "0"; return; }
      const tic = () => { i++; el.textContent = Math.round(fin * i / pasos).toLocaleString("es-PE"); if (i < pasos) setTimeout(tic, 18); };
      tic();
    });
    const nuevos = document.querySelector('[data-accion="nuevos"]');
    if (nuevos) nuevos.onclick = () => { filtro = "nuevos"; pintarFiltro(); pintarLista(); $("#filtro").focus(); };
  }

  // ===== Lista con buscador y filtros =====
  function pintarFiltro() {
    const u = datos.usuarios;
    const cuenta = { todos: u.length, nuevos: u.filter(x => x.nuevo).length, activos: u.filter(x => !x.bloqueado).length, bloqueados: u.filter(x => x.bloqueado).length };
    $("#filtro").innerHTML = [["todos", "Todos"], ["nuevos", "Nuevos"], ["activos", "Activos"], ["bloqueados", "Bloqueados"]]
      .map(([k, n]) => `<option value="${k}" ${filtro === k ? "selected" : ""}>${n} (${cuenta[k]})</option>`).join("");
  }
  function filtrados() {
    const q = texto.trim().toLowerCase();
    let l = datos.usuarios.filter(x => (x.nombre + " " + x.usuario + " " + x.correo).toLowerCase().includes(q));
    if (filtro === "nuevos") l = l.filter(x => x.nuevo);
    if (filtro === "activos") l = l.filter(x => !x.bloqueado);
    if (filtro === "bloqueados") l = l.filter(x => x.bloqueado);
    const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, "es");
    if (orden === "reciente") l.sort((a, b) => b.registroOrden - a.registroOrden || porNombre(a, b));
    if (orden === "antiguo") l.sort((a, b) => a.registroOrden - b.registroOrden || porNombre(a, b));
    if (orden === "nombre") l.sort(porNombre);
    return l;
  }
  function pintarLista() {
    const l = filtrados();
    if (!l.length) {
      $("#lista").innerHTML = `<div class="vacio">${ico("buscar", 26)}<b>No hay cuentas con ese filtro</b><small>Prueba con otro nombre o elige «Todos».</small></div>`;
      return;
    }
    $("#lista").innerHTML = l.map((x, i) => `<button type="button" class="a-usuario ${x.id === elegido ? "activo" : ""} sube" style="animation-delay:${Math.min(i, 12) * 40}ms" data-id="${x.id}">
      ${avatar(x)}<div style="min-width:0;flex:1">
        <b>${esc(x.nombre)}</b> ${x.nuevo ? `<span class="etiqueta nuevo">${ico("nuevo", 11)} Nuevo</span>` : ""}
        <small>@${esc(x.usuario)} · se registró el ${esc(x.registro.slice(0, 10))}${x.bloqueado ? " · " + ico("candado", 12) : ""}</small>
        ${x.portadas.length ? `<div class="mini-portadas">${x.portadas.map(p => `<img src="${portada(p)}" alt="" loading="lazy">`).join("")}</div>` : ""}
      </div></button>`).join("");
    document.querySelectorAll(".a-usuario").forEach(b => b.onclick = () => abrir(Number(b.dataset.id)));
  }
  $("#buscar").oninput = e => { texto = e.target.value; pintarLista(); };
  $("#filtro").onchange = e => { filtro = e.target.value; pintarLista(); };
  $("#orden").onchange = e => { orden = e.target.value; pintarLista(); };

  // ===== Detalle de una cuenta =====
  async function abrir(id) {
    elegido = id; pestana = "cuenta"; perfilFiltro = -1; recoElegida = 0;
    document.querySelectorAll(".a-usuario").forEach(b => b.classList.toggle("activo", Number(b.dataset.id) === id));
    $("#detalle").innerHTML = `<div class="cargando">Cargando la cuenta y lo que la IA le recomienda…</div>`;
    if (innerWidth <= 900) $("#detalle").scrollIntoView({ behavior: "smooth", block: "start" });
    try {
      const r = await api("/admin/usuario?id=" + id);
      if (elegido !== id) return;
      detalle = r.usuario;
      pintarDetalle();
    } catch (e) {
      $("#detalle").innerHTML = `<div class="error-caja"><b>${esc(e.message)}</b><p>${esc(e.detalle || "")}</p></div>`;
    }
  }

  function todasRecos() {
    const l = [];
    detalle.perfiles.forEach((p, i) => p.recomendaciones.forEach(r => l.push({ ...r, perfil: p, iPerfil: i })));
    return l.sort((a, b) => b.puntaje - a.puntaje);
  }

  function filaPortadas(lista, irAlArbol, activa) {
    if (!lista.length) return `<p class="sin-datos">Todavía no hay recomendaciones para mostrar.</p>`;
    return `<div class="fila-portadas">${lista.map((r, i) => `<button type="button" class="portada-reco sube ${r === activa ? "activo" : ""}" style="animation-delay:${Math.min(i, 10) * 60}ms" data-reco="${i}" ${irAlArbol ? 'data-ir="1"' : ""}>
      <div class="img"><img src="${portada(r.portada)}" alt="${esc(r.titulo)}" loading="lazy"><span class="rank">${i + 1}</span><span class="pct">${r.puntaje}%</span></div>
      <b>${esc(r.titulo)}</b><small>${esc(r.tipo)} · ${iniPerfil(r.perfil, true)}${esc(r.perfil.nombre)}</small></button>`).join("")}</div>`;
  }

  // Convierte la pregunta del árbol en palabras simples.
  function pregunta(p) {
    const v = esc(p.valor);
    switch (p.atributo) {
      case "Género principal": return `¿Su género principal es ${v}?`;
      case "Género secundario": return p.valor === "Ninguno" ? "¿Tiene un solo género?" : `¿También es de ${v}?`;
      case "Tipo": return `¿Es una ${v.toLowerCase()}?`;
      case "Duración": return `¿Su duración es ${v.charAt(0).toLowerCase() + v.slice(1)}?`;
      case "Año": return `¿Es del año ${v}?`;
      case "Clasificación": return `¿Su clasificación es ${v}?`;
      case "Plataforma": return `¿Está en ${v}?`;
      default: return `¿${esc(p.atributo)} es ${v}?`;
    }
  }
  function arbol(r) {
    let h = "", d = 0;
    r.pasos.forEach(p => {
      h += `<div class="nodo" style="animation-delay:${d}ms">${pregunta(p)}</div>`; d += 220;
      h += `<div class="rama" style="animation-delay:${d}ms"><em>${esc(p.respuesta)}</em></div>`; d += 160;
    });
    h += `<div class="nodo hoja" style="animation-delay:${d}ms">Según el árbol: ${r.probabilidadArbol}% de que le guste</div>`;
    if (!r.pasos.length) h += `<p class="sin-datos" style="margin-top:8px;text-align:center">Este perfil aún tiene pocos datos: el árbol todavía no hace preguntas y usa su probabilidad general.</p>`;
    return h;
  }

  function pintarDetalle() {
    const u = detalle;
    const tabs = [["cuenta", "Cuenta"], ["perfiles", "Perfiles y gustos"], ["recos", "Películas recomendadas y árbol"]];
    let cuerpo = "";
    if (pestana === "cuenta") {
      cuerpo = `<div class="caja entra">
        ${[["Nombre", u.nombre], ["Usuario", "@" + u.usuario], ["Correo", u.correo], ["Edad", u.edad + " años"], ["Se registró", u.registro],
          ["Última actividad", u.ultimaActividad], ["Perfiles", u.perfiles.length], ["Estado", u.bloqueado ? "Bloqueado por intentos fallidos" : "Activo"]]
          .map(([a, b]) => `<div class="dato"><span>${a}</span><b>${esc(b)}</b></div>`).join("")}
        <h3 style="font-size:14px;margin-top:16px">Lo que más le recomienda la IA</h3>
        ${filaPortadas(todasRecos().slice(0, 8), true)}
        <div class="nota-segura">${ico("candado", 14)} La contraseña nunca se muestra. Este panel solo mira: no cambia ni borra nada.</div>
      </div>`;
    } else if (pestana === "perfiles") {
      cuerpo = u.perfiles.length ? `<div class="perfiles-grid">${u.perfiles.map((p, i) => `<div class="perfil-caja sube" style="animation-delay:${i * 80}ms">
        <h3>${iniPerfil(p)}${esc(p.nombre)}${p.infantil ? '<span class="etiqueta">Infantil</span>' : ""}</h3>
        <div>${p.gustos.length ? p.gustos.map(g => `<span class="etiqueta">${esc(g)}</span>`).join("") : '<span class="sin-datos">Sin géneros elegidos</span>'}</div>
        <h4>Lo que vio (${p.vistas.length})</h4>
        ${p.vistas.length ? `<ul class="lista-mini">${p.vistas.map(v => `<li><span>${esc(v.titulo)}</span><span class="suave">${v.minutos ? v.minutos + " min" : esc(v.fecha.slice(0, 10))}</span></li>`).join("")}</ul>` : '<p class="sin-datos">Todavía no vio nada.</p>'}
        <h4>Lo que calificó (${p.calificaciones.length})</h4>
        ${p.calificaciones.length ? `<ul class="lista-mini">${p.calificaciones.map(c => `<li><span>${esc(c.titulo)}</span><span class="estrellas" aria-label="${c.estrellas} de 5">${estrellas(c.estrellas)}</span></li>`).join("")}</ul>` : '<p class="sin-datos">Todavía no calificó nada.</p>'}
        <h4>Mi lista (${p.lista.length})</h4>
        <div>${p.lista.length ? p.lista.map(t => `<span class="etiqueta">${esc(t.titulo)}</span>`).join("") : '<span class="sin-datos">Vacía</span>'}</div>
        <h4>Se le recomienda</h4>
        <div class="mini-portadas">${p.recomendaciones.slice(0, 6).map(r => `<img src="${portada(r.portada)}" alt="${esc(r.titulo)}" title="${esc(r.titulo)} · ${r.puntaje}%" loading="lazy">`).join("")}</div>
      </div>`).join("")}</div>` : `<div class="caja"><p class="sin-datos">Esta cuenta todavía no creó perfiles.</p></div>`;
    } else {
      const lista = todasRecos().filter(r => perfilFiltro < 0 || r.iPerfil === perfilFiltro);
      const r = lista[Math.min(recoElegida, lista.length - 1)];
      cuerpo = `<div class="caja entra">
        <h3 style="font-size:16px">Películas y series que se le recomiendan</h3>
        ${u.perfiles.length > 1 ? `<div class="filtro-perfil"><button type="button" class="chip ${perfilFiltro < 0 ? "activo" : ""}" data-filtro="-1">Todos los perfiles</button>${u.perfiles.map((p, i) => `<button type="button" class="chip ${perfilFiltro === i ? "activo" : ""}" data-filtro="${i}">${esc(p.nombre)}</button>`).join("")}</div>` : ""}
        ${filaPortadas(lista, false, r)}
        ${r ? '<div class="nota-segura">Toca una portada para ver cómo pensó el árbol.</div>' : ""}
      </div>
      ${r ? `<div class="dos-col">
        <div class="caja entra"><div class="ficha">
          <img src="${portada(r.portada)}" alt="">
          <div style="min-width:0"><b style="font-size:18px">${esc(r.titulo)}</b>
            <div class="sin-datos">${esc(r.tipo)} · ${r.anio} · para ${iniPerfil(r.perfil, true)}${esc(r.perfil.nombre)}</div>
            <div style="margin-top:12px;font-size:13px">Qué tanto le gustará</div>
            <div class="barra-gusto"><i style="width:${r.puntaje}%"></i></div>
            <div class="grande">${r.puntaje}%</div>
            <p>${esc(r.generos.join(" · "))}</p>
          </div></div></div>
        <div class="caja entra" style="animation-delay:.1s"><b>Así pensó el árbol para «${esc(r.titulo)}»</b>
          <div class="arbol">${arbol(r)}</div>
          <div class="explica">${ico("idea", 16)} <b>En palabras simples:</b> ${esc(r.motivo)}</div>
        </div>
      </div>` : ""}`;
    }
    $("#detalle").innerHTML = `<div class="titulo-detalle"><h2>${avatar(u)} ${esc(u.nombre)}</h2>
      <div>${u.nuevo ? `<span class="etiqueta nuevo">${ico("nuevo", 11)} Nuevo</span>` : ""}${u.bloqueado ? `<span class="etiqueta roja">${ico("candado", 12)} Bloqueado</span>` : `<span class="etiqueta">${ico("ok", 12)} Activo</span>`}</div></div>
      <div class="pestanas">${tabs.map(([k, t]) => `<button type="button" class="chip ${pestana === k ? "activo" : ""}" data-tab="${k}">${t}</button>`).join("")}</div>
      ${cuerpo}`;
    document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { pestana = b.dataset.tab; recoElegida = 0; perfilFiltro = -1; pintarDetalle(); });
    document.querySelectorAll("[data-filtro]").forEach(b => b.onclick = () => { perfilFiltro = Number(b.dataset.filtro); recoElegida = 0; pintarDetalle(); });
    document.querySelectorAll("[data-reco]").forEach(b => b.onclick = () => {
      if (b.dataset.ir) { pestana = "recos"; perfilFiltro = -1; }
      recoElegida = Number(b.dataset.reco); pintarDetalle();
    });
  }

  // ===== Arranque =====
  (async () => {
    try {
      const s = await api("/cuenta/sesion");
      if (!s.admin) { location.href = "ingresar.html"; return; }
      datos = await api("/admin/resumen");
      pintarCifras(); pintarFiltro(); pintarLista();
      const primero = filtrados()[0];
      if (primero && innerWidth > 900) abrir(primero.id);
    } catch (e) {
      $("#lista").innerHTML = `<div class="error-caja"><b>${esc(e.message)}</b><p>${esc(e.detalle || "")}</p></div>`;
    }
  })();
})();
