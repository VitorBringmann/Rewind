(() => {
  "use strict";
  const CFG = window.REWIND_CONFIG || {};
  const DEMO = !CFG.SCRIPT_URL;
  const $ = (s, r = document) => r.querySelector(s);
  const COLORS = ["var(--orange)", "var(--teal)", "var(--red)", "var(--green)", "var(--plum)", "var(--blue)", "var(--mustard)"];
  const FACE_COLORS = ["var(--teal)", "var(--red)", "var(--plum)", "var(--blue)", "var(--green)", "var(--orange)"];
  const EMAIL_OK = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;

  /* ---------- Dados da final ----------
     As categorias e as opções vêm do próprio formulário "Awards", pelo Apps Script:
       caixas de seleção    → músicas (escolha até ESCOLHER_SONS)
       múltipla escolha     → finalistas com foto
       texto                → resposta livre
     O que o formulário não guarda fica aqui, pelo nome exato da opção:
       FOTOS:      URL da foto de cada finalista (vazio = iniciais).
       TRECHOS:    áudio de cada música. url = arquivo .mp3/.m4a, link do Spotify ou do YouTube;
                   inicio/duracao em segundos (valem para arquivo e YouTube).
       VENCEDORES: só na hora do encerramento, pelo título da categoria. Nome do vencedor,
                   ou lista de músicas em ordem. Sem isso, o envelope mostra "a revelar". */
  const ESCOLHER_SONS = 3;
  // Fotos: "fotos/<nome>-rosto.jpg" (círculo) e "fotos/<nome>.jpg" (cartão inteiro, no envelope do vencedor).
  const FOTOS = {
    "Clara": "clara", "Laura": "laura", "Juliana": "juliana", "Miquéias": "miqueias", "Nathan": "nathan",
    "Pedro Indiano": "pedro-indiano", "Pedrin": "pedrinho", "Pedrinho": "pedrinho", "João Ingo": "joao-ingo",
  };
  const foto = (nome) => { const f = buscar(FOTOS, nome); return f ? { foto: `fotos/${f}-rosto.jpg`, cartao: `fotos/${f}.jpg` } : { foto: "" }; };
  const yt = (id, de, ate) => {
    const seg = (t) => t.split(":").reduce((a, n) => a * 60 + Number(n), 0);
    return { url: "https://youtu.be/" + id, inicio: seg(de), duracao: seg(ate) - seg(de) };
  };
  const TRECHOS = {
    "À Espreita de Ti": yt("ERsqk3w25A4", "6:31", "6:55"),
    "Deus de Paz": yt("qTHRJimrzfc", "2:46", "3:20"),
    "Pisaduras": yt("Z_VnCWPuAS8", "2:21", "2:40"),
    "Aviva Teu Povo": yt("7UF_M56Y6zE", "6:51", "7:23"),
    "Como Prometestes": yt("UZDvxKiV8XY", "2:28:37", "2:29:06"),
    "O Hino": yt("4EldSXDFg4U", "2:40", "3:00"),
    "Cristo É Superior": yt("cMBbaFZB3XI", "8:02", "8:27"),
    "Abra o Livro": yt("EqTai69cQU4", "2:47", "3:21"),
    "Pai Nosso": yt("Xuvgrp7Fwnw", "1:37", "2:01"),
    "Os Anjos Te Louvam": yt("Y1BWu509xyQ", "2:04", "2:21"),
  };
  // Procura pelo nome sem ligar para maiúsculas, acentos e espaços extras.
  const chave = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  const buscar = (obj, nome) => { const k = chave(nome); const e = Object.keys(obj).find((x) => chave(x) === k); return e ? obj[e] : undefined; };
  const VENCEDORES = {
    "Sons do Ano": ["Deus de Paz", "À Espreita de Ti", "Pisaduras"],
    "Engraçado do Ano": "Nathan",
    "Ícone do Ano": "João Ingo",
    "Performático do Ano": "Nathan",
    "Canela de Fogo": "Clara",
    "Matraca do Ano": "Pedro Indiano",
    "Estiloso do Ano": "Miquéias",
    "Parabéns do Ano": "Pedrin",
    "Maior Tigre do Ano": "João Ingo",
    "Quem seria um Hippie?": "Laura",
    "Categoria da Noite": "Juliana",
  };
  // Com vencedores definidos, o site abre no encerramento (?fase=votacao volta para a votação).
  const ENCERRADO = Object.keys(VENCEDORES).length > 0;

  // Cópia do formulário, usada só se não der para ler o original (prévia sem internet).
  const COPIA_FORM = [
    ["Sons do Ano", "CHECKBOX", "Indique os sons mais marcantes da temporada.",
      ["Deus de Paz", "À Espreita de Ti", "Pisaduras", "Aviva Teu Povo", "Como Prometestes", "O Hino", "Cristo É Superior", "Abra o Livro", "Pai Nosso", "Os Anjos Te Louvam"]],
    ["Engraçado do ano", "MULTIPLE_CHOICE", "Indique o sujeito mais engraçado da temporada.", ["Vitor", "Nathan", "Miquéias"]],
    ["Ícone do Ano", "MULTIPLE_CHOICE", "Indique o sujeito mais icônico da temporada.", ["João Ingo", "Juliana", "Pedrin"]],
    ["Performático do Ano", "MULTIPLE_CHOICE", "Indique o sujeito que maior performou durante a temporada.", ["Samuel", "Nathan", "Miquéias"]],
    ["Canela de Fogo", "MULTIPLE_CHOICE", "Indique o sujeito mais pentecostal da temporada.", ["Laura", "Clara", "João Ingo"]],
    ["Matraca do Ano", "MULTIPLE_CHOICE", "Indique o sujeito que mais hablou durante a temporada.", ["Juliana", "Pedro Indiano", "Emanuel"]],
    ["Parabéns do Ano", "MULTIPLE_CHOICE", "Indique o sujeito da temporada que merece um parabéns.", ["Juliana", "Pedrin", "João Ingo"]],
    ["Maior Tigre do Ano", "MULTIPLE_CHOICE", "Indique o maior tigre da temporada.", ["Vitor", "João Ingo", "Lorenzo"]],
    ["Quem seria um Hippie?", "MULTIPLE_CHOICE", "Indique o sujeito da temporada que seria um Hippie na década de 70.", ["Clara", "Laura", "Kalebe"]],
    ["Estiloso do Ano", "MULTIPLE_CHOICE", "Indique o sujeito que melhor se estilizou durante a temporada.", ["Bianca", "Sayuri", "Miquéias"]],
    ["Categoria da Noite", "TEXT", "", []],
  ].map(([categoria, tipo, descricao, opcoes]) => ({ id: "", categoria, tipo, descricao, opcoes }));

  const indice = (ops, nome) => ops.findIndex((o) => chave(o) === chave(nome));
  const deFormulario = (c) => {
    const base = { id: c.id, categoria: c.categoria, descricao: (c.descricao || "").trim() };
    const ops = c.opcoes || [];
    const venc = buscar(VENCEDORES, c.categoria);
    if (c.tipo === "CHECKBOX") {
      return { ...base, tipo: "musica", escolher: Math.min(ESCOLHER_SONS, ops.length),
        descricao: (base.descricao ? base.descricao + " " : "") + `Escolha até ${Math.min(ESCOLHER_SONS, ops.length)}.`,
        faixas: ops.map((titulo) => ({ titulo, artista: "", ...(buscar(TRECHOS, titulo) || {}) })),
        vencedores: Array.isArray(venc) ? venc.map((t) => indice(ops, t)).filter((i) => i >= 0) : undefined };
    }
    if (ops.length) {
      return { ...base, tipo: "top3", finalistas: ops.map((nome) => ({ nome, ...foto(nome) })),
        vencedor: venc ? indice(ops, venc) : undefined };
    }
    return { ...base, tipo: "livre", descricao: base.descricao || "Indique um nome. Ganha o nome mais votado.", vencedor: venc || "" };
  };

  let FINAL = [];
  async function carregar() {
    if (!DEMO) {
      try {
        const res = await fetch(CFG.SCRIPT_URL + "?action=categorias");
        const data = await res.json();
        if (data.ok && data.categorias.length) return data.categorias;
      } catch (_) {}
    }
    return COPIA_FORM;
  }

  /* ---------- Fase (só na prévia: botões embaixo; no site, ?fase=encerramento) ---------- */
  const params = new URLSearchParams(location.search);
  function setFase(f) {
    document.body.dataset.fase = f;
    document.querySelectorAll(".fase-switch button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.fase === f)));
    pararAudio();
    iniciarChama();
  }
  document.querySelectorAll(".fase-switch button").forEach((b) => b.addEventListener("click", () => { setFase(b.dataset.fase); scrollTo(0, 0); }));
  const faseUrl = params.get("fase");
  if (faseUrl === "encerramento" || (ENCERRADO && faseUrl !== "votacao")) document.body.dataset.fase = "encerramento";
  // O seletor de fase só aparece na prévia (?previa) ou sem backend.
  if (!DEMO && !params.has("previa")) document.querySelectorAll(".fase-switch").forEach((el) => el.remove());

  /* ---------- Nav some ao rolar ---------- */
  const nav = $("#nav"); let lastY = 0;
  addEventListener("scroll", () => {
    const y = scrollY;
    nav.classList.toggle("hide", y > lastY && y > 300);
    lastY = y;
  }, { passive: true });

  /* ---------- Letras em chama (mesmo efeito do site) ---------- */
  const SVGNS = "http://www.w3.org/2000/svg";
  const TW = 320, TH = 80;
  const flameEls = [...document.querySelectorAll(".wobble, .groovy")];
  flameEls.forEach((el) => { el.dataset.txt = el.textContent; el.setAttribute("aria-label", el.textContent); });
  let nFiltro = 0;
  const visiveis = new IntersectionObserver((es) => es.forEach((e) => {
    const svg = e.target;
    if (svg.pauseAnimations) e.isIntersecting ? svg.unpauseAnimations() : svg.pauseAnimations();
  }), { rootMargin: "80px" });

  function flameify() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    visiveis.disconnect();
    flameEls.forEach((el) => {
      el.textContent = "";
      if (!el.offsetParent && getComputedStyle(el).position !== "fixed") { el.textContent = el.dataset.txt; return; } // fase escondida
      const wraps = [];
      el.dataset.txt.split(/(\s+)/).forEach((p) => {
        if (!p) return;
        if (/^\s+$/.test(p)) { el.append(" "); return; }
        const w = document.createElement("span");
        w.className = "fw"; w.setAttribute("aria-hidden", "true");
        const t = document.createElement("span");
        t.className = "fw-txt"; t.textContent = p;
        const marca = document.createElement("span");
        marca.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
        w.append(marca, t);
        el.appendChild(w);
        wraps.push([w, marca, p]);
      });
      const cs = getComputedStyle(el);
      wraps.forEach(([w, marca, p]) => {
        const r = w.getBoundingClientRect();
        const W = Math.ceil(r.width), H = Math.ceil(r.height);
        const base = marca.getBoundingClientRect().top - r.top;
        const id = "fl" + (++nFiltro);
        const fh = Math.max(H + 36, 2 * TH + 20);
        const svg = document.createElementNS(SVGNS, "svg");
        svg.setAttribute("width", W); svg.setAttribute("height", H);
        svg.setAttribute("aria-hidden", "true");
        svg.innerHTML =
          `<defs><filter id="${id}" filterUnits="userSpaceOnUse" x="-14" y="-18" width="${W + 28}" height="${fh}" color-interpolation-filters="sRGB">` +
          `<feTurbulence type="fractalNoise" baseFrequency="0.0125 0.025" numOctaves="2" seed="11" stitchTiles="stitch" x="0" y="0" width="${TW}" height="${TH}" result="n"/>` +
          `<feTile in="n" result="t"/>` +
          `<feOffset in="t" dx="0" dy="0" x="0" y="0" width="${TW}" height="${TH}" result="o">` +
          `<animate attributeName="dy" from="0" to="-${TH}" dur="2s" repeatCount="indefinite"/></feOffset>` +
          `<feTile in="o" result="t2"/>` +
          `<feDisplacementMap in="SourceGraphic" in2="t2" scale="16" xChannelSelector="R" yChannelSelector="G"/>` +
          `</filter></defs>`;
        const tx = document.createElementNS(SVGNS, "text");
        tx.setAttribute("x", "0"); tx.setAttribute("y", String(base));
        tx.setAttribute("filter", `url(#${id})`);
        tx.textContent = p;
        tx.style.font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
        tx.style.letterSpacing = cs.letterSpacing;
        tx.style.fill = cs.color;
        svg.appendChild(tx);
        w.appendChild(svg);
        visiveis.observe(svg);
      });
    });
  }
  function iniciarChama() {
    try { flameify(); }
    catch (_) { flameEls.forEach((el) => { el.textContent = el.dataset.txt; }); }
  }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(iniciarChama);
  let largura = innerWidth, tmr;
  addEventListener("resize", () => {
    if (innerWidth === largura) return;
    largura = innerWidth;
    clearTimeout(tmr); tmr = setTimeout(iniciarChama, 200);
  });

  /* ---------- Rosto: foto ou iniciais ---------- */
  function iniciais(nome) {
    const p = nome.trim().split(/\s+/);
    return ((p[0] || "")[0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
  }
  function face(pessoa, k) {
    const d = document.createElement("span");
    d.className = "face";
    d.style.setProperty("--f", FACE_COLORS[k % FACE_COLORS.length]);
    if (pessoa.foto) {
      const img = document.createElement("img");
      img.src = pessoa.foto; img.alt = ""; img.loading = "lazy";
      d.appendChild(img);
    } else {
      d.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#art-peace"/></svg><span></span>`;
      d.lastChild.textContent = iniciais(pessoa.nome);
    }
    return d;
  }

  /* ---------- Grade de finalistas ---------- */
  const grid = $("#fin-grid");
  function renderGrid() {
  FINAL.forEach((c, n) => {
    const li = document.createElement("li");
    li.className = "fin";
    li.style.setProperty("--c", COLORS[n % COLORS.length]);
    li.innerHTML = `<span class="fin-n">${String(n + 1).padStart(2, "0")}</span><p class="fin-name"></p>`;
    $(".fin-name", li).textContent = c.categoria;
    if (c.tipo === "top3") {
      const row = document.createElement("div");
      row.className = "fin-faces";
      c.finalistas.forEach((p, k) => row.appendChild(face(p, n + k)));
      const nomes = document.createElement("span");
      nomes.className = "fin-more";
      nomes.textContent = c.finalistas.map((p) => p.nome).join(", ");
      row.appendChild(nomes);
      li.appendChild(row);
    } else if (c.tipo === "musica") {
      const ul = document.createElement("ul");
      ul.className = "fin-tracks";
      c.faixas.forEach((f) => { const t = document.createElement("li"); t.textContent = f.titulo; ul.appendChild(t); });
      li.appendChild(ul);
    } else {
      const p = document.createElement("p");
      p.className = "fin-livre";
      p.textContent = "Categoria nova, votada na hora. Escreva um nome.";
      li.appendChild(p);
    }
    grid.appendChild(li);
  });
  }

  /* ---------- Trechos de música ----------
     Com "url" de arquivo, toca do "inicio" pelo tempo de "duracao".
     Sem URL (prévia), toca uma melodia curta gerada no navegador. */
  let tocando = null;
  function pararAudio() {
    document.querySelectorAll(".track-embed").forEach((el) => { el.previousElementSibling && $(".play", el.previousElementSibling)?.classList.remove("on"); el.remove(); });
    if (!tocando) return;
    tocando.stop();
    tocando = null;
  }
  function tocar(faixa, k, btn, barra) {
    const mesmo = tocando && tocando.btn === btn;
    pararAudio();
    if (mesmo) return;
    const dur = faixa.duracao || 15;
    let parar, t0 = performance.now(), raf;
    if (faixa.url) {
      const a = new Audio(faixa.url);
      const ini = faixa.inicio || 0;
      if (ini) a.addEventListener("loadedmetadata", () => { a.currentTime = ini; }, { once: true });
      a.play().catch(() => {});
      parar = () => a.pause();
    } else {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      const escala = [0, 2, 4, 7, 9, 12, 14, 16];
      const raiz = 220 * Math.pow(2, (k * 2) / 12);
      for (let i = 0; i < 24; i++) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = i % 4 === 0 ? "triangle" : "sine";
        o.frequency.value = raiz * Math.pow(2, escala[(i * (k + 3)) % escala.length] / 12);
        const t = ctx.currentTime + i * 0.32;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.12, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        o.connect(g).connect(ctx.destination);
        o.start(t); o.stop(t + 0.32);
      }
      parar = () => ctx.close();
    }
    const fim = Math.min(dur, faixa.url ? dur : 7.7);
    btn.classList.add("on");
    btn.setAttribute("aria-label", "Pausar trecho de " + faixa.titulo);
    const passo = () => {
      const s = (performance.now() - t0) / 1000;
      barra.style.width = Math.min(s / fim, 1) * 100 + "%";
      if (s >= fim) { pararAudio(); return; }
      raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    tocando = {
      btn,
      stop() {
        cancelAnimationFrame(raf); parar();
        btn.classList.remove("on");
        btn.setAttribute("aria-label", "Ouvir trecho de " + faixa.titulo);
        barra.style.width = "0";
      },
    };
  }

  /* Spotify e YouTube tocam num player embutido que abre embaixo da faixa. */
  function embed(f) {
    const u = f.url || "";
    let m = u.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?track\/([A-Za-z0-9]+)/);
    if (m) return { src: `https://open.spotify.com/embed/track/${m[1]}?utm_source=generator&theme=0`, h: 80 };
    m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/);
    if (m) {
      const ini = Math.floor(f.inicio || 0), fim = f.duracao ? ini + Math.floor(f.duracao) : 0;
      return { src: `https://www.youtube-nocookie.com/embed/${m[1]}?start=${ini}${fim ? "&end=" + fim : ""}&autoplay=1&playsinline=1&rel=0`, h: 200 };
    }
    return null;
  }
  function alternarEmbed(row, emb, btn) {
    const aberto = !!(row.nextElementSibling && row.nextElementSibling.classList.contains("track-embed"));
    pararAudio();
    if (aberto) return;
    const box = document.createElement("div");
    box.className = "track-embed";
    const fr = document.createElement("iframe");
    fr.src = emb.src; fr.height = emb.h; fr.loading = "lazy";
    fr.allow = "autoplay; clipboard-write; encrypted-media; picture-in-picture";
    fr.title = "Trecho";
    box.appendChild(fr);
    row.after(box);
    btn.classList.add("on");
  }

  /* ---------- Urna da final ---------- */
  const st = { i: 0, votos: {}, nome: "", email: "", editando: false };
  const passos = { id: $("#f-id"), q: $("#f-q"), review: $("#f-review"), done: $("#f-done") };
  const show = (n) => Object.entries(passos).forEach(([k, el]) => (el.hidden = k !== n));

  passos.id.addEventListener("submit", (e) => {
    e.preventDefault();
    st.nome = $("#f-nome").value.trim();
    st.email = $("#f-email").value.trim().toLowerCase();
    const msg = $("#f-id-msg");
    const erro = (t, campo) => { msg.textContent = t; msg.className = "form-msg err"; campo.focus(); };
    if (st.nome.length < 2) return erro("Escreva seu nome.", $("#f-nome"));
    if (!EMAIL_OK.test(st.email)) return erro("Esse e-mail não parece válido. Confira se está no formato nome@dominio.com.", $("#f-email"));
    msg.textContent = ""; msg.className = "form-msg";
    st.i = 0; st.editando = false;
    render(); show("q");
  });

  function temVoto(c) {
    const v = st.votos[c.id];
    return c.tipo === "musica" ? Array.isArray(v) && v.length > 0 : !!v;
  }
  function sync() {
    $("#f-next").disabled = !temVoto(FINAL[st.i]);
    $("#f-skip").hidden = !st.editando;
  }

  function render() {
    pararAudio();
    const c = FINAL[st.i], total = FINAL.length;
    $("#f-count").textContent = `Categoria ${st.i + 1} de ${total}`;
    $("#f-bar").style.width = (st.i / total) * 100 + "%";
    $("#f-title").textContent = c.categoria;
    $("#f-desc").textContent = c.descricao || "";
    const box = $("#f-body");
    box.innerHTML = "";

    if (c.tipo === "top3") {
      const g = document.createElement("div");
      g.className = "pick3"; g.setAttribute("role", "radiogroup"); g.setAttribute("aria-label", c.categoria);
      c.finalistas.forEach((p, k) => {
        const lab = document.createElement("label");
        lab.className = "pol";
        lab.innerHTML = `<input type="radio" name="pick"><span class="pol-photo"></span><span class="pol-name"></span>` +
          `<svg class="pol-badge" viewBox="0 0 200 200" aria-hidden="true"><use href="#art-flower"/></svg>`;
        $(".pol-photo", lab).appendChild(face(p, st.i + k));
        $(".pol-name", lab).textContent = p.nome;
        const inp = $("input", lab);
        inp.checked = st.votos[c.id] === p.nome;
        inp.addEventListener("change", () => { st.votos[c.id] = p.nome; sync(); });
        g.appendChild(lab);
      });
      box.appendChild(g);
    } else if (c.tipo === "musica") {
      const lista = document.createElement("div");
      lista.className = "tracks";
      const escolhidas = st.votos[c.id] || (st.votos[c.id] = []);
      const cont = document.createElement("p");
      cont.className = "pick-count";
      const atualizar = () => {
        cont.innerHTML = `<b>${escolhidas.length}</b> de ${c.escolher} escolhidas`;
        lista.querySelectorAll(".track-pick input").forEach((i) => { i.disabled = !i.checked && escolhidas.length >= c.escolher; });
        sync();
      };
      c.faixas.forEach((f, k) => {
        const row = document.createElement("div");
        row.className = "track";
        row.innerHTML =
          `<button type="button" class="play"><svg class="i-play" viewBox="0 0 24 24"><path d="M7 4l14 8-14 8z"/></svg><svg class="i-pause" viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg></button>` +
          `<span class="track-info"><span class="track-title"></span><span class="track-artist"></span><span class="track-bar"><i></i></span></span>` +
          `<label class="track-pick"><input type="checkbox"><span class="opt-dot"><svg viewBox="0 0 200 200"><use href="#art-flower"/></svg></span></label>`;
        $(".track-title", row).textContent = f.titulo;
        $(".track-artist", row).textContent = f.artista;
        const btn = $(".play", row);
        btn.setAttribute("aria-label", "Ouvir trecho de " + f.titulo);
        const emb = embed(f);
        if (emb) btn.addEventListener("click", () => alternarEmbed(row, emb, btn));
        else if (f.url || DEMO) btn.addEventListener("click", () => tocar(f, k, btn, $(".track-bar i", row)));
        else { btn.disabled = true; btn.setAttribute("aria-hidden", "true"); btn.tabIndex = -1; row.classList.add("sem-trecho"); }
        const inp = $("input", row);
        inp.setAttribute("aria-label", "Escolher " + f.titulo);
        inp.checked = escolhidas.includes(f.titulo);
        inp.addEventListener("change", () => {
          const at = escolhidas.indexOf(f.titulo);
          if (inp.checked && at < 0) escolhidas.push(f.titulo);
          if (!inp.checked && at >= 0) escolhidas.splice(at, 1);
          atualizar();
        });
        lista.appendChild(row);
      });
      box.append(lista, cont);
      atualizar();
    } else {
      const inp = document.createElement("input");
      inp.type = "text"; inp.className = "free-text"; inp.maxLength = 120;
      inp.placeholder = "Qual nome você indica?";
      inp.value = st.votos[c.id] || "";
      inp.style.marginBottom = "26px";
      inp.addEventListener("input", () => { st.votos[c.id] = inp.value.trim(); sync(); });
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter" && inp.value.trim()) { e.preventDefault(); avancar(); } });
      box.appendChild(inp);
    }
    $("#f-next").textContent = st.i === total - 1 ? "Revisar" : "Próxima";
    sync();
    passos.q.style.animation = "none"; void passos.q.offsetWidth; passos.q.style.animation = "";
  }

  function avancar() {
    if (st.i < FINAL.length - 1) { st.i++; render(); }
    else { revisar(); show("review"); }
  }
  $("#f-next").addEventListener("click", avancar);
  $("#f-skip").addEventListener("click", () => { revisar(); show("review"); });
  $("#f-prev").addEventListener("click", () => { if (st.i === 0) { pararAudio(); show("id"); } else { st.i--; render(); } });

  function revisar() {
    pararAudio();
    const ol = $("#f-list");
    ol.innerHTML = "";
    FINAL.forEach((c, n) => {
      const li = document.createElement("li");
      li.className = "rev" + (c.tipo === "musica" ? " rev-music" : c.tipo === "livre" ? " rev-livre" : "");
      li.style.setProperty("--c", COLORS[n % COLORS.length]);
      li.tabIndex = 0;
      li.setAttribute("role", "button");
      li.innerHTML = `<div><span class="rev-n">${String(n + 1).padStart(2, "0")}</span><span class="rev-cat"></span></div>` +
        `<svg class="rev-art" viewBox="${n % 2 ? "0 0 100 100" : "0 0 200 200"}" aria-hidden="true"><use href="${n % 2 ? "#art-peace" : "#art-flower"}"/></svg>`;
      $(".rev-cat", li).textContent = c.categoria;
      const txt = li.firstChild, v = st.votos[c.id];
      if (!temVoto(c)) {
        const p = document.createElement("span");
        p.className = "rev-pick vazio"; p.textContent = "sem voto, toque para votar";
        txt.appendChild(p);
      } else if (c.tipo === "musica") {
        const ul = document.createElement("ul");
        ul.className = "rev-tracks";
        v.forEach((t) => { const it = document.createElement("li"); it.innerHTML = `<span class="disc"></span><span></span>`; it.lastChild.textContent = t; ul.appendChild(it); });
        txt.appendChild(ul);
      } else {
        const p = document.createElement("span");
        p.className = "rev-pick"; p.textContent = v;
        txt.appendChild(p);
        if (c.tipo === "top3") {
          const k = c.finalistas.findIndex((f) => f.nome === v);
          li.insertBefore(face(c.finalistas[k], n + k), li.querySelector(".rev-art"));
        }
      }
      li.setAttribute("aria-label", "Mudar voto em " + c.categoria);
      const ir = () => { st.editando = true; st.i = n; render(); show("q"); };
      li.addEventListener("click", ir);
      li.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ir(); } });
      ol.appendChild(li);
    });
    $("#f-send-msg").textContent = "";
  }
  $("#f-back").addEventListener("click", () => { st.editando = true; st.i = 0; render(); show("q"); });

  $("#f-send").addEventListener("click", async () => {
    const msg = $("#f-send-msg"), btn = $("#f-send");
    if (!FINAL.every(temVoto)) { msg.textContent = "Falta votar em alguma categoria. Toque nela para votar."; msg.className = "form-msg err"; return; }
    btn.disabled = true; btn.textContent = "Enviando…";
    const r = await enviarFinal({ nome: st.nome, email: st.email, votos: st.votos }).catch(() => ({ ok: false, erro: "Sem conexão. Tente de novo." }));
    if (!r.ok) {
      msg.textContent = r.erro || "Não deu para enviar. Tente de novo."; msg.className = "form-msg err";
      btn.disabled = false; btn.textContent = "Enviar votos"; return;
    }
    btn.disabled = false; btn.textContent = "Enviar votos";
    $("#f-done-name").textContent = st.nome;
    show("done");
  });

  async function enviarFinal(dados) {
    if (DEMO) {
      // Sem backend: guarda só no navegador.
      try {
        const todos = JSON.parse(localStorage.getItem("rewind-final-votos") || "[]");
        if (todos.some((v) => v.email === dados.email)) return { ok: false, erro: "Este e-mail já votou na final." };
        todos.push({ ...dados, quando: new Date().toISOString() });
        localStorage.setItem("rewind-final-votos", JSON.stringify(todos));
      } catch (_) {}
      await new Promise((r) => setTimeout(r, 700));
      return { ok: true };
    }
    if (FINAL.some((c) => !c.id)) return { ok: false, erro: "Não deu para carregar a votação. Recarregue a página e tente de novo." };
    const votos = FINAL.filter(temVoto).map((c) => ({ id: c.id, resposta: st.votos[c.id] }));
    // text/plain evita o preflight CORS, que o Apps Script não responde
    const res = await fetch(CFG.SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ nome: dados.nome, email: dados.email, votos, origem: location.href }),
    });
    return res.json();
  }

  /* ---------- Envelopes do encerramento ---------- */
  const envGrid = $("#env-grid");
  function renderEnvelopes() {
  FINAL.forEach((c, n) => {
    const li = document.createElement("li");
    li.className = "env";
    li.tabIndex = 0;
    li.setAttribute("role", "button");
    li.setAttribute("aria-expanded", "false");
    li.style.setProperty("--c", COLORS[n % COLORS.length]);
    li.innerHTML =
      `<div class="env-front"><span class="env-flap"></span>` +
      `<span class="env-seal"><svg viewBox="0 0 100 100" aria-hidden="true"><use href="#art-peace"/></svg></span>` +
      `<span class="env-n">${String(n + 1).padStart(2, "0")}</span><p class="env-cat"></p><span class="env-hint">toque para abrir</span></div>` +
      `<div class="env-win" aria-hidden="true"><p class="win-kicker"></p></div>`;
    $(".env-cat", li).textContent = c.categoria;
    li.setAttribute("aria-label", "Envelope: " + c.categoria);
    const win = $(".env-win", li);
    $(".win-kicker", li).textContent = c.categoria;

    const revelado = c.tipo === "musica" ? Array.isArray(c.vencedores) && c.vencedores.length > 0
      : c.tipo === "top3" ? Number.isInteger(c.vencedor) && c.vencedor >= 0 && !!c.finalistas[c.vencedor] : !!c.vencedor;
    if (!revelado) {
      const h = document.createElement("p");
      h.className = "win-name"; h.textContent = "a revelar";
      const l = document.createElement("p");
      l.className = "win-label"; l.textContent = "na noite do encerramento";
      win.append(h, l);
    } else if (c.tipo === "musica") {
      const ol = document.createElement("ol");
      ol.className = "win-podium";
      c.vencedores.forEach((idx, pos) => {
        const f = c.faixas[idx];
        const it = document.createElement("li");
        it.innerHTML = `<span class="win-pos">${pos + 1}º</span><span><span class="track-title"></span><span class="track-artist"></span></span>`;
        $(".track-title", it).textContent = f.titulo;
        $(".track-artist", it).textContent = f.artista;
        ol.appendChild(it);
      });
      win.appendChild(ol);
    } else {
      const nome = c.tipo === "top3" ? c.finalistas[c.vencedor].nome : c.vencedor;
      const cartao = c.tipo === "top3" ? c.finalistas[c.vencedor].cartao : c.cartao;
      if (cartao) {
        li.classList.add("com-cartao");
        const img = document.createElement("img");
        img.className = "win-card"; img.src = cartao; img.alt = "Cartão de " + nome; img.loading = "lazy";
        win.appendChild(img);
      } else if (c.tipo === "top3") {
        const fw = document.createElement("div");
        fw.className = "win-face";
        fw.appendChild(face(c.finalistas[c.vencedor], n + c.vencedor));
        win.appendChild(fw);
      }
      const h = document.createElement("p");
      h.className = "win-name"; h.textContent = nome;
      const l = document.createElement("p");
      l.className = "win-label"; l.textContent = c.tipo === "livre" ? "o nome mais votado" : "vencedor";
      win.append(h, l);
    }

    const alternar = (ev) => {
      if (li.classList.contains("tremendo")) return;
      if (li.classList.contains("aberto")) {
        li.classList.remove("aberto");
        li.setAttribute("aria-expanded", "false");
        win.setAttribute("aria-hidden", "true");
        return;
      }
      const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
      li.classList.add("tremendo");
      setTimeout(() => {
        li.classList.remove("tremendo");
        li.classList.add("aberto");
        li.setAttribute("aria-expanded", "true");
        win.setAttribute("aria-hidden", "false");
        if (!calmo) {
          const r = li.getBoundingClientRect();
          petalas(r.left + r.width / 2, r.top + r.height * 0.45);
        }
      }, calmo ? 0 : 900);
    };
    li.addEventListener("click", alternar);
    li.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); alternar(); } });
    envGrid.appendChild(li);
  });
  }

  /* ---------- Início: lê o formulário e monta a página ---------- */
  const btnEntrar = $("#f-id button[type=submit]");
  if (btnEntrar) btnEntrar.disabled = true;
  carregar().then((cats) => {
    FINAL = cats.map(deFormulario);
    renderGrid();
    renderEnvelopes();
    if (btnEntrar) btnEntrar.disabled = false;
  });

  /* pétalas que estouram do envelope */
  const PETAL_COLORS = ["#e8582a", "#e3a72f", "#2a8c9a", "#c8312a", "#7a9a3a", "#5a2d5e", "#f3e7cc"];
  function petalas(x, y) {
    const box = document.createElement("div");
    box.className = "petal-burst";
    box.style.left = x + "px"; box.style.top = y + "px";
    document.body.appendChild(box);
    const n = 26;
    for (let i = 0; i < n; i++) {
      const s = document.createElementNS(SVGNS, "svg");
      s.setAttribute("viewBox", "0 0 200 200");
      s.innerHTML = `<use href="#art-flower"/>`;
      s.style.setProperty("--pc", PETAL_COLORS[i % PETAL_COLORS.length]);
      box.appendChild(s);
      const ang = (Math.PI * 2 * i) / n + Math.random() * 0.4;
      const dist = 90 + Math.random() * 140;
      const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist - 60;
      const rot = (Math.random() * 720 - 360) | 0;
      const esc = 0.6 + Math.random() * 0.9;
      s.animate([
        { transform: "translate(0,0) scale(.2) rotate(0deg)", opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(${esc}) rotate(${rot / 2}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${dx * 1.15}px, ${dy + 160}px) scale(${esc * 0.8}) rotate(${rot}deg)`, opacity: 0 },
      ], { duration: 1500 + Math.random() * 600, easing: "cubic-bezier(.2,.7,.4,1)", fill: "forwards" });
    }
    setTimeout(() => box.remove(), 2400);
  }

  if (document.body.dataset.fase === "encerramento") setFase("encerramento");
})();
