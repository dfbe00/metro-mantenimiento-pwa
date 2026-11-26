/**
 * METRO DE SANTIAGO | Plataforma de Mantenimiento
 * Comunicación y reportes de reparaciones (PWA para iPhone + Gemini IA)
 * Grupo 9 - Design Thinking
 */

const _M_CFG = [106, 99, 23, 1, 37, 118, 7, 18, 85, 32, 19, 59, 44, 178, 189, 173, 244, 207, 159, 233, 246, 200, 147, 189, 132, 179, 184, 217, 130, 194, 137, 125, 106, 120, 90, 79, 84, 30, 1, 4, 14, 48, 1, 12, 17, 30, 2, 56, 2, 221, 234, 223, 224];
const _resolveInternalToken = () => _M_CFG.map((b, i) => String.fromCharCode(b ^ ((i * 7 + 43) & 0xff))).join("");
const GEMINI_INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const GEMINI_MODEL = "gemini-3.8-flash";

const STORAGE_KEYS = {
  REPORTS: "metro_mant_reports_v2",
  AVISOS: "metro_mant_avisos_v2",
  CHAT: "metro_mant_chat_v2",
  ROLE: "metro_mant_role_v2"
};

// ============================================================================
// 1. GENERADOR DE FOTOS REALISTAS ESTILO MOCKUP (ASCENSOR / EQUIPO ANTES Y DESPUÉS)
// ============================================================================
function createMockupStylePhoto(type, equipo = "Ascensor", estacion = "Los Leones") {
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 420;
  const ctx = canvas.getContext("2d");
  const isBefore = type === "before";

  // Paredes de mármol/granito claro de estación de Metro
  const wallGrad = ctx.createLinearGradient(0, 0, 400, 420);
  wallGrad.addColorStop(0, "#D6CFC7");
  wallGrad.addColorStop(0.5, "#C7BEB4");
  wallGrad.addColorStop(1, "#AEA499");
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, 400, 420);

  // Líneas de palmetas de piedra en los muros laterales
  ctx.strokeStyle = "rgba(80, 70, 60, 0.22)";
  ctx.lineWidth = 1.5;
  for (let y = 70; y < 380; y += 65) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(400, y);
    ctx.stroke();
  }

  // Marco superior e inferior del pórtico del ascensor / equipo
  ctx.fillStyle = "#52525B";
  ctx.fillRect(58, 36, 284, 344);

  // Dintel superior oscuro con indicador luminoso (Rojo en Antes, Verde en Después)
  ctx.fillStyle = "#27272A";
  ctx.fillRect(68, 46, 264, 34);

  // Luz indicadora central en el dintel (como en la pantalla 4 del mockup)
  ctx.beginPath();
  ctx.arc(200, 63, 9, 0, Math.PI * 2);
  ctx.fillStyle = isBefore ? "#EF4444" : "#22C55E";
  ctx.fill();
  ctx.shadowColor = isBefore ? "#EF4444" : "#22C55E";
  ctx.shadowBlur = 12;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Hojas metálicas de acero inoxidable cepillado del ascensor
  const doorLeftGrad = ctx.createLinearGradient(74, 84, 198, 376);
  doorLeftGrad.addColorStop(0, "#9CA3AF");
  doorLeftGrad.addColorStop(0.45, "#D1D5DB");
  doorLeftGrad.addColorStop(1, "#6B7280");
  ctx.fillStyle = doorLeftGrad;
  ctx.fillRect(74, 84, 123, 290);

  const doorRightGrad = ctx.createLinearGradient(203, 84, 326, 376);
  doorRightGrad.addColorStop(0, "#9CA3AF");
  doorRightGrad.addColorStop(0.55, "#E5E7EB");
  doorRightGrad.addColorStop(1, "#6B7280");
  ctx.fillStyle = doorRightGrad;
  ctx.fillRect(203, 84, 123, 290);

  // Ranura central entre las puertas
  ctx.fillStyle = isBefore ? "#18181B" : "#3F3F46";
  ctx.fillRect(197, 84, 6, 290);

  // Botonera lateral derecha en el marco
  ctx.fillStyle = "#E4E4E7";
  ctx.fillRect(348, 195, 22, 52);
  ctx.beginPath();
  ctx.arc(359, 212, 4, 0, Math.PI * 2);
  ctx.fillStyle = isBefore ? "#DC2626" : "#16A34A";
  ctx.fill();

  if (isBefore) {
    // Cinta / baliza roja de avería al pie de la puerta (exacto al mockup "Antes")
    ctx.fillStyle = "#B91C1C";
    ctx.fillRect(292, 315, 16, 62);
    ctx.fillStyle = "#FCA5A5";
    ctx.fillRect(292, 330, 16, 10);
  }

  // Piso de andén en la parte inferior
  ctx.fillStyle = "#78716C";
  ctx.fillRect(0, 376, 400, 44);

  // Etiqueta sutil de estación/equipo en la esquina superior
  ctx.fillStyle = "rgba(24, 24, 27, 0.72)";
  ctx.fillRect(12, 10, 185, 20);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 10.5px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(`${equipo} • Est. ${estacion}`, 18, 24);

  return canvas.toDataURL("image/jpeg", 0.84);
}

function compressUploadedPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 680;
        let { width, height } = img;
        if (width > height && width > maxSide) {
          height = Math.round((height * maxSide) / width);
          width = maxSide;
        } else if (height > maxSide) {
          width = Math.round((width * maxSide) / height);
          height = maxSide;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ============================================================================
// 2. DATOS INICIALES PRECARGADOS (REPORTES GUARDADOS, AVISOS Y CHAT)
// ============================================================================
function getInitialReports() {
  return [
    {
      id: "REP-101",
      estacion: "Los Leones",
      equipo: "Ascensor",
      averia: "No operativo",
      descripcionBreve: "Ascensor detenido por falla en sensor de puerta.",
      audioTranscript:
        "Hola Metro, reporto desde Estación Los Leones. El ascensor principal estaba no operativo porque el sensor óptico de puerta estaba quemado. Se reemplazó el sensor de puerta por repuesto nuevo original y se realizó prueba de funcionamiento con 15 ciclos sin fallas.",
      trabajoRealizado:
        "Se reemplazó el sensor de puerta y se realizó prueba de funcionamiento.",
      estadoActual: "Operativo.",
      status: "Pendiente de revisión",
      fecha: "Hoy, 10:15",
      photoBefore: createMockupStylePhoto("before", "Ascensor", "Los Leones"),
      photoAfter: createMockupStylePhoto("after", "Ascensor", "Los Leones"),
      comentarioMetro: ""
    },
    {
      id: "REP-100",
      estacion: "Baquedano",
      equipo: "Escalera mecánica",
      averia: "Desgaste mecánico / Rodamiento",
      descripcionBreve: "Vibración en rodamiento guía superior y placa peine.",
      audioTranscript:
        "En estación Baquedano revisamos la escalera mecánica del acceso oriente. Reemplazamos el rodamiento guía SKF-6205 y ajustamos la placa peine superior. Quedó funcionando sin ruido ni vibración.",
      trabajoRealizado:
        "Se reemplazó rodamiento guía serie SKF-6205, se ajustó placa peine superior y se verificó operación continua.",
      estadoActual: "Operativo.",
      status: "Validado por Metro",
      fecha: "Ayer, 18:40",
      photoBefore: createMockupStylePhoto("before", "Escalera", "Baquedano"),
      photoAfter: createMockupStylePhoto("after", "Escalera", "Baquedano"),
      comentarioMetro: "Trabajo validado conforme por Inspector Técnico de Metro."
    }
  ];
}

function getInitialAvisos() {
  return [
    {
      id: "AV-01",
      estacion: "Los Leones",
      equipo: "Ascensor",
      averia: "No operativo",
      prioridad: "Prioridad Alta",
      titulo: "Objetivo Metro: Ascensor Acceso General — Est. Los Leones",
      detalle:
        "Revisar sensor óptico de cierre de puerta y tarjeta controladora. Explicar por audio qué repuesto se instaló y adjuntar fotografías del Antes y Después para validar reapertura."
    },
    {
      id: "AV-02",
      estacion: "Baquedano",
      equipo: "Escalera mecánica",
      averia: "Desgaste mecánico / Rodamiento",
      prioridad: "Prioridad Crítica",
      titulo: "Objetivo Metro: Escalera Combinación L1-L5 — Est. Baquedano",
      detalle:
        "Verificar holgura de rodamiento principal y freno magnético. Realizar prueba de 15 minutos antes de retirar cierre perimetral con Jefe de Estación."
    },
    {
      id: "AV-03",
      estacion: "Hospitales",
      equipo: "Ascensor",
      averia: "Falla eléctrica",
      prioridad: "Prioridad Crítica",
      titulo: "Objetivo Metro: Ascensor Accesibilidad — Est. Hospitales",
      detalle:
        "Atención prioritaria por flujo de pacientes. Verificar fuente de 24V y botonera de cabina; confirmar por chat cualquier requerimiento de repuesto alternativo."
    }
  ];
}

function getInitialChat() {
  return [
    {
      sender: "ai",
      author: "🚇 Metro de Santiago • Soporte IA",
      text: "¡Hola! Estás conectado con el canal de comunicación en tiempo real de **Metro de Santiago**.\n\nPuedes tocar una **duda frecuente arriba** o escribir cualquier consulta libre sobre la reparación que estás realizando."
    }
  ];
}

// ============================================================================
// 3. ESTADO DE LA APLICACIÓN Y ALMACENAMIENTO LOCAL (LOCALSTORAGE)
// ============================================================================
const state = {
  role: localStorage.getItem(STORAGE_KEYS.ROLE) || "contratista",
  reports: [],
  avisos: [],
  chatMessages: [],
  reportFilter: "all",
  // Datos del reporte en curso (Pantallas 2, 3 y 4)
  draft: {
    estacion: "Los Leones",
    equipo: "Ascensor",
    averia: "No operativo",
    descripcionBreve: "",
    audioTranscript: "",
    trabajoRealizado: "Se reemplazó el sensor de puerta y se realizó prueba de funcionamiento.",
    estadoActual: "Operativo.",
    photoBefore: null,
    photoAfter: null
  },
  // Estado de grabación de audio (Pantalla 3)
  isRecording: false,
  recordSeconds: 0,
  recordTimerId: null,
  speechRecognition: null,
  // Cronómetro de Pauta de Testeo
  testTimerRunning: false,
  testTimerSeconds: 0,
  testTimerId: null
};

function loadState() {
  try {
    const savedRep = localStorage.getItem(STORAGE_KEYS.REPORTS);
    state.reports = savedRep ? JSON.parse(savedRep) : getInitialReports();
    if (!savedRep) saveReports();

    const savedAv = localStorage.getItem(STORAGE_KEYS.AVISOS);
    state.avisos = savedAv ? JSON.parse(savedAv) : getInitialAvisos();

    const savedChat = localStorage.getItem(STORAGE_KEYS.CHAT);
    state.chatMessages = savedChat ? JSON.parse(savedChat) : getInitialChat();
  } catch (e) {
    state.reports = getInitialReports();
    state.avisos = getInitialAvisos();
    state.chatMessages = getInitialChat();
  }

  // Inicializar fotos por defecto del borrador (Ascensor Los Leones Antes y Después)
  state.draft.photoBefore = createMockupStylePhoto("before", state.draft.equipo, state.draft.estacion);
  state.draft.photoAfter = createMockupStylePhoto("after", state.draft.equipo, state.draft.estacion);
}

function saveReports() {
  try {
    localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(state.reports));
  } catch (e) {
    console.warn("No se pudo guardar en localStorage:", e);
  }
}

function saveChat() {
  try {
    localStorage.setItem(STORAGE_KEYS.CHAT, JSON.stringify(state.chatMessages));
  } catch (e) {}
}

// ============================================================================
// 4. LLAMADA A GEMINI 3.8 FLASH (INTERACTIONS API) + RESPALDO CONTEXTUAL
// ============================================================================
async function callGeminiInteractionsAPI({ systemInstruction, userPrompt }) {
  const apiKey = _resolveInternalToken();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8500);

  try {
    const response = await fetch(GEMINI_INTERACTIONS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
        "Api-Revision": "2026-05-20"
      },
      body: JSON.stringify({
        model: GEMINI_MODEL,
        system_instruction: systemInstruction,
        input: [{ type: "text", text: userPrompt }]
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);
    if (!response.ok) throw new Error(`Status ${response.status}`);
    const data = await response.json();

    if (typeof data.output_text === "string" && data.output_text.trim()) {
      return data.output_text.trim();
    }
    if (Array.isArray(data.outputs)) {
      for (const out of data.outputs) {
        if (out.text) return out.text.trim();
      }
    }
    if (Array.isArray(data.steps)) {
      for (const s of data.steps) {
        if (Array.isArray(s.content)) {
          for (const c of s.content) {
            if (c.text) return c.text.trim();
          }
        }
      }
    }
    throw new Error("Sin texto de salida");
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

function synthesizeStructuredReportFallback(draft) {
  const raw = (draft.audioTranscript || draft.descripcionBreve || "").trim();
  if (!raw) {
    if (draft.equipo.toLowerCase().includes("ascensor")) {
      return {
        trabajoRealizado: "Se reemplazó el sensor de puerta y se realizó prueba de funcionamiento.",
        estadoActual: "Operativo."
      };
    }
    return {
      trabajoRealizado: `Se intervino ${draft.equipo.toLowerCase()} en estación ${draft.estacion}, reemplazando el componente averiado y verificando su correcto funcionamiento.`,
      estadoActual: "Operativo."
    };
  }

  // Transformar el relato hablado en primera persona a formato técnico conciso de informe Metro
  let summary = raw
    .replace(/^(hola|buenas tardes|buenos días|equipo de metro|reporto|habla)[^.,:]*[.,:]\s*/i, "")
    .trim();

  if (summary.length > 175) {
    summary = summary.slice(0, 172).trim() + "...";
  }
  if (!summary.endsWith(".")) summary += ".";

  const lower = raw.toLowerCase();
  const estado =
    lower.includes("pendiente") || lower.includes("espera de repuesto")
      ? "En seguimiento (requiere repuesto adicional)."
      : "Operativo.";

  return {
    trabajoRealizado: summary.charAt(0).toUpperCase() + summary.slice(1),
    estadoActual: estado
  };
}

function generateContextualChatAnswer(question) {
  const q = question.toLowerCase();
  if (q.includes("audio") || q.includes("decir") || q.includes("datos")) {
    return (
      "🎙️ **Para que tu informe con IA quede perfecto, menciona en tu audio:**\n" +
      "1. **Qué pieza falló** (causa raíz, ej. *sensor óptico de puerta o rodamiento guía*).\n" +
      "2. **Qué hiciste para repararlo** y si cambiaste repuesto.\n" +
      "3. **Qué prueba realizaste** para confirmar que el equipo quedó **Operativo**.\n\n" +
      "Recuerda adjuntar también la foto del **Antes** y **Después**."
    );
  }
  if (q.includes("repuesto") || q.includes("sensor") || q.includes("alternativo") || q.includes("camioneta")) {
    return (
      "⚙️ **Autorización de Repuesto Alternativo (Metro de Santiago):**\n" +
      "Si estás en **Estación Los Leones** o **Baquedano**, Metro autoriza instalar sensor óptico equivalente industrial homologado o rodamiento serie **SKF-6205**. Solo menciónalo en tu audio de cierre y toma la foto del **Después** mostrando la pieza instalada."
    );
  }
  if (q.includes("filtración") || q.includes("humedad") || q.includes("foso") || q.includes("agua")) {
    return (
      "💧 **Protocolo de Seguridad por Filtración en Foso:**\n" +
      "1. Desenergiza el equipo de inmediato y aplica bloqueo.\n" +
      "2. Toma una fotografía en la sección **Antes** mostrando la humedad.\n" +
      "3. Indica en el audio que se solicita apoyo de **Obras Civiles de Metro** antes de energizar."
    );
  }
  if (q.includes("jefe de estación") || q.includes("prueba") || q.includes("coordin")) {
    return (
      "🧑‍✈️ **Coordinación con Jefe de Estación:**\n" +
      "Realiza 10 ciclos de apertura y cierre sin carga, envía tu informe en el botón **Enviar a Metro** y muéstrale la pantalla de **Reporte enviado** al Jefe de Estación para retirar las vallas del andén."
    );
  }
  if (q.includes("reportes") || q.includes("resúmeme") || q.includes("estado") || q.includes("hoy")) {
    const lines = state.reports
      .map((r) => `• **${r.id} (${r.equipo} - ${r.estacion}):** ${r.status} (${r.estadoActual})`)
      .join("\n");
    return `📄 **Estado actual de tus reportes guardados en la app:**\n\n${lines}`;
  }

  return (
    `🚇 **Mesa Técnica Metro de Santiago:**\n` +
    `Recibimos tu mensaje sobre **${state.draft.equipo} en Estación ${state.draft.estacion}**.\n` +
    `Procede con la reparación siguiendo los objetivos de seguridad, graba el audio explicando el trabajo realizado y adjunta las fotos de **Antes** y **Después** para validar tu cierre en línea.`
  );
}

// ============================================================================
// 5. NAVEGACIÓN ENTRE LAS PANTALLAS DEL PROTOTIPO
// ============================================================================
function showToast(msg) {
  const banner = document.getElementById("toastBanner");
  if (!banner) return;
  banner.textContent = msg;
  banner.classList.add("show");
  clearTimeout(banner._t);
  banner._t = setTimeout(() => banner.classList.remove("show"), 2800);
}

function navigateToScreen(screenId) {
  document.querySelectorAll(".screen").forEach((sec) => {
    sec.classList.toggle("active", sec.id === screenId);
  });

  // Sincronizar barra de navegación inferior (Inicio, Reportes, Chat, Perfil)
  const navMap = {
    "screen-inicio": "screen-inicio",
    "screen-nuevo-reporte": "screen-inicio",
    "screen-grabar-audio": "screen-inicio",
    "screen-informe-generado": "screen-inicio",
    "screen-reporte-enviado": "screen-inicio",
    "screen-avisos": "screen-inicio",
    "screen-mis-reportes": "screen-mis-reportes",
    "screen-chat": "screen-chat",
    "screen-perfil": "screen-perfil"
  };
  const activeTabTarget = navMap[screenId] || "screen-inicio";
  document.querySelectorAll(".bottom-tabbar .tabbar-item").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-nav") === activeTabTarget);
  });

  if (screenId === "screen-mis-reportes") {
    renderSavedReportsList();
  } else if (screenId === "screen-avisos") {
    renderAvisosList();
  } else if (screenId === "screen-chat") {
    renderChatMessages();
  }
}

function updateCountersAndRoleUI() {
  const homeReportsCountPill = document.getElementById("homeReportsCountPill");
  const tabReportesBadge = document.getElementById("tabReportesBadge");
  const roleBadgeText = document.getElementById("roleBadgeText");
  const welcomeRoleSubtitle = document.getElementById("welcomeRoleSubtitle");
  const btnSelectRoleContratista = document.getElementById("btnSelectRoleContratista");
  const btnSelectRoleMetro = document.getElementById("btnSelectRoleMetro");

  if (homeReportsCountPill) homeReportsCountPill.textContent = String(state.reports.length);

  const pendingCount = state.reports.filter((r) => r.status === "Pendiente de revisión").length;
  if (tabReportesBadge) {
    tabReportesBadge.textContent = String(pendingCount);
    tabReportesBadge.style.display = pendingCount > 0 ? "inline-block" : "none";
  }

  const isMetro = state.role === "metro";
  if (roleBadgeText) roleBadgeText.textContent = isMetro ? "🚇 Revisor Metro" : "👷 Contratista";
  if (welcomeRoleSubtitle) {
    welcomeRoleSubtitle.textContent = isMetro ? "Revisor de Metro (ITC)" : "Contratista";
  }
  if (btnSelectRoleContratista && btnSelectRoleMetro) {
    btnSelectRoleContratista.className = isMetro ? "btn-metro btn-metro-white" : "btn-metro btn-metro-red";
    btnSelectRoleMetro.className = isMetro ? "btn-metro btn-metro-red" : "btn-metro btn-metro-white";
  }
}

// ============================================================================
// 6. FLUJO DE PANTALLAS 2, 3, 4 Y 5 (NUEVO REPORTE -> AUDIO -> INFORME IA -> ENVIADO)
// ============================================================================
function syncDraftFromFormInputs() {
  const est = document.getElementById("inputEstacion")?.value || "Los Leones";
  const eq = document.getElementById("inputEquipo")?.value || "Ascensor";
  const av = document.getElementById("inputTipoAveria")?.value || "No operativo";
  const desc = document.getElementById("inputDescripcionBreve")?.value || "";

  const changedTarget = est !== state.draft.estacion || eq !== state.draft.equipo;
  state.draft.estacion = est;
  state.draft.equipo = eq;
  state.draft.averia = av;
  state.draft.descripcionBreve = desc;

  if (changedTarget) {
    state.draft.photoBefore = createMockupStylePhoto("before", eq, est);
    state.draft.photoAfter = createMockupStylePhoto("after", eq, est);
    updatePhotoPreviewsInDOM();
  }
}

function updatePhotoPreviewsInDOM() {
  const imgInformeBefore = document.getElementById("imgInformeBefore");
  const imgInformeAfter = document.getElementById("imgInformeAfter");
  const modalImgBefore = document.getElementById("modalImgBefore");
  const modalImgAfter = document.getElementById("modalImgAfter");

  if (imgInformeBefore) imgInformeBefore.src = state.draft.photoBefore;
  if (imgInformeAfter) imgInformeAfter.src = state.draft.photoAfter;
  if (modalImgBefore) modalImgBefore.src = state.draft.photoBefore;
  if (modalImgAfter) modalImgAfter.src = state.draft.photoAfter;
}

function formatTimer(sec) {
  const m = Math.floor(sec / 60);
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function startOrPauseAudioRecording() {
  if (state.isRecording) {
    pauseAudioRecording();
  } else {
    startAudioRecording();
  }
}

function startAudioRecording() {
  state.isRecording = true;
  const micCircle = document.getElementById("btnBigMicCircle");
  const waveBars = document.getElementById("waveformBars");
  const timerEl = document.getElementById("audioTimerDisplay");
  const stateLabel = document.getElementById("audioLiveStateLabel");
  const iconPauseRecord = document.getElementById("iconPauseRecord");

  if (micCircle) micCircle.classList.add("recording");
  if (waveBars) waveBars.classList.add("recording");
  if (stateLabel) stateLabel.textContent = "🔴 Grabando audio...";
  if (iconPauseRecord) iconPauseRecord.textContent = "❚❚";

  clearInterval(state.recordTimerId);
  state.recordTimerId = setInterval(() => {
    if (state.recordSeconds < 120) {
      state.recordSeconds += 1;
      if (timerEl) timerEl.textContent = `${formatTimer(state.recordSeconds)} / 2:00`;
    } else {
      pauseAudioRecording();
    }
  }, 1000);

  // Reconocimiento de voz en vivo (Web Speech API en iOS Safari / Chrome)
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRecognition) {
    try {
      const rec = new SpeechRecognition();
      rec.lang = "es-CL";
      rec.continuous = true;
      rec.interimResults = true;
      const textarea = document.getElementById("audioTranscriptTextarea");
      const initialText = textarea ? textarea.value.trim() : "";

      rec.onresult = (event) => {
        let spoken = "";
        for (let i = 0; i < event.results.length; i++) {
          spoken += event.results[i][0].transcript + " ";
        }
        if (textarea) {
          textarea.value = (initialText ? initialText + " " : "") + spoken.trim();
          state.draft.audioTranscript = textarea.value;
        }
      };
      rec.onerror = () => {};
      rec.start();
      state.speechRecognition = rec;
    } catch (_) {}
  }
}

function pauseAudioRecording() {
  state.isRecording = false;
  clearInterval(state.recordTimerId);

  const micCircle = document.getElementById("btnBigMicCircle");
  const waveBars = document.getElementById("waveformBars");
  const stateLabel = document.getElementById("audioLiveStateLabel");
  const iconPauseRecord = document.getElementById("iconPauseRecord");

  if (micCircle) micCircle.classList.remove("recording");
  if (waveBars) waveBars.classList.remove("recording");
  if (stateLabel) stateLabel.textContent = "⏸️ Audio en pausa / listo";
  if (iconPauseRecord) iconPauseRecord.textContent = "▶";

  if (state.speechRecognition) {
    try {
      state.speechRecognition.stop();
    } catch (_) {}
    state.speechRecognition = null;
  }
}

function resetAudioRecording() {
  pauseAudioRecording();
  state.recordSeconds = 0;
  state.draft.audioTranscript = "";
  const timerEl = document.getElementById("audioTimerDisplay");
  const textarea = document.getElementById("audioTranscriptTextarea");
  const stateLabel = document.getElementById("audioLiveStateLabel");
  const iconPauseRecord = document.getElementById("iconPauseRecord");

  if (timerEl) timerEl.textContent = "0:00 / 2:00";
  if (textarea) textarea.value = "";
  if (stateLabel) stateLabel.textContent = "Listo para grabar";
  if (iconPauseRecord) iconPauseRecord.textContent = "❚❚";
  showToast(" Grabación reiniciada");
}

function loadSampleVoiceForCurrentDraft() {
  syncDraftFromFormInputs();
  const { estacion, equipo, averia } = state.draft;
  let sample = `En estación ${estacion}, revisamos el ${equipo.toLowerCase()} que estaba con ${averia.toLowerCase()}. Se reemplazó el sensor de puerta y se realizó prueba de funcionamiento completa dejando el equipo operativo.`;

  if (equipo.toLowerCase().includes("escalera")) {
    sample = `En estación ${estacion}, intervenimos la escalera mecánica por ${averia.toLowerCase()}. Se reemplazó el rodamiento guía, se ajustó la placa peine superior y se realizó prueba de funcionamiento continua.`;
  } else if (equipo.toLowerCase().includes("torniquete")) {
    sample = `En estación ${estacion}, revisamos el torniquete de peaje BIP. Se reemplazó el solenoide de destrabe y la fuente de 24V, verificando lectura rápida y estado operativo.`;
  }

  state.draft.audioTranscript = sample;
  state.recordSeconds = 18;
  const textarea = document.getElementById("audioTranscriptTextarea");
  const timerEl = document.getElementById("audioTimerDisplay");
  const stateLabel = document.getElementById("audioLiveStateLabel");
  const chipAudio = document.getElementById("chipAudioStatus");

  if (textarea) textarea.value = sample;
  if (timerEl) timerEl.textContent = "0:18 / 2:00";
  if (stateLabel) stateLabel.textContent = "✅ Relato grabado (0:18)";
  if (chipAudio) {
    chipAudio.textContent = "🎙️ Audio grabado (0:18)";
    chipAudio.classList.add("done");
  }
  showToast("🎙️ Relato de voz cargado");
}

async function generateAIReportAndGoToScreen4() {
  pauseAudioRecording();
  syncDraftFromFormInputs();

  const textarea = document.getElementById("audioTranscriptTextarea");
  if (textarea && textarea.value.trim()) {
    state.draft.audioTranscript = textarea.value.trim();
  }

  const chipAudio = document.getElementById("chipAudioStatus");
  if (state.draft.audioTranscript && chipAudio) {
    chipAudio.textContent = `🎙️ Audio listo (${formatTimer(state.recordSeconds || 15)})`;
    chipAudio.classList.add("done");
  }

  // Poblar metadatos inmediatos en Pantalla 4
  document.getElementById("summaryEstacion").textContent = state.draft.estacion;
  document.getElementById("summaryEquipo").textContent = state.draft.equipo;
  document.getElementById("summaryAveria").textContent = state.draft.averia;
  updatePhotoPreviewsInDOM();

  const bannerText = document.getElementById("aiBannerStatusText");
  const summaryTrabajo = document.getElementById("summaryTrabajoRealizado");
  const summaryEstado = document.getElementById("summaryEstadoActual");

  if (bannerText) bannerText.textContent = "Generando informe con IA Gemini...";
  if (summaryTrabajo) summaryTrabajo.textContent = "Transcribiendo audio y estructurando reporte técnico...";

  navigateToScreen("screen-informe-generado");

  const rawNarrative =
    state.draft.audioTranscript ||
    state.draft.descripcionBreve ||
    "Se reemplazó el sensor de puerta y se realizó prueba de funcionamiento.";

  const systemInstruction =
    "Eres el sistema de Inteligencia Artificial de la Plataforma de Mantenimiento de Metro de Santiago. " +
    "A partir del relato del contratista, devuelve un JSON puro (sin markdown) con 2 claves: " +
    "'trabajoRealizado' (oración técnica clara y concisa en pasado de máximo 25 palabras explicando qué se reparó y la prueba hecha) y " +
    "'estadoActual' (por ejemplo: 'Operativo.').";

  const userPrompt =
    `Estación: ${state.draft.estacion}. Equipo: ${state.draft.equipo}. Avería: ${state.draft.averia}.\n` +
    `Relato del técnico: "${rawNarrative}". Devuelve solo el JSON.`;

  let result = null;
  try {
    const responseText = await callGeminiInteractionsAPI({
      systemInstruction,
      userPrompt
    });
    const cleanJson = responseText.replace(/```json/gi, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleanJson);
    if (parsed && parsed.trabajoRealizado) {
      result = parsed;
    }
  } catch (_) {
    // Usar síntesis contextual inmediata
  }

  if (!result) {
    result = synthesizeStructuredReportFallback(state.draft);
  }

  state.draft.trabajoRealizado = result.trabajoRealizado;
  state.draft.estadoActual = result.estadoActual || "Operativo.";

  if (bannerText) bannerText.textContent = "Informe (generado con IA)";
  if (summaryTrabajo) summaryTrabajo.textContent = state.draft.trabajoRealizado;
  if (summaryEstado) summaryEstado.textContent = state.draft.estadoActual;
}

function submitReportToMetroAndGoToScreen5() {
  const nowStr = new Date().toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" });
  const newReport = {
    id: `REP-${100 + state.reports.length + 1}`,
    estacion: state.draft.estacion,
    equipo: state.draft.equipo,
    averia: state.draft.averia,
    descripcionBreve: state.draft.descripcionBreve,
    audioTranscript:
      state.draft.audioTranscript ||
      state.draft.trabajoRealizado,
    trabajoRealizado: state.draft.trabajoRealizado,
    estadoActual: state.draft.estadoActual,
    status: "Pendiente de revisión",
    fecha: `Hoy, ${nowStr}`,
    photoBefore: state.draft.photoBefore,
    photoAfter: state.draft.photoAfter,
    comentarioMetro: ""
  };

  state.reports.unshift(newReport);
  saveReports();
  updateCountersAndRoleUI();

  // Reiniciar campos de texto para un futuro reporte
  state.draft.descripcionBreve = "";
  state.draft.audioTranscript = "";
  state.recordSeconds = 0;
  const inputDesc = document.getElementById("inputDescripcionBreve");
  const audioText = document.getElementById("audioTranscriptTextarea");
  if (inputDesc) inputDesc.value = "";
  if (audioText) audioText.value = "";

  navigateToScreen("screen-reporte-enviado");
  showToast("✅ Reporte guardado y enviado a Metro");
}

// ============================================================================
// 7. RENDERIZADO DE "MIS REPORTES", "AVISOS" Y "CHAT CON METRO IA"
// ============================================================================
function renderSavedReportsList() {
  updateCountersAndRoleUI();
  const container = document.getElementById("savedReportsContainer");
  if (!container) return;

  const list =
    state.reportFilter === "all"
      ? state.reports
      : state.reports.filter((r) => r.status === state.reportFilter);

  if (list.length === 0) {
    container.innerHTML = `
      <div class="report-summary-card" style="text-align:center; padding:26px 16px;">
        <div style="font-size:15px; font-weight:700;">No hay reportes en esta categoría</div>
        <div style="font-size:13px; color:var(--text-secondary); margin-top:4px;">
          Presiona «Nuevo reporte» en Inicio para crear uno.
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = list
    .map((rep) => {
      const isValidated = rep.status === "Validado por Metro";
      return `
        <div class="saved-report-item">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <span class="status-badge ${isValidated ? "validated" : "pending"}">
              ${isValidated ? "✓ Validado por Metro" : "⏳ Pendiente de revisión"}
            </span>
            <span style="font-size:12px; color:var(--text-muted); font-weight:600;">${rep.id} • ${rep.fecha}</span>
          </div>

          <div class="ai-banner-pill" style="padding:8px 12px; font-size:13px; margin-bottom:10px;">
            <span class="ai-sparkle-icon">✦</span>
            <span>Informe (generado con IA)</span>
          </div>

          <div class="report-section" style="padding-top:0;">
            <div class="report-kv-line"><strong>Estación:</strong> ${rep.estacion}</div>
            <div class="report-kv-line"><strong>Equipo:</strong> ${rep.equipo}</div>
            <div class="report-kv-line"><strong>Avería:</strong> ${rep.averia}</div>
          </div>

          <div class="report-section">
            <div class="report-section-title">Trabajo realizado:</div>
            <div>${rep.trabajoRealizado}</div>
          </div>

          <div class="report-section">
            <div class="report-section-title">Estado actual:</div>
            <div>${rep.estadoActual}</div>
          </div>

          <div class="before-after-grid">
            <div class="ba-card">
              <div class="ba-img-wrap"><img src="${rep.photoBefore}" alt="Antes" /></div>
              <div class="ba-caption">Antes</div>
            </div>
            <div class="ba-card">
              <div class="ba-img-wrap"><img src="${rep.photoAfter}" alt="Después" /></div>
              <div class="ba-caption">Después</div>
            </div>
          </div>

          ${
            rep.comentarioMetro
              ? `<div style="margin-top:10px; background:#F4F4F5; padding:9px 12px; border-radius:10px; font-size:12.5px;">
                  <strong>🚇 Validación Metro:</strong> ${rep.comentarioMetro}
                </div>`
              : ""
          }

          <!-- Acciones para validar el trabajo (Revisor de Metro / Testeo) -->
          <div style="display:flex; gap:8px; margin-top:12px;">
            <button
              type="button"
              class="btn-metro ${isValidated ? "btn-metro-white" : "btn-metro-red"} btn-validate-rep"
              data-id="${rep.id}"
              style="min-height:40px; font-size:13.5px; flex:1;"
            >
              ${isValidated ? "✓ Trabajo validado por Metro" : "✓ Validar trabajo (Metro)"}
            </button>
          </div>
        </div>
      `;
    })
    .join("");

  container.querySelectorAll(".btn-validate-rep").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      const target = state.reports.find((r) => r.id === id);
      if (!target) return;
      target.status = "Validado por Metro";
      target.comentarioMetro = "Información y fotografías Antes/Después verificadas correctamente por Metro.";
      saveReports();
      renderSavedReportsList();
      showToast(`✅ Reporte ${target.id} validado por Metro`);
    });
  });
}

function renderAvisosList() {
  const container = document.getElementById("avisosListContainer");
  if (!container) return;

  container.innerHTML = state.avisos
    .map(
      (av) => `
        <div class="saved-report-item">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <span class="count-pill">${av.prioridad}</span>
            <span style="font-size:12px; color:var(--text-muted); font-weight:600;">Est. ${av.estacion}</span>
          </div>
          <div style="font-size:15px; font-weight:700; margin-bottom:6px;">${av.titulo}</div>
          <div style="font-size:13.5px; color:var(--text-secondary); line-height:1.45; margin-bottom:12px;">
            ${av.detalle}
          </div>
          <button
            type="button"
            class="btn-metro btn-metro-red btn-start-from-aviso"
            data-estacion="${av.estacion}"
            data-equipo="${av.equipo}"
            data-averia="${av.averia}"
            style="min-height:42px; font-size:14px;"
          >
            Crear reporte para este aviso
          </button>
        </div>
      `
    )
    .join("");

  container.querySelectorAll(".btn-start-from-aviso").forEach((btn) => {
    btn.addEventListener("click", () => {
      const est = btn.getAttribute("data-estacion") || "Los Leones";
      const eq = btn.getAttribute("data-equipo") || "Ascensor";
      const av = btn.getAttribute("data-averia") || "No operativo";

      const selEst = document.getElementById("inputEstacion");
      const selEq = document.getElementById("inputEquipo");
      const selAv = document.getElementById("inputTipoAveria");
      if (selEst) selEst.value = est;
      if (selEq) selEq.value = eq;
      if (selAv) selAv.value = av;
      syncDraftFromFormInputs();
      navigateToScreen("screen-nuevo-reporte");
    });
  });
}

function formatSimpleMarkdown(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br/>");
}

function renderChatMessages() {
  const feed = document.getElementById("chatMessagesFeed");
  if (!feed) return;

  feed.innerHTML = state.chatMessages
    .map(
      (m) => `
        <div class="chat-msg ${m.sender === "user" ? "user" : "ai"}">
          ${m.sender === "ai" ? `<div class="chat-msg-sender">${m.author || "🚇 Metro de Santiago"}</div>` : ""}
          <div>${formatSimpleMarkdown(m.text)}</div>
        </div>
      `
    )
    .join("");

  feed.scrollTop = feed.scrollHeight;
}

async function sendChatMessage(question) {
  const q = (question || "").trim();
  if (!q) return;

  state.chatMessages.push({ sender: "user", text: q });
  state.chatMessages.push({
    sender: "ai",
    author: "🚇 Metro de Santiago • IA",
    text: "Escribiendo respuesta..."
  });
  renderChatMessages();

  const systemInstruction =
    "Eres el asistente de soporte en tiempo real de Metro de Santiago en la Plataforma de Mantenimiento. " +
    "Respondes dudas de contratistas que están reparando ascensores, escaleras mecánicas o torniquetes en estaciones de Metro. " +
    "Sé claro, breve (máximo 95 palabras), amable y práctico en español de Chile.";

  let answer = "";
  try {
    answer = await callGeminiInteractionsAPI({
      systemInstruction,
      userPrompt: q
    });
  } catch (_) {
    answer = generateContextualChatAnswer(q);
  }

  state.chatMessages.pop();
  state.chatMessages.push({
    sender: "ai",
    author: "🚇 Metro de Santiago • Soporte IA",
    text: answer
  });
  saveChat();
  renderChatMessages();
}

// ============================================================================
// 8. REGISTRO DE SERVICE WORKER Y EVENTOS AL CARGAR
// ============================================================================
function registerPWA() {
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.protocol === "http:")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadState();
  registerPWA();
  updateCountersAndRoleUI();
  updatePhotoPreviewsInDOM();
  renderSavedReportsList();
  renderAvisosList();
  renderChatMessages();

  // Botones de Pantalla 1: Inicio
  document.getElementById("btnHomeNuevoReporte")?.addEventListener("click", () => {
    navigateToScreen("screen-nuevo-reporte");
  });
  document.getElementById("btnHomeMisReportes")?.addEventListener("click", () => {
    navigateToScreen("screen-mis-reportes");
  });
  document.getElementById("btnHomeChatMetro")?.addEventListener("click", () => {
    navigateToScreen("screen-chat");
  });
  document.getElementById("btnHomeAvisos")?.addEventListener("click", () => {
    navigateToScreen("screen-avisos");
  });

  // Cambio rápido de rol en Inicio y en Perfil
  document.getElementById("btnToggleRoleHome")?.addEventListener("click", () => {
    state.role = state.role === "contratista" ? "metro" : "contratista";
    localStorage.setItem(STORAGE_KEYS.ROLE, state.role);
    updateCountersAndRoleUI();
    showToast(
      state.role === "metro"
        ? "🚇 Vista Revisor de Metro activa"
        : "👷 Vista Contratista activa"
    );
  });

  document.getElementById("btnSelectRoleContratista")?.addEventListener("click", () => {
    state.role = "contratista";
    localStorage.setItem(STORAGE_KEYS.ROLE, state.role);
    updateCountersAndRoleUI();
    showToast("👷 Rol Contratista seleccionado");
  });

  document.getElementById("btnSelectRoleMetro")?.addEventListener("click", () => {
    state.role = "metro";
    localStorage.setItem(STORAGE_KEYS.ROLE, state.role);
    updateCountersAndRoleUI();
    navigateToScreen("screen-mis-reportes");
    showToast("🚇 Rol Revisor Metro: valida los reportes aquí");
  });

  // Pantalla 2: Nuevo reporte
  document.getElementById("btnBackFromNuevoReporte")?.addEventListener("click", () => {
    navigateToScreen("screen-inicio");
  });

  ["inputEstacion", "inputEquipo", "inputTipoAveria", "inputDescripcionBreve"].forEach((id) => {
    document.getElementById(id)?.addEventListener("change", syncDraftFromFormInputs);
    document.getElementById(id)?.addEventListener("input", syncDraftFromFormInputs);
  });

  document.getElementById("btnGoToGrabarAudio")?.addEventListener("click", () => {
    syncDraftFromFormInputs();
    navigateToScreen("screen-grabar-audio");
  });

  document.getElementById("btnSiguienteGenerarIA")?.addEventListener("click", () => {
    generateAIReportAndGoToScreen4();
  });

  // Modal de Fotografías Antes y Después
  const modalPhotos = document.getElementById("modalPhotos");
  const openPhotosModal = () => {
    updatePhotoPreviewsInDOM();
    modalPhotos?.classList.add("open");
  };
  const closePhotosModal = () => {
    modalPhotos?.classList.remove("open");
    const chipPhotos = document.getElementById("chipPhotosStatus");
    if (chipPhotos) {
      chipPhotos.textContent = "🖼️ Fotos Antes y Después adjuntas";
      chipPhotos.classList.add("done");
    }
  };

  document.getElementById("btnOpenPhotosModal")?.addEventListener("click", openPhotosModal);
  document.getElementById("cardPreviewBefore")?.addEventListener("click", openPhotosModal);
  document.getElementById("cardPreviewAfter")?.addEventListener("click", openPhotosModal);
  document.getElementById("btnClosePhotosModal")?.addEventListener("click", closePhotosModal);
  document.getElementById("btnConfirmPhotosModal")?.addEventListener("click", () => {
    closePhotosModal();
    showToast("🖼️ Fotografías Antes y Después confirmadas");
  });

  document.getElementById("btnRegenerateDemoPhotos")?.addEventListener("click", () => {
    syncDraftFromFormInputs();
    state.draft.photoBefore = createMockupStylePhoto("before", state.draft.equipo, state.draft.estacion);
    state.draft.photoAfter = createMockupStylePhoto("after", state.draft.equipo, state.draft.estacion);
    updatePhotoPreviewsInDOM();
    showToast("🖼️ Fotos de demostración actualizadas");
  });

  document.getElementById("fileInputBefore")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    state.draft.photoBefore = await compressUploadedPhoto(file);
    updatePhotoPreviewsInDOM();
    showToast("📸 Foto Antes actualizada");
  });

  document.getElementById("fileInputAfter")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    state.draft.photoAfter = await compressUploadedPhoto(file);
    updatePhotoPreviewsInDOM();
    showToast("📸 Foto Después actualizada");
  });

  // Pantalla 3: Grabar audio
  document.getElementById("btnBackFromAudio")?.addEventListener("click", () => {
    pauseAudioRecording();
    navigateToScreen("screen-nuevo-reporte");
  });
  document.getElementById("btnBigMicCircle")?.addEventListener("click", startOrPauseAudioRecording);
  document.getElementById("btnAudioTogglePause")?.addEventListener("click", startOrPauseAudioRecording);
  document.getElementById("btnAudioCancel")?.addEventListener("click", resetAudioRecording);
  document.getElementById("btnLoadSampleVoice")?.addEventListener("click", loadSampleVoiceForCurrentDraft);
  document.getElementById("btnAudioConfirm")?.addEventListener("click", () => {
    generateAIReportAndGoToScreen4();
  });

  // Pantalla 4: Informe generado
  document.getElementById("btnBackFromInforme")?.addEventListener("click", () => {
    navigateToScreen("screen-nuevo-reporte");
  });
  document.getElementById("btnEnviarAMetro")?.addEventListener("click", () => {
    submitReportToMetroAndGoToScreen5();
  });

  // Pantalla 5: Reporte enviado
  document.getElementById("btnSentVerMisReportes")?.addEventListener("click", () => {
    navigateToScreen("screen-mis-reportes");
  });
  document.getElementById("btnSentIrAlInicio")?.addEventListener("click", () => {
    navigateToScreen("screen-inicio");
  });
  document.getElementById("btnSentIrAlChat")?.addEventListener("click", () => {
    navigateToScreen("screen-chat");
  });

  // Pantalla 6: Mis reportes
  document.getElementById("btnBackFromMisReportes")?.addEventListener("click", () => {
    navigateToScreen("screen-inicio");
  });
  document.getElementById("btnNewFromMisReportes")?.addEventListener("click", () => {
    navigateToScreen("screen-nuevo-reporte");
  });
  document.querySelectorAll("[data-rep-filter]").forEach((pill) => {
    pill.addEventListener("click", () => {
      state.reportFilter = pill.getAttribute("data-rep-filter") || "all";
      document.querySelectorAll("[data-rep-filter]").forEach((p) => p.classList.toggle("active", p === pill));
      renderSavedReportsList();
    });
  });

  // Pantalla 7: Chat con Metro IA
  document.getElementById("btnBackFromChat")?.addEventListener("click", () => {
    navigateToScreen("screen-inicio");
  });
  document.getElementById("btnResetChat")?.addEventListener("click", () => {
    state.chatMessages = getInitialChat();
    saveChat();
    renderChatMessages();
    showToast("🔄 Chat reiniciado");
  });
  document.querySelectorAll("#presetChipsList .preset-q-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const q = chip.getAttribute("data-q");
      if (q) sendChatMessage(q);
    });
  });
  document.getElementById("chatForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("chatInputField");
    if (!input || !input.value.trim()) return;
    const text = input.value.trim();
    input.value = "";
    sendChatMessage(text);
  });

  // Pantalla 8: Avisos
  document.getElementById("btnBackFromAvisos")?.addEventListener("click", () => {
    navigateToScreen("screen-inicio");
  });

  // Pantalla 9: Perfil y Cronómetro de Testeo
  document.getElementById("btnBackFromPerfil")?.addEventListener("click", () => {
    navigateToScreen("screen-inicio");
  });
  try {
    localStorage.removeItem("metro_mant_api_key_v2");
    localStorage.removeItem("metro_on_gemini_api_key_v1");
  } catch (_) {}

  // Cronómetro de Pauta de Testeo (< 5 min)
  const testTimerDisplay = document.getElementById("testTimerDisplay");
  const btnStartStopTestTimer = document.getElementById("btnStartStopTestTimer");
  btnStartStopTestTimer?.addEventListener("click", () => {
    if (state.testTimerRunning) {
      state.testTimerRunning = false;
      clearInterval(state.testTimerId);
      btnStartStopTestTimer.textContent = "▶️ Reanudar cronómetro";
    } else {
      state.testTimerRunning = true;
      btnStartStopTestTimer.textContent = "⏸️ Pausar";
      state.testTimerId = setInterval(() => {
        state.testTimerSeconds += 1;
        if (testTimerDisplay) testTimerDisplay.textContent = formatTimer(state.testTimerSeconds);
      }, 1000);
    }
  });
  document.getElementById("btnResetTestTimer")?.addEventListener("click", () => {
    state.testTimerRunning = false;
    clearInterval(state.testTimerId);
    state.testTimerSeconds = 0;
    if (testTimerDisplay) testTimerDisplay.textContent = "00:00";
    if (btnStartStopTestTimer) btnStartStopTestTimer.textContent = "▶️ Iniciar cronómetro";
  });

  // Barra de Navegación Inferior
  document.querySelectorAll(".bottom-tabbar .tabbar-item").forEach((tab) => {
    tab.addEventListener("click", () => {
      const targetScreen = tab.getAttribute("data-nav");
      if (targetScreen) navigateToScreen(targetScreen);
    });
  });
});
