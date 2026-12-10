// Entrada: al tocar se reproduce el video con los personajes (horizontal en PC y tablet,
// vertical en celular). Si el video no carga, se muestra la animación E3 de antes.
// Empieza con un toque porque el navegador no deja sonar música sin uno.
(() => {
  const colores = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5)"];
  const escena = document.getElementById("escena");
  let empezo = false;
  let destino = "ingresar.html";

  document.getElementById("letrero").innerHTML = [..."StreamFlix"]
    .map((l, i) => `<b style="--c:${colores[i % 5]};--d:${i * 0.06}s">${l}</b>`).join("");
  document.getElementById("ondas").innerHTML = [0, 1, 2, 3]
    .map(i => `<i class="onda" style="--c:${colores[i]};--d:${1.1 + i * 0.2}s"></i>`).join("");
  document.getElementById("estrellas").innerHTML = Array.from({ length: 90 },
    () => `<i style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;animation-delay:${Math.random() * 2.4}s"></i>`).join("");

  const botonSonido = document.getElementById("sonido");
  const video = document.getElementById("video");
  const pintar = () => { botonSonido.textContent = Sonido.activo ? "🔊" : "🔇"; video.muted = !Sonido.activo; };
  pintar();
  botonSonido.addEventListener("click", e => { e.stopPropagation(); Sonido.cambiar(); pintar(); });

  const forma = innerHeight > innerWidth ? "v" : "h";
  // MP4 (H.264) primero: en algunas PC la tarjeta de video falla con el WebM (VP9)
  // y el video se traba en el primer cuadro o se pinta solo la mitad.
  video.innerHTML = `<source src="${medio(`video/entrada-${forma}.mp4`)}" type="video/mp4">`;
  video.load();
  // Copia ampliada y difuminada detrás, para rellenar los lados cuando el video no llena la pantalla.
  // Solo se descarga si hace falta, para no bajar el mismo video dos veces.
  const fondoVideo = document.getElementById("video-fondo");
  fondoVideo.preload = "none";
  const cargarFondo = () => {
    if (fondoVideo.hidden || fondoVideo.childElementCount) return;
    fondoVideo.innerHTML = video.innerHTML;
    fondoVideo.load();
  };
  // Si la pantalla tiene otra forma que el video, se muestra completo para no cortar el logo.
  const ajustarVideo = () => {
    const pantalla = innerWidth / innerHeight, delVideo = forma === "v" ? 9 / 16 : 16 / 9;
    const diferencia = pantalla / delVideo;
    // Hasta 1.45 en PC: llena pantallas anchas (barra de favoritos, 21:9) sin cortar el logo de arriba.
    const tope = forma === "h" ? 1.45 : 1.16;
    const llena = diferencia > 0.86 && diferencia < tope;
    video.style.objectFit = llena ? "cover" : "contain";
    video.style.objectPosition = forma === "h" ? "50% 35%" : "50% 50%";
    fondoVideo.hidden = llena;
    cargarFondo();
    if (empezo && !llena && fondoVideo.paused) { fondoVideo.currentTime = video.currentTime; fondoVideo.play().catch(() => {}); }
  };
  ajustarVideo();
  addEventListener("resize", ajustarVideo);

  api("/cuenta/sesion").then(r => {
    if (r.conectado) destino = r.admin ? "admin.html" : r.perfilId ? "inicio.html" : "perfiles.html";
  }).catch(e => mostrarError(e));

  function animacionDeAntes() {
    escena.classList.remove("con-video");
    escena.classList.add("va");
    Sonido.musicaEntrada();
    setTimeout(irse, 4300);
  }

  function empezar() {
    if (empezo) return;
    empezo = true;
    video.muted = !Sonido.activo;
    escena.classList.add("con-video");
    video.play().then(() => { if (!fondoVideo.hidden) fondoVideo.play().catch(() => {}); }).catch(animacionDeAntes);
    // Si el video sigue quieto a los 6 s (internet lento o falla al leerlo), sigue la animación de antes.
    setTimeout(() => {
      if (video.currentTime < 0.3 && escena.classList.contains("con-video")) { video.pause(); fondoVideo.pause(); animacionDeAntes(); }
    }, 6000);
  }

  video.addEventListener("ended", irse);
  video.addEventListener("error", () => { if (empezo && escena.classList.contains("con-video")) animacionDeAntes(); }, true);

  function irse() {
    document.body.style.transition = "opacity .5s";
    document.body.style.opacity = "0";
    setTimeout(() => { location.href = destino; }, 450);
  }

  escena.addEventListener("click", e => { if (e.target.id !== "saltar") empezar(); });
  document.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") empezar(); });
  document.getElementById("saltar").addEventListener("click", e => { e.stopPropagation(); irse(); });
})();
