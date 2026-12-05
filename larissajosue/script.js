const audio = document.getElementById('audio');
const playBtn = document.getElementById('playBtn');
const progressBar = document.getElementById('progressBar');
const currentTimeEl = document.getElementById('currentTime');
const durationEl = document.getElementById('duration');
const canvas = document.getElementById('visualizer');
const ctx = canvas.getContext('2d');
const errorMsg = document.getElementById('error-msg');

let audioContext;
let analyser;
let dataArray;
let source;

// Detectar si el archivo de audio no carga
audio.addEventListener('error', () => {
    errorMsg.style.display = 'block';
    errorMsg.textContent = "Error: El navegador no pudo cargar 'fairy.mp3'. Verifica el nombre exacto.";
});

// Inicializar Web Audio API para el visualizador
function initAudioContext() {
    if (!audioContext) {
        try {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            analyser = audioContext.createAnalyser();
            source = audioContext.createMediaElementSource(audio);
            
            source.connect(analyser);
            analyser.connect(audioContext.destination);
            
            analyser.fftSize = 256;
            const bufferLength = analyser.frequencyBinCount;
            dataArray = new Uint8Array(bufferLength);
            
            drawVisualizer();
        } catch (e) {
            console.error("Error con Web Audio API: ", e);
            errorMsg.style.display = 'block';
            errorMsg.textContent = "Error de CORS. Debes usar un servidor local o GitHub Pages.";
        }
    }
}

// Ajustar el canvas (nítido en pantallas retina)
function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const size = canvas.clientWidth;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBars(analyser ? dataArray : null);
}

// Dibujar barras de frecuencia en círculo alrededor de la luna
const TOTAL_BARS = 96;

function drawBars(data) {
    const size = canvas.clientWidth;
    const center = size / 2;
    const innerRadius = size * 0.36;   // justo fuera de la luna
    const maxLength = size * 0.13;
    const half = TOTAL_BARS / 2;
    const usableBins = data ? Math.floor(data.length * 0.7) : 0; // sin los agudos casi vacíos

    ctx.clearRect(0, 0, size, size);
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2, size * 0.011);

    for (let i = 0; i < TOTAL_BARS; i++) {
        // Espejo: simétrico respecto al eje vertical (graves arriba, agudos abajo)
        const k = i < half ? i : TOTAL_BARS - 1 - i;
        const value = data ? data[Math.floor((k / half) * usableBins)] / 255 : 0;
        const length = 3 + value * maxLength;
        const angle = (i / TOTAL_BARS) * 2 * Math.PI - Math.PI / 2;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const hue = 271 + (k / half) * 59;   // de morado a rosa

        ctx.strokeStyle = `hsl(${hue}, 90%, 62%)`;
        ctx.shadowColor = `hsl(${hue}, 100%, 60%)`;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(center + cos * innerRadius, center + sin * innerRadius);
        ctx.lineTo(center + cos * (innerRadius + length), center + sin * (innerRadius + length));
        ctx.stroke();
    }
}

function drawVisualizer() {
    requestAnimationFrame(drawVisualizer);
    analyser.getByteFrequencyData(dataArray);
    drawBars(dataArray);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas(); // dibuja el anillo en reposo desde el inicio

// Formatear tiempo (segundos a MM:SS)
function formatTime(seconds) {
    if (isNaN(seconds)) return "0:00";
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
}

// Evento del botón Play/Pause
playBtn.addEventListener('click', () => {
    initAudioContext(); 
    
    if (audioContext && audioContext.state === 'suspended') {
        audioContext.resume();
    }

    if (audio.paused) {
        let playPromise = audio.play();
        
        if (playPromise !== undefined) {
            playPromise.then(_ => {
                playBtn.textContent = "❚❚";
                errorMsg.style.display = 'none';
            })
            .catch(error => {
                console.error("Error al reproducir:", error);
                errorMsg.style.display = 'block';
                errorMsg.textContent = "El navegador bloqueó el audio. Usa Live Server o GitHub Pages.";
            });
        }
    } else {
        audio.pause();
        playBtn.textContent = "▶"; 
    }
});

// Actualizar barra de tiempo y progreso
audio.addEventListener('timeupdate', () => {
    if (!isNaN(audio.duration)) {
        const percent = (audio.currentTime / audio.duration) * 100;
        progressBar.value = percent;
        currentTimeEl.textContent = formatTime(audio.currentTime);
        durationEl.textContent = formatTime(audio.duration);
    }
});

// Mover la canción al hacer clic en la barra
progressBar.addEventListener('input', () => {
    const time = (progressBar.value / 100) * audio.duration;
    audio.currentTime = time;
});

/* =====================================================
   MARIPOSAS MORADAS Y ESPORAS (salen de la luna al golpe)
   ===================================================== */

// Las mariposas salen solo hasta el minuto 7 (en segundos)
const BUTTERFLIES_UNTIL = 7 * 60;

// Adelanto en segundos para que se vea justo al sonar el golpe
const BEAT_LEAD = 0.04;

const pCanvas = document.getElementById('particles');
const pCtx = pCanvas.getContext('2d');
const moonImg = document.querySelector('.album-art');

const butterflies = [];
const spores = [];
const MAX_BUTTERFLIES = 30;
const MAX_SPORES = 350;

function resizeParticles() {
    const dpr = window.devicePixelRatio || 1;
    pCanvas.width = window.innerWidth * dpr;
    pCanvas.height = window.innerHeight * dpr;
    pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeParticles);
resizeParticles();

// --- Golpes reales de la canción (analizados de fairy.mp3) ---
// Cada par es [segundo, fuerza de 0 a 1]
const BEATS = [[3.62,0.48],[4.12,0.53],[4.28,0.1],[6.03,0.2],[6.21,0.83],[6.51,0.35],[7.15,0.36],[7.43,0.57],[7.76,0.26],[8.28,0.21],[8.87,0.46],[9.06,0.5],[9.33,0.4],[9.72,0.23],[10.03,0.4],[10.62,0.6],[10.8,0.53],[10.96,0.44],[11.28,0.57],[11.74,0.39],[12.59,0.13],[13.86,1.0],[14.15,0.4],[14.63,1.0],[14.8,0.53],[15.1,0.55],[15.44,0.24],[16.07,0.0],[16.39,0.53],[17.04,0.45],[17.53,0.72],[18.47,0.4],[18.82,0.6],[19.93,0.29],[20.55,0.35],[21.84,0.07],[22.29,0.29],[22.45,0.35],[22.65,0.39],[23.73,0.48],[25.33,0.64],[26.31,0.2],[26.59,0.16],[27.09,0.45],[28.06,0.14],[28.22,0.5],[28.85,0.16],[29.19,0.16],[30.12,0.43],[32.37,0.23],[33.8,0.4],[34.25,0.73],[34.71,0.16],[35.16,0.41],[36.19,0.79],[36.49,0.38],[37.79,0.1],[38.71,0.25],[39.04,0.32],[39.51,0.43],[41.26,0.36],[41.91,0.55],[42.83,0.7],[43.19,0.14],[43.51,0.13],[44.83,0.39],[45.09,0.26],[45.78,0.18],[47.66,0.51],[48.65,0.83],[49.68,1.0],[50.64,0.51],[51.55,0.27],[51.85,0.85],[52.16,1.0],[52.31,0.62],[52.48,0.81],[52.63,0.76],[52.94,1.0],[53.13,0.76],[53.59,0.52],[53.77,0.35],[54.24,0.26],[54.4,0.3],[54.75,0.28],[55.21,0.65],[55.52,0.77],[55.82,0.27],[56.16,0.4],[57.74,0.33],[57.91,0.23],[58.71,1.0],[59.06,0.21],[59.35,1.0],[62.22,0.28],[62.53,0.39],[63.66,0.13],[66.04,0.56],[68.92,0.41],[69.56,0.3],[70.84,0.53],[72.75,0.6],[74.64,0.24],[76.1,0.16],[76.45,0.35],[77.19,0.21],[77.53,0.28],[77.84,0.14],[78.5,0.46],[79.15,0.1],[80.42,0.34],[80.93,0.44],[81.39,1.0],[82.29,0.49],[83.62,0.11],[84.88,0.39],[85.68,0.36],[86.16,0.65],[86.65,0.11],[88.42,0.21],[88.7,0.09],[89.98,0.27],[90.44,0.46],[90.95,0.55],[91.28,0.07],[91.53,0.23],[91.89,0.23],[92.23,0.14],[92.39,0.7],[92.54,0.33],[92.86,0.24],[93.34,0.35],[93.8,0.72],[94.3,0.85],[94.78,0.11],[95.25,0.52],[95.43,0.39],[95.75,0.21],[96.19,1.0],[96.68,0.49],[97.34,0.51],[97.67,0.36],[98.12,0.32],[98.94,0.18],[99.24,0.81],[99.58,0.11],[99.9,0.45],[100.46,0.53],[101.11,0.64],[101.48,0.48],[101.8,0.07],[102.89,0.6],[103.71,0.09],[104.39,0.45],[104.68,0.41],[104.83,0.43],[105.29,0.24],[106.1,0.27],[110.03,0.69],[110.43,0.21],[111.07,0.3],[112.34,0.3],[112.98,0.27],[113.28,0.15],[114.27,0.23],[114.76,0.39],[116.53,0.28],[116.81,0.36],[117.42,0.15],[117.75,0.13],[118.39,0.24],[118.68,0.56],[119.56,0.13],[120.64,1.0],[121.59,0.44],[122.07,0.04],[122.45,0.35],[123.47,1.0],[124.12,0.3],[124.44,0.97],[125.4,0.3],[125.61,0.3],[127.3,0.42],[128.29,0.34],[128.58,0.29],[128.75,0.34],[129.08,0.16],[129.54,0.34],[130.19,0.6],[131.81,0.33],[133.05,0.39],[133.39,0.18],[136.89,0.68],[139.34,0.22],[139.75,0.17],[140.42,0.2],[140.74,0.28],[141.69,0.25],[142.63,0.13],[143.6,0.44],[143.93,0.11],[145.52,0.32],[148.38,0.34],[149.35,0.25],[149.84,0.12],[151.9,1.0],[152.24,0.62],[152.8,0.31],[155.82,0.12],[156.99,0.34],[157.97,0.11],[164.68,0.09],[165.62,0.16],[168.03,0.21],[168.45,0.47],[169.27,0.34],[170.34,0.43],[171.04,0.14],[171.4,0.28],[171.73,0.34],[172.41,0.49],[175.25,0.68],[175.62,0.18],[175.97,0.13],[176.67,0.15]];

let beatIndex = 0;
let lastAudioTime = 0;

// Revisa qué golpes ya pasaron y lanza mariposas en cada uno
function checkBeats() {
    const t = audio.currentTime;

    // Si el usuario movió la canción hacia atrás/adelante, reubicar el índice
    if (t < lastAudioTime - 0.3 || t > lastAudioTime + 1) {
        beatIndex = BEATS.findIndex(b => b[0] >= t);
        if (beatIndex === -1) beatIndex = BEATS.length;
    }
    lastAudioTime = t;

    if (audio.paused) return;

    while (beatIndex < BEATS.length && BEATS[beatIndex][0] <= t + BEAT_LEAD) {
        // Si el golpe ya quedó muy atrás (pestaña inactiva), se salta
        if (t - BEATS[beatIndex][0] < 0.25 && BEATS[beatIndex][0] <= BUTTERFLIES_UNTIL) {
            spawnBurst(BEATS[beatIndex][1]);
        }
        beatIndex++;
    }
}

// --- Nacimiento de partículas ---
function moonCenter() {
    const r = moonImg.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, radius: r.width / 2 };
}

function spawnBurst(strength) {
    const moon = moonCenter();
    lightPulse = Math.max(lightPulse, 0.4 + 0.6 * strength); // las luces de las raíces laten con el golpe

    // Mariposas
    const nButterflies = strength > 0.7 ? 2 : 1;
    for (let i = 0; i < nButterflies && butterflies.length < MAX_BUTTERFLIES; i++) {
        const a = Math.random() * Math.PI * 2;
        const speed = 45 + Math.random() * 55;
        butterflies.push({
            x: moon.x + Math.cos(a) * moon.radius * 0.9,
            y: moon.y + Math.sin(a) * moon.radius * 0.9,
            vx: Math.cos(a) * speed,
            vy: Math.sin(a) * speed - 15,
            size: 0.8 + Math.random() * 0.7,
            hue: 265 + Math.random() * 40,     // tonos morados
            flap: Math.random() * Math.PI * 2,
            flapSpeed: 9 + Math.random() * 5,
            phase: Math.random() * 10,
            heading: a,
            age: 0,
            life: 5 + Math.random() * 3
        });
    }

    // Esporas
    const nSpores = 6 + Math.round(strength * 12);
    for (let i = 0; i < nSpores && spores.length < MAX_SPORES; i++) {
        const a = Math.random() * Math.PI * 2;
        const speed = 20 + Math.random() * 60;
        spores.push({
            x: moon.x + Math.cos(a) * moon.radius * (0.8 + Math.random() * 0.2),
            y: moon.y + Math.sin(a) * moon.radius * (0.8 + Math.random() * 0.2),
            vx: Math.cos(a) * speed,
            vy: Math.sin(a) * speed - 10,
            r: 1 + Math.random() * 2.5,
            hue: 270 + Math.random() * 60,     // morado a rosa
            phase: Math.random() * 10,
            age: 0,
            life: 3 + Math.random() * 3.5
        });
    }
}

// --- Dibujo ---
function drawButterfly(b, alpha) {
    const flap = 0.15 + 0.85 * Math.abs(Math.sin(b.flap)); // aleteo
    pCtx.save();
    pCtx.translate(b.x, b.y);
    pCtx.rotate(b.heading + Math.PI / 2);
    pCtx.scale(b.size, b.size);
    pCtx.globalAlpha = alpha;
    pCtx.shadowColor = `hsl(${b.hue}, 100%, 65%)`;
    pCtx.shadowBlur = 14;

    for (const side of [-1, 1]) {
        pCtx.save();
        pCtx.scale(side * flap, 1);

        // Ala superior
        pCtx.fillStyle = `hsl(${b.hue}, 85%, 58%)`;
        pCtx.beginPath();
        pCtx.moveTo(0, 0);
        pCtx.bezierCurveTo(8, -14, 22, -16, 20, -4);
        pCtx.bezierCurveTo(19, 2, 8, 3, 0, 0);
        pCtx.fill();

        // Ala inferior
        pCtx.fillStyle = `hsl(${b.hue + 15}, 80%, 48%)`;
        pCtx.beginPath();
        pCtx.moveTo(0, 0);
        pCtx.bezierCurveTo(10, 3, 16, 10, 11, 15);
        pCtx.bezierCurveTo(6, 18, 1, 8, 0, 0);
        pCtx.fill();

        pCtx.restore();
    }

    // Cuerpo
    pCtx.shadowBlur = 0;
    pCtx.fillStyle = '#f3e8ff';
    pCtx.beginPath();
    pCtx.ellipse(0, 1, 1.3, 6, 0, 0, Math.PI * 2);
    pCtx.fill();
    pCtx.restore();
}

function lifeAlpha(p) {
    const t = p.age / p.life;
    if (t < 0.08) return t / 0.08;         // aparece suave
    if (t > 0.65) return (1 - t) / 0.35;   // se desvanece
    return 1;
}

let lastFrame = performance.now();

function animateParticles(now) {
    requestAnimationFrame(animateParticles);
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    checkBeats();
    pCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    // Mariposas
    for (let i = butterflies.length - 1; i >= 0; i--) {
        const b = butterflies[i];
        b.age += dt;
        if (b.age >= b.life) { butterflies.splice(i, 1); continue; }

        const dx = (b.vx + Math.sin(b.age * 3 + b.phase) * 28) * dt;
        const dy = (b.vy + Math.cos(b.age * 2.3 + b.phase) * 20 - 12) * dt;
        b.x += dx;
        b.y += dy;
        b.vx *= 0.995;
        b.vy *= 0.995;
        b.flap += b.flapSpeed * dt;

        // Gira suavemente hacia donde vuela
        const target = Math.atan2(dy, dx);
        let diff = target - b.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        b.heading += diff * Math.min(1, dt * 4);

        drawButterfly(b, lifeAlpha(b));
    }

    // Esporas
    for (let i = spores.length - 1; i >= 0; i--) {
        const s = spores[i];
        s.age += dt;
        if (s.age >= s.life) { spores.splice(i, 1); continue; }

        s.x += (s.vx + Math.sin(s.age * 2 + s.phase) * 12) * dt;
        s.y += (s.vy + Math.cos(s.age * 1.7 + s.phase) * 10 - 8) * dt;
        s.vx *= 0.99;
        s.vy *= 0.99;

        const alpha = lifeAlpha(s) * (0.55 + 0.45 * Math.sin(s.age * 6 + s.phase));
        pCtx.globalAlpha = Math.max(0, alpha);
        pCtx.fillStyle = `hsl(${s.hue}, 95%, 75%)`;
        pCtx.shadowColor = `hsl(${s.hue}, 100%, 65%)`;
        pCtx.shadowBlur = 10;
        pCtx.beginPath();
        pCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        pCtx.fill();
    }
    pCtx.globalAlpha = 1;
    pCtx.shadowBlur = 0;
}
requestAnimationFrame(animateParticles);


/* =====================================================
   MENSAJE DEL REGALO (se arma lento durante la canción)
   ===================================================== */

const GIFT_TEXT = "De Josué Villarroel\npara mi Larissa Oliva";

// Segundo de la canción en el que el mensaje queda completo
const REVEAL_SECONDS = 12;

const giftTitle = document.getElementById('giftTitle');
const giftChars = [];

for (const ch of GIFT_TEXT) {
    if (ch === '\n') {
        giftTitle.appendChild(document.createElement('br'));
        continue;
    }
    const span = document.createElement('span');
    span.className = 'char';
    span.setAttribute('aria-hidden', 'true');
    span.textContent = ch === ' ' ? '\u00A0' : ch;
    giftTitle.appendChild(span);
    giftChars.push(span);
}

function updateGiftText() {
    const progress = Math.min(1, audio.currentTime / REVEAL_SECONDS);
    const visible = Math.floor(progress * giftChars.length);
    giftChars.forEach((span, i) => span.classList.toggle('on', i < visible));
}

['timeupdate', 'seeked', 'loadedmetadata', 'ended'].forEach(ev =>
    audio.addEventListener(ev, updateGiftText)
);


/* =====================================================
   RAÍCES CON LUCES (crecen a medida que avanza la canción)
   ===================================================== */

const rootsCanvas = document.getElementById('roots');
const rootsCtx = rootsCanvas.getContext('2d');
const branchCanvas = document.createElement('canvas');   // capa donde queda dibujada la madera
const branchCtx = branchCanvas.getContext('2d');

// Fracción de la canción en la que las raíces terminan de crecer
const ROOTS_DONE_AT = 0.95;

let rootSegs = [];
let rootLights = [];
let stars = [];
let rootsDrawnIndex = 0;
let rootsDrawnP = 0;
let lightPulse = 0;

// Brillo suave de las lucecitas
const lightSprite = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,244,214,1)');
    grad.addColorStop(0.16, 'rgba(255,214,150,0.95)');
    grad.addColorStop(0.45, 'rgba(255,160,120,0.32)');
    grad.addColorStop(1, 'rgba(255,140,120,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return c;
})();

// Números aleatorios repetibles (las raíces salen igual cada vez)
function mulberry32(a) {
    return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function buildRoots() {
    const dpr = window.devicePixelRatio || 1;
    const W = window.innerWidth;
    const H = window.innerHeight;
    for (const c of [rootsCanvas, branchCanvas]) {
        c.width = W * dpr;
        c.height = H * dpr;
    }
    rootsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    branchCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Estrellas de fondo (siempre las mismas)
    const starRng = mulberry32(777);
    stars = Array.from({ length: Math.round((W * H) / 8000) }, () => ({
        x: starRng() * W,
        y: starRng() * H,
        r: 0.4 + starRng() * 1.3,
        phase: starRng() * 6.28,
        speed: 0.5 + starRng() * 1.5,
        pink: starRng() < 0.25
    }));

    rootSegs = [];
    rootLights = [];
    rootsDrawnIndex = 0;
    rootsDrawnP = 0;

    // Zona del reproductor: las raíces llegan hasta su borde, no encima
    const pr = document.querySelector('.player-container').getBoundingClientRect();
    const pad = 26;
    const kx1 = pr.left - pad, kx2 = pr.right + pad;
    const ky1 = pr.top - pad, ky2 = pr.bottom + pad;
    const inKeepOut = (x, y) => x > kx1 && x < kx2 && y > ky1 && y < ky2;
    const cx = (pr.left + pr.right) / 2;
    const cy = (pr.top + pr.bottom) / 2;

    const rng = mulberry32(20260607);
    const STEP = 6;
    const LIGHT_MAX = 700;

    function growBranch(x, y, ang, baseW, depth, t, steps) {
        let turn = 0;
        let sinceLight = rng() * 60;
        let gap = 70 + rng() * 60;
        let i = 0;

        for (; i < steps; i++) {
            turn += (rng() - 0.5) * 0.07;   // curvas suaves y retorcidas
            turn *= 0.93;
            turn = Math.max(-0.07, Math.min(0.07, turn));
            ang += turn;

            if (depth === 0) {              // las ramas principales se inclinan hacia el reproductor
                let d = Math.atan2(cy - y, cx - x) - ang;
                while (d > Math.PI) d -= 2 * Math.PI;
                while (d < -Math.PI) d += 2 * Math.PI;
                ang += d * 0.022;
            }

            const nx = x + Math.cos(ang) * STEP;
            const ny = y + Math.sin(ang) * STEP;
            if (i > 6 && (nx < -80 || nx > W + 80 || ny < -80 || ny > H + 80)) break;
            if (inKeepOut(nx, ny)) break;

            t += STEP;
            const w = Math.max(0.8, baseW * (1 - 0.62 * i / steps));
            rootSegs.push({ x1: x, y1: y, x2: nx, y2: ny, w, t });
            x = nx; y = ny;

            sinceLight += STEP;
            if (sinceLight > gap && w > 1.1 && rootLights.length < LIGHT_MAX) {
                rootLights.push({ x, y, t, phase: rng() * 6.28, size: 30 + rng() * 20 });
                sinceLight = 0;
                gap = 70 + rng() * 60;
            }

            // Ramitas que salen de la rama
            if (depth < 3 && i > 6 && i < steps - 14 && rng() < (depth === 0 ? 0.045 : 0.03)) {
                const dir = rng() < 0.5 ? -1 : 1;
                growBranch(x, y, ang + dir * (0.5 + rng() * 0.7), w * 0.68, depth + 1, t,
                           Math.round((steps - i) * (0.3 + rng() * 0.4)));
            }
        }

        // Una luz en la punta de las ramitas
        if (depth >= 1 && i > 12 && rootLights.length < LIGHT_MAX) {
            rootLights.push({ x, y, t, phase: rng() * 6.28, size: 26 + rng() * 14 });
        }
    }

    // Puntos de partida repartidos por todo el borde de la pantalla
    const seeds = Math.max(10, Math.min(24, Math.round((W + H) / 110)));
    const perimeter = 2 * (W + H);
    const margin = 12;

    for (let k = 0; k < seeds; k++) {
        let pos = ((k + rng() * 0.6) / seeds) * perimeter;
        let x, y;
        if (pos < W) { x = pos; y = -margin; }
        else if ((pos -= W) < H) { x = W + margin; y = pos; }
        else if ((pos -= H) < W) { x = W - pos; y = H + margin; }
        else { pos -= W; x = -margin; y = H - pos; }

        const ang = Math.atan2(cy - y, cx - x) + (rng() - 0.5) * 0.9;
        growBranch(x, y, ang, 7 + rng() * 2.5, 0, rng() * 450, Math.round(150 + rng() * 70));
    }

    // Repartir el crecimiento a lo largo de la canción
    const maxT = rootSegs.reduce((m, s) => Math.max(m, s.t), 1);
    const scale = ROOTS_DONE_AT / maxT;
    rootSegs.forEach(s => { s.t *= scale; });
    rootLights.forEach(l => { l.t *= scale; });
    rootSegs.sort((a, b) => a.t - b.t);
}

function drawRootSeg(s) {
    branchCtx.lineCap = 'round';
    branchCtx.beginPath();
    branchCtx.moveTo(s.x1, s.y1);
    branchCtx.lineTo(s.x2, s.y2);
    branchCtx.strokeStyle = '#54424f';          // madera
    branchCtx.lineWidth = s.w;
    branchCtx.stroke();
    branchCtx.strokeStyle = 'rgba(214,170,196,0.45)'; // brillo fino
    branchCtx.lineWidth = Math.max(0.5, s.w * 0.28);
    branchCtx.stroke();
}

function songProgress() {
    return (isFinite(audio.duration) && audio.duration > 0) ? audio.currentTime / audio.duration : 0;
}

let rootsLastFrame = performance.now();

function animateRoots(now) {
    requestAnimationFrame(animateRoots);
    const dt = Math.min(0.05, (now - rootsLastFrame) / 1000);
    rootsLastFrame = now;
    lightPulse = Math.max(0, lightPulse - dt * 2.2);

    const W = window.innerWidth;
    const H = window.innerHeight;
    const p = songProgress();

    // Si se movió la canción hacia atrás, volver a dibujar desde cero
    if (p < rootsDrawnP - 0.002) {
        branchCtx.clearRect(0, 0, W, H);
        rootsDrawnIndex = 0;
    }
    while (rootsDrawnIndex < rootSegs.length && rootSegs[rootsDrawnIndex].t <= p) {
        drawRootSeg(rootSegs[rootsDrawnIndex]);
        rootsDrawnIndex++;
    }
    rootsDrawnP = p;

    rootsCtx.clearRect(0, 0, W, H);

    // Estrellas titilando
    for (const st of stars) {
        const a = 0.2 + 0.6 * (0.5 + 0.5 * Math.sin(now / 1000 * st.speed + st.phase));
        rootsCtx.globalAlpha = a;
        rootsCtx.fillStyle = st.pink ? '#f9a8d4' : '#e9d5ff';
        rootsCtx.beginPath();
        rootsCtx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        rootsCtx.fill();
    }
    rootsCtx.globalAlpha = 1;

    // Madera
    rootsCtx.save();
    rootsCtx.setTransform(1, 0, 0, 1, 0, 0);
    rootsCtx.drawImage(branchCanvas, 0, 0);
    rootsCtx.restore();

    // Luces (aparecen cuando la rama llega a ellas, titilan y laten con el golpe)
    rootsCtx.globalCompositeOperation = 'lighter';
    for (const l of rootLights) {
        if (l.t > p) continue;
        const age = (p - l.t) * audio.duration;
        const fade = Math.min(1, age / 1.5);
        const alpha = Math.min(1, fade * (0.72 + 0.2 * Math.sin(now / 650 + l.phase) + lightPulse * 0.45));
        const size = l.size * (0.9 + 0.1 * fade) * (1 + lightPulse * 0.3);
        rootsCtx.globalAlpha = alpha;
        rootsCtx.drawImage(lightSprite, l.x - size / 2, l.y - size / 2, size, size);
    }
    rootsCtx.globalAlpha = 1;
    rootsCtx.globalCompositeOperation = 'source-over';
}

let rootsResizeTimer;
window.addEventListener('resize', () => {
    clearTimeout(rootsResizeTimer);
    rootsResizeTimer = setTimeout(buildRoots, 150);
});
window.addEventListener('load', buildRoots);

buildRoots();
requestAnimationFrame(animateRoots);


/* =====================================================
   BOTÓN MOSTRAR FOTO (la foto de pareja reemplaza a la luna)
   ===================================================== */

const moonBox = document.querySelector('.moon-wrapper');
const photoBtn = document.getElementById('photoBtn');
const photoArt = document.getElementById('photoArt');

photoBtn.addEventListener('click', () => {
    const showing = moonBox.classList.toggle('show-photo');
    photoBtn.textContent = showing ? '🌙 Mostrar luna' : '💞 Mostrar foto';
    photoBtn.setAttribute('aria-pressed', showing);
});

photoArt.addEventListener('error', () => {
    errorMsg.style.display = 'block';
    errorMsg.textContent = "No se encuentra 'fotos/foto_pareja.jpeg'. Verifica el nombre y la extensión.";
});


/* =====================================================
   DETALLES DE DISEÑO (relleno de la barra y ondas del play)
   ===================================================== */

function updateProgressFill() {
    progressBar.style.setProperty('--progress', progressBar.value + '%');
}
audio.addEventListener('timeupdate', updateProgressFill);
audio.addEventListener('seeked', updateProgressFill);
progressBar.addEventListener('input', updateProgressFill);

audio.addEventListener('play', () => playBtn.classList.add('playing'));
audio.addEventListener('pause', () => playBtn.classList.remove('playing'));
audio.addEventListener('ended', () => playBtn.classList.remove('playing'));

/* =====================================================
   RAÍCES DENTRO DEL RECUADRO MORADO (copia de las raíces de fondo)
   Crecen desde el borde de la tarjeta hacia adentro, con el mismo avance
   de la canción, las mismas luces y el mismo latido. Así se ven también
   en el celular, donde la tarjeta ocupa casi toda la pantalla.
   ===================================================== */

const cardEl = document.querySelector('.player-container');
const cardCanvas = document.getElementById('cardRoots');
const cardCtx = cardCanvas.getContext('2d');
const cardBranch = document.createElement('canvas');   // capa donde queda dibujada la madera
const cardBranchCtx = cardBranch.getContext('2d');

let cardSegs = [];
let cardLights = [];
let cardDrawnIndex = 0;
let cardDrawnP = 0;
let cardW = 0;
let cardH = 0;

function buildCardRoots() {
    const dpr = window.devicePixelRatio || 1;
    cardW = cardEl.clientWidth;
    cardH = cardEl.clientHeight;
    if (!cardW || !cardH) return;

    for (const c of [cardCanvas, cardBranch]) {
        c.width = cardW * dpr;
        c.height = cardH * dpr;
    }
    cardCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cardBranchCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cardSegs = [];
    cardLights = [];
    cardDrawnIndex = 0;
    cardDrawnP = 0;

    // Zonas donde NO crecen raíces: el círculo de la luna (con sus barras)
    // y todo el contenido que queda debajo de ella
    const cr = cardEl.getBoundingClientRect();
    const mr = document.querySelector('.moon-wrapper').getBoundingClientRect();
    const moonCx = mr.left + mr.width / 2 - cr.left;
    const moonCy = mr.top + mr.height / 2 - cr.top;
    const moonR = mr.width * 0.5;
    const sideGap = 34;     // margen lateral libre para las raíces
    const bottomGap = 26;   // margen inferior libre para las raíces

    const blocked = (x, y) => {
        const dx = x - moonCx, dy = y - moonCy;
        if (dx * dx + dy * dy < moonR * moonR) return true;
        return x > sideGap && x < cardW - sideGap && y > moonCy && y < cardH - bottomGap;
    };

    const cx = cardW / 2;
    const cy = cardH / 2;
    const rng = mulberry32(20260607 + 99);
    const STEP = 4;
    const LIGHT_MAX = 260;

    function growBranch(x, y, ang, baseW, depth, t, steps) {
        let turn = 0;
        let sinceLight = rng() * 40;
        let gap = 46 + rng() * 40;
        let i = 0;

        for (; i < steps; i++) {
            turn += (rng() - 0.5) * 0.09;
            turn *= 0.93;
            turn = Math.max(-0.09, Math.min(0.09, turn));
            ang += turn;

            if (depth === 0) {   // las ramas principales se inclinan hacia el centro
                let d = Math.atan2(cy - y, cx - x) - ang;
                while (d > Math.PI) d -= 2 * Math.PI;
                while (d < -Math.PI) d += 2 * Math.PI;
                ang += d * 0.03;
            }

            const nx = x + Math.cos(ang) * STEP;
            const ny = y + Math.sin(ang) * STEP;
            if (i > 4 && (nx < -20 || nx > cardW + 20 || ny < -20 || ny > cardH + 20)) break;
            if (blocked(nx, ny)) break;

            t += STEP;
            const w = Math.max(0.6, baseW * (1 - 0.6 * i / steps));
            cardSegs.push({ x1: x, y1: y, x2: nx, y2: ny, w, t });
            x = nx; y = ny;

            sinceLight += STEP;
            if (sinceLight > gap && w > 0.9 && cardLights.length < LIGHT_MAX) {
                cardLights.push({ x, y, t, phase: rng() * 6.28, size: 18 + rng() * 14 });
                sinceLight = 0;
                gap = 46 + rng() * 40;
            }

            // Ramitas que salen de la rama
            if (depth < 2 && i > 4 && i < steps - 8 && rng() < 0.05) {
                const dir = rng() < 0.5 ? -1 : 1;
                growBranch(x, y, ang + dir * (0.5 + rng() * 0.7), w * 0.68, depth + 1, t,
                           Math.round((steps - i) * (0.3 + rng() * 0.4)));
            }
        }

        // Una luz en la punta de las ramitas
        if (depth >= 1 && i > 8 && cardLights.length < LIGHT_MAX) {
            cardLights.push({ x, y, t, phase: rng() * 6.28, size: 16 + rng() * 10 });
        }
    }

    // Puntos de partida repartidos por todo el borde de la tarjeta
    const perimeter = 2 * (cardW + cardH);
    const seeds = Math.max(14, Math.min(40, Math.round(perimeter / 50)));
    const margin = 4;

    for (let k = 0; k < seeds; k++) {
        let pos = ((k + rng() * 0.6) / seeds) * perimeter;
        let x, y;
        if (pos < cardW) { x = pos; y = -margin; }
        else if ((pos -= cardW) < cardH) { x = cardW + margin; y = pos; }
        else if ((pos -= cardH) < cardW) { x = cardW - pos; y = cardH + margin; }
        else { pos -= cardW; x = -margin; y = cardH - pos; }

        const ang = Math.atan2(cy - y, cx - x) + (rng() - 0.5) * 0.9;
        growBranch(x, y, ang, 3 + rng() * 1.5, 0, rng() * 200, Math.round(40 + rng() * 40));
    }

    // Repartir el crecimiento a lo largo de la canción (igual que las raíces de fondo)
    const maxT = cardSegs.reduce((m, s) => Math.max(m, s.t), 1);
    const scale = ROOTS_DONE_AT / maxT;
    cardSegs.forEach(s => { s.t *= scale; });
    cardLights.forEach(l => { l.t *= scale; });
    cardSegs.sort((a, b) => a.t - b.t);
}

function drawCardSeg(s) {
    cardBranchCtx.lineCap = 'round';
    cardBranchCtx.beginPath();
    cardBranchCtx.moveTo(s.x1, s.y1);
    cardBranchCtx.lineTo(s.x2, s.y2);
    cardBranchCtx.strokeStyle = '#6a5064';          // madera (un poco más clara sobre el vidrio)
    cardBranchCtx.lineWidth = s.w;
    cardBranchCtx.stroke();
    cardBranchCtx.strokeStyle = 'rgba(214,170,196,0.5)'; // brillo fino
    cardBranchCtx.lineWidth = Math.max(0.5, s.w * 0.28);
    cardBranchCtx.stroke();
}

function animateCardRoots(now) {
    requestAnimationFrame(animateCardRoots);
    if (!cardW || !cardH) return;
    const p = songProgress();

    // Si se movió la canción hacia atrás, volver a dibujar desde cero
    if (p < cardDrawnP - 0.002) {
        cardBranchCtx.clearRect(0, 0, cardW, cardH);
        cardDrawnIndex = 0;
    }
    while (cardDrawnIndex < cardSegs.length && cardSegs[cardDrawnIndex].t <= p) {
        drawCardSeg(cardSegs[cardDrawnIndex]);
        cardDrawnIndex++;
    }
    cardDrawnP = p;

    cardCtx.clearRect(0, 0, cardW, cardH);

    // Madera
    cardCtx.save();
    cardCtx.setTransform(1, 0, 0, 1, 0, 0);
    cardCtx.drawImage(cardBranch, 0, 0);
    cardCtx.restore();

    // Luces (mismo titileo y mismo latido con el golpe que las raíces de fondo)
    cardCtx.globalCompositeOperation = 'lighter';
    for (const l of cardLights) {
        if (l.t > p) continue;
        const age = (p - l.t) * audio.duration;
        const fade = Math.min(1, age / 1.5);
        const alpha = Math.min(1, fade * (0.72 + 0.2 * Math.sin(now / 650 + l.phase) + lightPulse * 0.45));
        const size = l.size * (0.9 + 0.1 * fade) * (1 + lightPulse * 0.3);
        cardCtx.globalAlpha = alpha;
        cardCtx.drawImage(lightSprite, l.x - size / 2, l.y - size / 2, size, size);
    }
    cardCtx.globalAlpha = 1;
    cardCtx.globalCompositeOperation = 'source-over';
}

// Se vuelven a generar si cambia el tamaño de la tarjeta (giro del celular, fuente cargada, etc.)
let cardResizeTimer;
function scheduleCardRoots() {
    clearTimeout(cardResizeTimer);
    cardResizeTimer = setTimeout(buildCardRoots, 150);
}
if ('ResizeObserver' in window) new ResizeObserver(scheduleCardRoots).observe(cardEl);
window.addEventListener('resize', scheduleCardRoots);
window.addEventListener('load', buildCardRoots);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(buildCardRoots);

buildCardRoots();
requestAnimationFrame(animateCardRoots);



/* =====================================================
   BARRA DE PROGRESO CON OLAS Y BRILLITOS
   La onda se mueve sola, crece con la música y con cada golpe,
   y de la parte ya reproducida salen brillitos que titilan.
   ===================================================== */

const waveCanvas = document.getElementById('progressWave');
const waveCtx = waveCanvas.getContext('2d');
const waveSparks = [];
const WAVE_PAD = 8;          // margen a cada lado (igual que el recorrido del input)
const MAX_WAVE_SPARKS = 45;
let waveW = 0;
let waveH = 0;

function resizeWave() {
    const dpr = window.devicePixelRatio || 1;
    waveW = waveCanvas.clientWidth;
    waveH = waveCanvas.clientHeight;
    waveCanvas.width = waveW * dpr;
    waveCanvas.height = waveH * dpr;
    waveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
if ('ResizeObserver' in window) new ResizeObserver(resizeWave).observe(waveCanvas);
window.addEventListener('resize', resizeWave);
resizeWave();

// Brillo en forma de estrellita de 4 puntas
function drawSparkle(x, y, size, alpha, color) {
    waveCtx.globalAlpha = alpha;
    waveCtx.strokeStyle = color;
    waveCtx.fillStyle = color;
    waveCtx.lineWidth = 1;
    waveCtx.beginPath();
    waveCtx.moveTo(x - size * 1.8, y);
    waveCtx.lineTo(x + size * 1.8, y);
    waveCtx.moveTo(x, y - size * 1.8);
    waveCtx.lineTo(x, y + size * 1.8);
    waveCtx.stroke();
    waveCtx.beginPath();
    waveCtx.arc(x, y, size * 0.6, 0, Math.PI * 2);
    waveCtx.fill();
}

let waveLast = performance.now();

function animateWave(now) {
    requestAnimationFrame(animateWave);
    if (!waveW || !waveH) return;
    const dt = Math.min(0.05, (now - waveLast) / 1000);
    waveLast = now;

    // Energía de la música (0 a 1) para que la onda crezca con el ritmo
    let energy = 0;
    if (analyser && dataArray && !audio.paused) {
        let sum = 0;
        const n = Math.floor(dataArray.length * 0.5);
        for (let i = 0; i < n; i++) sum += dataArray[i];
        energy = sum / (n * 255);
    }

    const mid = waveH / 2;
    const amp = Math.min(mid - 5, 3 + energy * 9 + lightPulse * 3);
    const x0 = WAVE_PAD;
    const x1 = waveW - WAVE_PAD;
    const px = x0 + songProgress() * (x1 - x0);

    const yAt = (x) => {
        const t = now / 1000;
        return mid
            + Math.sin(x * 0.05 + t * 2.4) * amp
            + Math.sin(x * 0.021 - t * 1.5) * amp * 0.5;
    };

    waveCtx.clearRect(0, 0, waveW, waveH);
    waveCtx.lineCap = 'round';
    waveCtx.lineJoin = 'round';

    // Parte que falta por sonar (tenue)
    waveCtx.globalAlpha = 1;
    waveCtx.shadowBlur = 0;
    waveCtx.strokeStyle = 'rgba(233, 213, 255, 0.22)';
    waveCtx.lineWidth = 3;
    waveCtx.beginPath();
    for (let x = x0; x <= x1; x += 2) {
        const y = yAt(x);
        x === x0 ? waveCtx.moveTo(x, y) : waveCtx.lineTo(x, y);
    }
    waveCtx.stroke();

    // Parte ya reproducida (degradado morado a rosa con brillo)
    if (px > x0 + 1) {
        const grad = waveCtx.createLinearGradient(x0, 0, x1, 0);
        grad.addColorStop(0, '#a855f7');
        grad.addColorStop(1, '#ec4899');
        waveCtx.strokeStyle = grad;
        waveCtx.shadowColor = '#ec4899';
        waveCtx.shadowBlur = 10;
        waveCtx.lineWidth = 4;
        waveCtx.beginPath();
        for (let x = x0; x <= px; x += 2) {
            const y = yAt(x);
            x === x0 ? waveCtx.moveTo(x, y) : waveCtx.lineTo(x, y);
        }
        waveCtx.lineTo(px, yAt(px));
        waveCtx.stroke();
        waveCtx.shadowBlur = 0;
    }

    // Nacen brillitos sobre la parte reproducida (más cerca de la bolita)
    const playing = !audio.paused;
    const spawnChance = playing ? 0.5 : 0.08;
    if (px > x0 + 6 && waveSparks.length < MAX_WAVE_SPARKS && Math.random() < spawnChance) {
        const x = px - Math.pow(Math.random(), 2) * Math.min(px - x0, 140);
        waveSparks.push({
            x,
            y: yAt(x) + (Math.random() - 0.5) * 6,
            vy: -4 - Math.random() * 8,
            life: 0,
            maxLife: 0.8 + Math.random() * 0.9,
            size: 1 + Math.random() * 1.6,
            color: Math.random() < 0.35 ? '#f9a8d4' : '#fdf4ff'
        });
    }
    // Con cada golpe fuerte sale un pequeño estallido desde la bolita
    if (lightPulse > 0.85 && playing) {
        for (let k = 0; k < 3 && waveSparks.length < MAX_WAVE_SPARKS; k++) {
            waveSparks.push({
                x: px + (Math.random() - 0.5) * 14,
                y: yAt(px) + (Math.random() - 0.5) * 8,
                vy: -10 - Math.random() * 10,
                life: 0,
                maxLife: 0.6 + Math.random() * 0.5,
                size: 1.4 + Math.random() * 1.6,
                color: '#fff'
            });
        }
    }

    // Dibujar y mover los brillitos
    for (let i = waveSparks.length - 1; i >= 0; i--) {
        const sp = waveSparks[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) { waveSparks.splice(i, 1); continue; }
        sp.y += sp.vy * dt;
        const k = sp.life / sp.maxLife;
        const alpha = Math.sin(k * Math.PI) * (0.65 + 0.35 * Math.sin(now / 70 + i));
        drawSparkle(sp.x, sp.y, sp.size, Math.max(0, alpha), sp.color);
    }
    waveCtx.globalAlpha = 1;

    // Bolita brillante que sigue la onda
    const ty = yAt(px);
    waveCtx.shadowColor = '#ec4899';
    waveCtx.shadowBlur = 14;
    waveCtx.fillStyle = '#ec4899';
    waveCtx.beginPath();
    waveCtx.arc(px, ty, 7, 0, Math.PI * 2);
    waveCtx.fill();
    waveCtx.shadowBlur = 0;
    waveCtx.fillStyle = '#fff';
    waveCtx.beginPath();
    waveCtx.arc(px, ty, 3, 0, Math.PI * 2);
    waveCtx.fill();
}
requestAnimationFrame(animateWave);


/* =====================================================
   RETUMBAR COMO UN LATIDO SOLO EN EL CORO
   El latido ("lub-dub") ocurre únicamente en los dos coros de la canción:
   coro 1 = 0:59 a 1:20 y coro 2 = 2:10 a 2:48. Fuera de ahí no hay latido.
   Los golpes de THUMPS se midieron directamente en fairy.mp3 (inicio real
   del impacto, al milisegundo) y son independientes de las mariposas.
   En cada uno la tarjeta y las raíces de fondo se hinchan, aparece un destello
   rosado y, en celulares compatibles, vibra. La entrada de cada coro (0:59 y
   2:10) es el latido más fuerte.
   Cada par es [segundo exacto, fuerza de 0.6 a 1].

   SINCRONÍA: cada aparato retrasa el audio un poco distinto (decodificador,
   parlantes, audífonos). Por eso la página se calibra sola: antes del coro,
   en los golpes claros de THUMP_CALIB, "escucha" el audio real con un
   analizador, mide cuánto se desvía su reloj y corrige todos los latidos.
   ===================================================== */

const THUMPS = [
    [59.347, 1.0], [60.618, 0.65], [63.241, 0.62], [66.008, 0.66], [66.923, 0.63],
    [70.433, 0.64], [72.536, 0.6], [74.036, 0.61], [74.591, 0.65], [75.652, 0.64],
    [78.56, 0.82], [79.307, 0.63], [130.196, 1.0], [131.133, 0.66], [133.127, 0.63],
    [134.091, 0.61], [135.483, 0.79], [136.212, 0.64], [136.874, 0.77], [137.702, 0.66],
    [143.416, 0.62], [144.289, 0.76], [145.035, 0.65], [146.425, 0.73], [147.431, 0.62],
    [150.174, 0.67], [151.25, 0.62], [151.874, 0.95], [153.307, 0.64], [154.388, 0.66],
    [155.692, 0.82], [157.469, 0.72], [158.956, 0.63], [159.932, 0.6], [161.101, 0.69],
    [162.589, 0.62]
];

// Golpes muy claros de antes del coro: solo sirven para calibrar (no hacen latido)
const THUMP_CALIB = [9.314, 15.105, 18.92, 25.311, 36.179, 41.254, 48.625, 49.625, 50.654];
// Además, los golpes del propio coro siguen recalibrando mientras suena (así el segundo coro
// y cualquier cambio de latencia a mitad de canción también quedan sincronizados)
const CALIB_TARGETS = THUMP_CALIB.concat(THUMPS.map(h => h[0])).sort((a, b) => a - b);

const THUMP_SCALE = 0.035;      // cuánto se hincha la tarjeta con la fuerza 1 (0.035 = 3,5%)
const THUMP_OFFSET = 0;         // ajuste fino manual en segundos (+ = más tarde, - = más temprano)
// Ajuste por enlace, sin tocar el código: agregar ?latido=150 al final de la dirección
// (milisegundos; + = latido más tarde, - = más temprano). Útil con audífonos Bluetooth,
// que casi siempre atrasan el sonido y el navegador no lo informa.
const thumpUrlOffset = (() => {
    try {
        const v = parseFloat(new URLSearchParams(window.location.search).get('latido'));
        return isFinite(v) ? Math.max(-0.5, Math.min(0.5, v / 1000)) : 0;
    } catch (e) { return 0; }
})();
const THUMP_VIBRATE = true;     // vibrar en celulares (solo Android lo permite)
const THUMP_EARLY = 0.012;       // adelanto extra fijo: ver el latido un pelo antes se siente más pegado al sonido que verlo tarde
// Lo que tarda la pantalla en mostrar el cuadro se mide solo (≈ 1,5 cuadros): en celulares lentos es más
let thumpFrameDt = 1 / 60;
let thumpLastNow = 0;
function frameLead() {
    return Math.max(0.016, Math.min(0.06, thumpFrameDt * 1.5)) + THUMP_EARLY;
}
const THUMP_DEBUG = false;      // true = muestra en la consola (F12) el ajuste medido en cada calibración

const CALIB_WINDOW = 0.12;      // segundos alrededor del golpe donde se busca el impacto real
const CALIB_MIN_RATIO = 1.6;    // cuánto debe subir la energía para aceptar la medición
const CALIB_KEEP = 9;           // cuántas mediciones recientes se promedian (mediana)
const CALIB_CHUNK = 256;        // muestras por tramo del analizador (≈ 6 ms)
const CALIB_CHUNKS = 8;         // tramos que se miran por cuadro (≈ 46 ms: no se pierde el golpe aunque la pantalla vaya a 30 cuadros)

const thumpFlash = document.createElement('div');
thumpFlash.setAttribute('aria-hidden', 'true');
thumpFlash.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:5;opacity:0;mix-blend-mode:screen;' +
    'background:radial-gradient(circle at 50% 45%, rgba(236,72,153,0.38), rgba(168,85,247,0.18) 45%, transparent 72%);';
document.body.appendChild(thumpFlash);

const thumpReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const thumpRoots = document.getElementById('roots');

// Reloj preciso: audio.currentTime avanza a saltos, así que se suaviza con el reloj de la pantalla
let clockBase = 0;       // segundo de la canción menos el reloj de la pantalla
let clockPaused = true;
function preciseAudioTime(perfMs) {
    const perf = perfMs / 1000;
    const ct = audio.currentTime;
    if (audio.paused) {
        clockPaused = true;
        clockBase = ct - perf;
        return ct;
    }
    const measured = ct - perf;
    if (clockPaused || Math.abs(measured - clockBase) > 0.12) clockBase = measured;   // salto: reiniciar
    else clockBase += (measured - clockBase) * 0.1;                                   // suavizar
    clockPaused = false;
    return perf + clockBase;
}

// Latencia de salida del aparato (parlantes, audífonos): el sonido se oye un poco después
function outputLatency() {
    const l = audioContext && audioContext.outputLatency;
    return (l && isFinite(l)) ? Math.min(0.25, l) : 0;
}

/* ---------- Calibración automática con el audio real ---------- */

let thumpAnalyser = null;
let thumpAnalyserFailed = false;
let thumpBuf = null;
let calOffset = 0;               // cuánto se desvía el reloj respecto al audio real (segundos)
const calSamples = [];
let calTrack = null;             // golpe que se está midiendo: { hit, ratio, time }
let calLastHit = null;
let calPrevE = null;

try {   // el último ajuste medido en este aparato sirve de punto de partida
    const saved = parseFloat(localStorage.getItem('thumpCalOffset'));
    if (isFinite(saved) && Math.abs(saved) <= 0.3) calOffset = saved;
} catch (e) { /* sin almacenamiento: no pasa nada */ }

function ensureThumpAnalyser() {
    if (thumpAnalyser || thumpAnalyserFailed || !audioContext || !source) return;
    try {
        thumpAnalyser = audioContext.createAnalyser();
        thumpAnalyser.fftSize = CALIB_CHUNK * CALIB_CHUNKS;
        thumpAnalyser.smoothingTimeConstant = 0;
        const mute = audioContext.createGain();      // salida en silencio: solo para que el analizador trabaje
        mute.gain.value = 0;
        source.connect(thumpAnalyser);
        thumpAnalyser.connect(mute);
        mute.connect(audioContext.destination);
        thumpBuf = new Float32Array(thumpAnalyser.fftSize);
    } catch (e) {
        thumpAnalyser = null;
        thumpAnalyserFailed = true;
    }
}

function median(list) {
    const a = list.slice().sort((x, y) => x - y);
    const m = a.length >> 1;
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

function finishCalibration() {
    if (calTrack && calTrack.ratio >= CALIB_MIN_RATIO) {
        const sample = Math.max(-0.12, Math.min(0.12, calTrack.time - calTrack.hit));
        calSamples.push(sample);
        if (calSamples.length > CALIB_KEEP) calSamples.shift();
        calOffset = median(calSamples);
        try { localStorage.setItem('thumpCalOffset', String(calOffset)); } catch (e) { /* nada */ }
        if (THUMP_DEBUG) {
            console.log('[latido] golpe ' + calTrack.hit.toFixed(3) + ' s: medido ' +
                (sample * 1000).toFixed(0) + ' ms, ajuste actual ' + (calOffset * 1000).toFixed(0) + ' ms');
        }
    }
    calLastHit = calTrack ? calTrack.hit : calLastHit;
    calTrack = null;
    calPrevE = null;
}

// Cada cuadro: si hay un golpe de calibración cerca, busca el instante exacto en que sube la energía
function calibrationStep(t, now) {
    if (!thumpAnalyser || !audioContext || audioContext.state !== 'running') return;

    if (calLastHit !== null && t < calLastHit - 0.5) calLastHit = null;   // se retrocedió la canción

    if (calTrack) {
        if (t > calTrack.hit + CALIB_WINDOW) { finishCalibration(); return; }
        if (t < calTrack.hit - CALIB_WINDOW - 0.1) { calTrack = null; calPrevE = null; return; }
    } else {
        for (const h of CALIB_TARGETS) {
            if (h !== calLastHit && t >= h - CALIB_WINDOW - 0.03 && t <= h + CALIB_WINDOW) {
                calTrack = { hit: h, ratio: 0, time: h };
                calPrevE = null;
                break;
            }
        }
        if (!calTrack) return;
    }

    thumpAnalyser.getFloatTimeDomainData(thumpBuf);
    const sr = audioContext.sampleRate;
    // la lectura se hizo unos ms después del inicio del cuadro: se corrige esa diferencia
    const tRead = t + Math.max(0, Math.min(0.05, (performance.now() - now) / 1000));
    const N = CALIB_CHUNKS;
    const e = [];
    for (let k = 0; k < N; k++) {
        let sum = 0;
        for (let i = k * CALIB_CHUNK; i < (k + 1) * CALIB_CHUNK; i++) sum += thumpBuf[i] * thumpBuf[i];
        e.push(sum / CALIB_CHUNK + 1e-9);
    }
    for (let k = 0; k < N; k++) {
        const prev = k === 0
            ? (calPrevE !== null ? calPrevE : e[0])
            : (e.slice(0, k).reduce((a, b) => a + b, 0) / k);
        const ratio = e[k] / prev;
        const tc = tRead - (N - k) * CALIB_CHUNK / sr + CALIB_CHUNK / (2 * sr);   // instante de ese tramo
        if (Math.abs(tc - calTrack.hit) <= CALIB_WINDOW && ratio > calTrack.ratio) {
            calTrack.ratio = ratio;
            calTrack.time = tc;
        }
    }
    calPrevE = e[N - 1];
}

/* ---------- Primer golpe de cada coro: se dispara al oír el impacto real ---------- */

// Ajuste fino SOLO del primer golpe de cada coro [coro 1 (0:59), coro 2 (2:10)], en segundos.
// Si se ve tarde, poner un número negativo (ej. -0.03); si se ve antes del sonido, positivo.
const ENTRY_OFFSETS = [0, 0];
const ENTRY_POWER = 1.6;        // fuerza del primer golpe de cada coro (los demás van de 0.6 a 1): es el más grande
const ENTRY_FALLBACK = 0.05;    // si no se detecta el impacto, se dispara con el reloj pasado este margen (s)
const ENTRY_MIN_RATIO = 2.2;    // cuánto debe subir la energía para aceptar el impacto
const ENTRY_MAX_DEV = 0.09;     // el impacto detectado debe estar a menos de esto del segundo esperado
let entryHit = null;            // golpe de entrada que se está vigilando
let entryAt = null;             // segundo (reloj) en que hay que disparar, según el impacto real
let entryPrevE = null;

function entryOffsetFor(hit) {
    const i = THUMPS.findIndex(h => h[0] === hit && h[1] >= 0.99);
    const n = THUMPS.slice(0, i + 1).filter(h => h[1] >= 0.99).length - 1;
    return ENTRY_OFFSETS[Math.max(0, n)] || 0;
}

// Cada cuadro cerca del golpe de entrada: busca el instante exacto en que sube la energía del audio real
function entryDetectStep(hit, t, now) {
    if (entryHit !== hit) { entryHit = hit; entryAt = null; entryPrevE = null; }
    if (entryAt !== null || !thumpAnalyser || !audioContext || audioContext.state !== 'running') return;
    if (t < hit - 0.2 || t > hit + 0.25) return;

    thumpAnalyser.getFloatTimeDomainData(thumpBuf);
    const sr = audioContext.sampleRate;
    const tRead = t + Math.max(0, Math.min(0.05, (performance.now() - now) / 1000));
    const N = CALIB_CHUNKS;
    const e = [];
    for (let k = 0; k < N; k++) {
        let sum = 0;
        for (let i = k * CALIB_CHUNK; i < (k + 1) * CALIB_CHUNK; i++) sum += thumpBuf[i] * thumpBuf[i];
        e.push(sum / CALIB_CHUNK + 1e-9);
    }
    for (let k = 0; k < N; k++) {
        const prev = k === 0
            ? (entryPrevE !== null ? entryPrevE : e[0])
            : (e.slice(0, k).reduce((a, b) => a + b, 0) / k);
        const tc = tRead - (N - k) * CALIB_CHUNK / sr + CALIB_CHUNK / (2 * sr);
        if (e[k] / prev >= ENTRY_MIN_RATIO && e[k] > 1e-6 && Math.abs(tc - (hit + calOffset)) <= ENTRY_MAX_DEV) {
            entryAt = tc + outputLatency() - frameLead() + THUMP_OFFSET + thumpUrlOffset + entryOffsetFor(hit);
            break;
        }
    }
    entryPrevE = e[N - 1];
}

/* ---------- Latidos ---------- */

let thumpIndex = 0;
let thumpLastT = 0;
const thumpPulses = [];       // latidos en curso: { start (ms), power }
let thumpActive = false;

function triggerThump(power, startMs) {
    if (thumpReduced) return;
    thumpPulses.push({ start: startMs, power });                    // "lub"
    thumpPulses.push({ start: startMs + 175, power: power * 0.6 }); // "dub"
    if (THUMP_VIBRATE && navigator.vibrate) navigator.vibrate([28, 90, 16]);
}

// Forma de un latido: sube muy rápido (30 ms) y baja suave
function pulseShape(ageSec) {
    const attack = 0.03;
    if (ageSec < 0) return 0;
    if (ageSec < attack) return Math.pow(ageSec / attack, 0.7);
    return Math.exp(-(ageSec - attack) / 0.11);
}

function animateThump(now) {
    requestAnimationFrame(animateThump);
    if (thumpLastNow) {
        const dt = (now - thumpLastNow) / 1000;
        if (dt > 0.004 && dt < 0.1) thumpFrameDt += (dt - thumpFrameDt) * 0.1;
    }
    thumpLastNow = now;
    const t = preciseAudioTime(now);

    if (!audio.paused) {
        ensureThumpAnalyser();
        calibrationStep(t, now);
    }

    // Instante (en segundos de la canción) en que el reloj debe disparar cada golpe:
    // desvío medido + latencia de salida - lo que tarda la pantalla en dibujar
    const shift = calOffset + outputLatency() - frameLead() + THUMP_OFFSET + thumpUrlOffset;

    // Si se movió la canción, reubicar el golpe que sigue
    if (t < thumpLastT - 0.05 || t > thumpLastT + 0.6) {
        thumpIndex = THUMPS.findIndex(h => h[0] + shift >= t - 0.05);
        if (thumpIndex === -1) thumpIndex = THUMPS.length;
        entryHit = null; entryAt = null; entryPrevE = null;
    }
    thumpLastT = t;

    if (!audio.paused) {
        while (thumpIndex < THUMPS.length) {
            const h = THUMPS[thumpIndex];
            let fireAt = h[0] + shift;
            if (h[1] >= 0.99) {   // primer golpe de un coro: se afina con el impacto real del audio
                const listening = thumpAnalyser && audioContext && audioContext.state === 'running';
                if (listening) {
                    entryDetectStep(h[0], t, now);
                    fireAt = (entryAt !== null && entryHit === h[0])
                        ? entryAt
                        : h[0] + shift + ENTRY_FALLBACK + entryOffsetFor(h[0]);
                } else {
                    fireAt += entryOffsetFor(h[0]);
                }
            }
            if (t < fireAt) break;
            const late = t - fireAt;   // cuánto nos pasamos dentro de este cuadro
            const isEntry = h[1] >= 0.99;
            // Si el golpe ya quedó muy atrás (pestaña inactiva), se salta; el de entrada del coro casi nunca
            if (late < (isEntry ? 0.6 : 0.15)) triggerThump(isEntry ? ENTRY_POWER : h[1], now - Math.min(0.05, late) * 1000);
            thumpIndex++;
        }
    }

    // Fuerza actual = suma de los latidos en curso
    let level = 0;
    for (let i = thumpPulses.length - 1; i >= 0; i--) {
        const age = (now - thumpPulses[i].start) / 1000;
        if (age > 1) { thumpPulses.splice(i, 1); continue; }
        level += thumpPulses[i].power * pulseShape(age);
    }
    level = Math.min(1.9, level);

    if (level < 0.004) {
        if (thumpActive) {
            thumpActive = false;
            cardEl.style.transform = '';
            thumpRoots.style.transform = '';
            thumpFlash.style.opacity = 0;
        }
        return;
    }
    thumpActive = true;
    cardEl.style.transform = `scale(${1 + THUMP_SCALE * level})`;
    thumpRoots.style.transform = `scale(${1 + THUMP_SCALE * 0.35 * level})`;
    thumpFlash.style.opacity = Math.min(1, level * 0.9);
}
requestAnimationFrame(animateThump);

/* =====================================================
   FINAL DE LA CANCIÓN: TODO SE DESVANECE
   En los últimos FINALE_SECONDS la tarjeta se desenfoca y se hunde en la
   oscuridad mientras suben chispas y corazones, salen ondas desde la luna y,
   a FINALE_BIG_AT segundos del final, hay un último latido grande con
   explosión de mariposas. Al terminar queda la pantalla oscura con un
   corazón latiendo y el mensaje; al tocarla se vuelve al inicio.
   Todo depende del segundo de la canción: si se adelanta o atrasa, se adapta.
   ===================================================== */

const FINALE_SECONDS = 9;       // cuánto dura el desvanecimiento antes del final
const FINALE_BIG_AT = 4;        // segundos antes del final en que ocurre el último latido grande
const FINALE_SPARKS_MAX = 260;  // máximo de chispas y corazones a la vez
const FINALE_RING_TIMES = [0.4, 2.4];   // segundos desde que empieza el final en que sale una onda desde la luna

const finaleOverlay = document.createElement('div');
finaleOverlay.setAttribute('aria-hidden', 'true');
finaleOverlay.style.cssText =
    'position:fixed;inset:0;z-index:12;opacity:0;pointer-events:none;display:flex;flex-direction:column;' +
    'align-items:center;justify-content:center;gap:18px;text-align:center;cursor:pointer;' +
    'background:radial-gradient(ellipse at 50% 45%, #1b0b30 0%, #08040f 60%, #030208 100%);';
const finaleHeart = document.createElement('div');
finaleHeart.textContent = '♥';
finaleHeart.style.cssText =
    'font-size:5.2rem;line-height:1;color:#f9a8d4;opacity:0;' +
    'text-shadow:0 0 18px #ec4899,0 0 42px #a855f7,0 0 80px #ec4899;';
const finaleMsg = document.createElement('div');
finaleMsg.textContent = GIFT_TEXT;
finaleMsg.style.cssText =
    "font-family:'Dancing Script','Segoe Script','Brush Script MT',cursive;font-size:2rem;line-height:1.3;" +
    'white-space:pre-line;color:#f5d0fe;opacity:0;text-shadow:0 0 10px #ec4899,0 0 22px #a855f7;';
const finaleHint = document.createElement('div');
finaleHint.textContent = 'toca para volver a empezar';
finaleHint.style.cssText = 'font-size:0.8rem;letter-spacing:1px;color:#c4b5fd;opacity:0;margin-top:14px;';
finaleOverlay.append(finaleHeart, finaleMsg, finaleHint);
document.body.appendChild(finaleOverlay);

const finaleCanvas = document.createElement('canvas');
finaleCanvas.setAttribute('aria-hidden', 'true');
finaleCanvas.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:13;pointer-events:none;';
document.body.appendChild(finaleCanvas);
const fCtx = finaleCanvas.getContext('2d');
function resizeFinaleCanvas() {
    const dpr = window.devicePixelRatio || 1;
    finaleCanvas.width = window.innerWidth * dpr;
    finaleCanvas.height = window.innerHeight * dpr;
    fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeFinaleCanvas);
resizeFinaleCanvas();

const finaleSparks = [];
const finaleRings = [];
let finaleEnded = false;
let finaleBigDone = false;
let finaleRingsDone = 0;
let finaleEndedAt = 0;
let finaleLastFrame = performance.now();
let finaleDrawn = false;

function finaleSmooth(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

function finaleReset() {
    finaleEnded = false;
    finaleBigDone = false;
    finaleRingsDone = 0;
    finaleOverlay.style.pointerEvents = 'none';
}

audio.addEventListener('ended', () => {
    finaleEnded = true;
    finaleEndedAt = performance.now();
    playBtn.textContent = '▶';
});
audio.addEventListener('play', () => { if (finaleEnded) finaleReset(); });
audio.addEventListener('seeking', finaleReset);

// Tocar la pantalla final: volver al inicio (sin reproducir solo)
finaleOverlay.addEventListener('click', () => {
    // durante el video final no se puede reiniciar; antes de que empiece o cuando termina, sí
    if (!finaleEnded || !(outroState === 'idle' || outroState === 'done')) return;
    finaleReset();
    audio.currentTime = 0;
    playBtn.textContent = '▶';
});

function spawnFinaleSpark(W, H, heart) {
    finaleSparks.push({
        x: Math.random() * W,
        y: H * (0.35 + Math.random() * 0.7),
        vx: (Math.random() - 0.5) * 24,
        vy: -(35 + Math.random() * 85),
        r: heart ? 9 + Math.random() * 14 : 1 + Math.random() * 2.6,
        hue: 270 + Math.random() * 70,
        phase: Math.random() * 10,
        age: 0,
        life: 2.6 + Math.random() * 2.6,
        heart
    });
}

function spawnFinaleRing(big) {
    const m = moonCenter();
    finaleRings.push({ x: m.x, y: m.y, age: 0, life: big ? 2.8 : 2.2, speed: big ? 520 : 330, big });
}

function animateFinale(now) {
    requestAnimationFrame(animateFinale);
    const dt = Math.min(0.05, (now - finaleLastFrame) / 1000);
    finaleLastFrame = now;

    const D = audio.duration;
    const t = audio.currentTime;
    const W = window.innerWidth, H = window.innerHeight;
    let f = 0;
    if (isFinite(D) && D > FINALE_SECONDS) {
        f = finaleEnded ? 1 : Math.max(0, Math.min(1, (t - (D - FINALE_SECONDS)) / FINALE_SECONDS));
    }
    const sinceStart = f * FINALE_SECONDS;

    if (f === 0) {
        // fuera del final: dejar todo como estaba
        if (finaleOverlay.style.opacity !== '0') {
            finaleOverlay.style.opacity = 0;
            finaleHeart.style.opacity = 0;
            finaleMsg.style.opacity = 0;
            finaleHint.style.opacity = 0;
            cardEl.style.filter = '';
        }
        finaleBigDone = false;
        finaleRingsDone = 0;
        if (finaleDrawn) { fCtx.clearRect(0, 0, W, H); finaleDrawn = false; finaleSparks.length = 0; finaleRings.length = 0; }
        return;
    }

    // Todo se hunde en la oscuridad y la tarjeta se desenfoca
    const dark = finaleSmooth((f - 0.42) / 0.58);
    finaleOverlay.style.opacity = dark;
    cardEl.style.filter = dark > 0.01 ? `blur(${(dark * 7).toFixed(2)}px)` : '';

    // Corazón y mensaje aparecen al final; el corazón late solo
    const show = finaleSmooth((f - 0.8) / 0.2);
    const beat = 1 + 0.07 * Math.max(0, Math.sin(now / 1000 * 2 * Math.PI * 1.1)) ** 2;
    finaleHeart.style.opacity = show * (1 - outroHide);
    finaleHeart.style.transform = `scale(${beat.toFixed(3)})`;
    finaleMsg.style.opacity = finaleSmooth((f - 0.88) / 0.12) * (1 - outroHide);
    if (finaleEnded) {
        finaleOverlay.style.pointerEvents = 'auto';
        finaleHint.style.opacity = (outroHintAt === null) ? 0 : finaleSmooth((now - outroHintAt) / 1200) * 0.7;
    } else {
        finaleHint.style.opacity = 0;
    }

    if (!thumpReduced && !audio.paused && !finaleEnded) {
        // Ondas desde la luna
        while (finaleRingsDone < FINALE_RING_TIMES.length && sinceStart >= FINALE_RING_TIMES[finaleRingsDone]) {
            spawnFinaleRing(false);
            finaleRingsDone++;
        }
        // Último latido grande: explosión de mariposas, onda grande y destello
        if (!finaleBigDone && t >= D - FINALE_BIG_AT && t < D - FINALE_BIG_AT + 1) {
            finaleBigDone = true;
            triggerThump(ENTRY_POWER, now);
            for (let i = 0; i < 4; i++) spawnBurst(1);
            lightPulse = 1;
            spawnFinaleRing(true);
        }
        // Chispas y corazones que suben
        const rate = 70 * finaleSmooth(f / 0.25) * (1 - finaleSmooth((f - 0.78) / 0.22));
        let n = rate * dt + Math.random();
        for (; n >= 1 && finaleSparks.length < FINALE_SPARKS_MAX; n--) spawnFinaleSpark(W, H, Math.random() < 0.16);
    }
    if (t >= D - FINALE_BIG_AT) finaleBigDone = true;

    // Dibujo
    fCtx.clearRect(0, 0, W, H);
    finaleDrawn = true;

    for (let i = finaleRings.length - 1; i >= 0; i--) {
        const r = finaleRings[i];
        r.age += dt;
        if (r.age >= r.life) { finaleRings.splice(i, 1); continue; }
        const k = r.age / r.life;
        fCtx.globalAlpha = Math.pow(1 - k, 1.6) * (r.big ? 0.95 : 0.65);
        fCtx.strokeStyle = r.big ? '#f9a8d4' : '#c084fc';
        fCtx.shadowColor = '#ec4899';
        fCtx.shadowBlur = 22;
        fCtx.lineWidth = (r.big ? 5 : 3) * (1 - k * 0.7);
        fCtx.beginPath();
        fCtx.arc(r.x, r.y, 20 + r.age * r.speed, 0, Math.PI * 2);
        fCtx.stroke();
    }

    for (let i = finaleSparks.length - 1; i >= 0; i--) {
        const s = finaleSparks[i];
        s.age += dt;
        if (s.age >= s.life) { finaleSparks.splice(i, 1); continue; }
        s.x += (s.vx + Math.sin(s.age * 2 + s.phase) * 14) * dt;
        s.y += s.vy * dt;
        const k = s.age / s.life;
        const alpha = Math.min(1, k * 6) * (1 - k) * (0.6 + 0.4 * Math.sin(s.age * 7 + s.phase));
        fCtx.globalAlpha = Math.max(0, alpha);
        fCtx.fillStyle = `hsl(${s.hue}, 95%, 76%)`;
        fCtx.shadowColor = `hsl(${s.hue}, 100%, 65%)`;
        fCtx.shadowBlur = 12;
        if (s.heart) {
            fCtx.font = `${s.r}px sans-serif`;
            fCtx.textAlign = 'center';
            fCtx.fillText('♥', s.x, s.y);
        } else {
            fCtx.beginPath();
            fCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            fCtx.fill();
        }
    }
    fCtx.globalAlpha = 1;
    fCtx.shadowBlur = 0;
}
requestAnimationFrame(animateFinale);

/* =====================================================
   VIDEO FINAL CON EFECTO DE RECONSTRUCCIÓN
   Cuando la canción termina y todo se desvanece (corazón y mensaje sobre la
   pantalla oscura), el video fotos/mi_amor.mp4 se arma solo: se corta en
   piezas que vuelan desde todos lados, giran y encajan hasta formar la imagen
   mientras el video ya está corriendo. Luego queda el video con un marco
   brillante. Al terminar el video vuelven el corazón y el mensaje; tocar la
   pantalla vuelve al inicio.
   Si el video no existe o no carga, se queda la pantalla final de siempre.
   ===================================================== */

const OUTRO_SRC = 'fotos/mi_amor.mp4';
const OUTRO_DELAY = 2200;           // ms que se queda el corazón antes de reconstruir el video
const OUTRO_PRELOAD_BEFORE = 40;    // segundos antes del final en que empieza a descargarse el video
const RECON_SECONDS = 3.8;          // duración de la reconstrucción
const RECON_PIECE = 54;             // tamaño aproximado de cada pieza (px): más chico = más piezas
const OUTRO_WAIT_MAX = 12000;       // ms máximos esperando que cargue el video

const outroVideo = document.createElement('video');
outroVideo.setAttribute('playsinline', '');
outroVideo.setAttribute('webkit-playsinline', '');
outroVideo.playsInline = true;
outroVideo.preload = 'none';
outroVideo.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain;background:#000;opacity:0;transition:opacity .45s ease;';

const outroBox = document.createElement('div');
outroBox.style.cssText =
    'position:relative;width:640px;height:360px;border-radius:14px;overflow:hidden;' +
    'border:2px solid rgba(249,168,212,0.75);box-shadow:0 0 0 rgba(236,72,153,0);transition:box-shadow 1.2s ease;';
outroBox.appendChild(outroVideo);

const reconCanvas = document.createElement('canvas');
reconCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
const rCtx = reconCanvas.getContext('2d');

const outroSoundHint = document.createElement('div');
outroSoundHint.textContent = 'toca el video para activar el sonido';
outroSoundHint.style.cssText =
    'position:absolute;left:0;right:0;bottom:14px;text-align:center;font-size:0.85rem;color:#f5d0fe;' +
    'text-shadow:0 0 8px #ec4899;opacity:0;transition:opacity .4s;pointer-events:none;';

const outroStage = document.createElement('div');
outroStage.setAttribute('aria-hidden', 'true');
outroStage.style.cssText =
    'position:fixed;inset:0;z-index:14;display:flex;align-items:center;justify-content:center;' +
    'opacity:0;visibility:hidden;pointer-events:none;transition:opacity .5s ease;';
outroStage.append(outroBox, reconCanvas, outroSoundHint);
document.body.appendChild(outroStage);

let outroState = 'idle';        // idle → wait → recon → play → done
let outroHide = 0;              // 0..1: cuánto se esconden el corazón y el mensaje
let outroHideTarget = 0;
let outroHintAt = null;         // desde cuándo se muestra "toca para volver a empezar"
let outroFailed = false;
let outroLoadStarted = false;
let outroWaitSince = 0;
let outroReconStart = 0;
let outroTiles = [];
let outroCols = 1, outroRows = 1, outroTileW = 1, outroTileH = 1;
let outroLast = performance.now();

outroVideo.addEventListener('error', () => { outroFailed = true; });
function finishOutro() {
    if (outroState !== 'play') return;
    outroState = 'done';
    outroHideTarget = 0;
    outroHintAt = performance.now() + 1500;
    outroStage.style.transition = 'opacity 1.6s ease';
    outroStage.style.opacity = 0;
    outroVideo.style.pointerEvents = 'none';
    ctlHide();
    setTimeout(() => { if (outroState === 'done') outroStage.style.visibility = 'hidden'; }, 1800);
}
outroVideo.addEventListener('ended', finishOutro);
// Si el navegador no dejó reproducir con sonido, un toque lo activa
outroVideo.addEventListener('click', () => {
    if (outroVideo.muted) { outroVideo.muted = false; outroSoundHint.style.opacity = 0; }
});

function startOutroLoad() {
    if (outroLoadStarted || outroFailed) return;
    outroLoadStarted = true;
    outroVideo.preload = 'auto';
    outroVideo.src = OUTRO_SRC;
    outroVideo.load();
}

function outroLayout() {
    const vw = outroVideo.videoWidth || 16, vh = outroVideo.videoHeight || 9;
    const k = Math.min(Math.min(window.innerWidth * 0.94, 960) / vw, (window.innerHeight * 0.84) / vh);
    outroBox.style.width = Math.max(120, Math.round(vw * k)) + 'px';
    outroBox.style.height = Math.max(70, Math.round(vh * k)) + 'px';
    const dpr = window.devicePixelRatio || 1;
    reconCanvas.width = window.innerWidth * dpr;
    reconCanvas.height = window.innerHeight * dpr;
    rCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', () => { if (outroState === 'recon' || outroState === 'play') outroLayout(); });

// Corta el video en piezas y decide desde dónde vuela cada una
function buildOutroTiles() {
    const r = outroBox.getBoundingClientRect();
    outroCols = Math.max(8, Math.min(20, Math.round(r.width / RECON_PIECE)));
    outroTileW = r.width / outroCols;
    outroRows = Math.max(4, Math.round(r.height / outroTileW));
    outroTileH = r.height / outroRows;
    const cx0 = window.innerWidth / 2, cy0 = window.innerHeight / 2;
    const far = Math.max(window.innerWidth, window.innerHeight);
    const half = Math.hypot(r.width / 2, r.height / 2);
    outroTiles = [];
    for (let rr = 0; rr < outroRows; rr++) {
        for (let cc = 0; cc < outroCols; cc++) {
            const x = r.left + (cc + 0.5) * outroTileW, y = r.top + (rr + 0.5) * outroTileH;
            const dn = Math.min(1, Math.hypot(x - cx0, y - cy0) / half);
            const a = Math.random() * Math.PI * 2, d = far * (0.45 + Math.random() * 0.7);
            outroTiles.push({
                cc, rr, x, y,
                sx: cx0 + Math.cos(a) * d, sy: cy0 + Math.sin(a) * d,
                rot0: (Math.random() - 0.5) * 7,
                sc0: 0.3 + Math.random() * 1.4,
                curve: (Math.random() - 0.5) * 220,
                delay: (0.55 * Math.random() + 0.45 * dn) * 2.0   // las del centro llegan primero, con algo de azar
            });
        }
    }
}

function drawRecon(t) {
    const W = window.innerWidth, H = window.innerHeight;
    rCtx.clearRect(0, 0, W, H);
    if (outroVideo.readyState < 2 || !outroVideo.videoWidth) return;
    const sw = outroVideo.videoWidth / outroCols, sh = outroVideo.videoHeight / outroRows;
    const tw = outroTileW, th = outroTileH;
    for (const tl of outroTiles) {
        const p = Math.max(0, Math.min(1, (t - tl.delay) / 1.7));
        if (p <= 0) continue;
        const e = 1 - Math.pow(1 - p, 3);
        const dx = tl.x - tl.sx, dy = tl.y - tl.sy, len = Math.hypot(dx, dy) || 1;
        const off = Math.sin(e * Math.PI) * tl.curve;           // trayectoria curva, no recta
        const x = tl.sx + dx * e + (-dy / len) * off;
        const y = tl.sy + dy * e + (dx / len) * off;
        const sc = tl.sc0 + (1 - tl.sc0) * e;
        rCtx.save();
        rCtx.globalAlpha = Math.min(1, p * 3);
        rCtx.translate(x, y);
        rCtx.rotate(tl.rot0 * (1 - e));
        rCtx.scale(sc, sc);
        rCtx.drawImage(outroVideo, tl.cc * sw, tl.rr * sh, sw, sh, -tw / 2 - 0.4, -th / 2 - 0.4, tw + 0.8, th + 0.8);
        if (p < 1) {   // mientras viaja: tinte rosado y borde brillante
            rCtx.fillStyle = `rgba(236,72,153,${0.45 * (1 - e)})`;
            rCtx.fillRect(-tw / 2, -th / 2, tw, th);
            rCtx.strokeStyle = `rgba(249,168,212,${0.9 * (1 - e)})`;
            rCtx.lineWidth = 1;
            rCtx.strokeRect(-tw / 2, -th / 2, tw, th);
        }
        rCtx.restore();
    }
}

function outroReset() {
    if (outroState === 'idle' && outroHide === 0 && outroHintAt === null) return;
    outroState = 'idle';
    outroHide = outroHideTarget = 0;
    outroHintAt = null;
    try { outroVideo.pause(); outroVideo.currentTime = 0; } catch (e) { /* nada */ }
    outroVideo.muted = false;
    outroVideo.style.opacity = 0;
    outroVideo.style.pointerEvents = 'none';
    outroBox.style.boxShadow = '0 0 0 rgba(236,72,153,0)';
    outroSoundHint.style.opacity = 0;
    ctlHide();
    outroStage.style.transition = 'opacity .5s ease';
    outroStage.style.opacity = 0;
    outroStage.style.visibility = 'hidden';
    rCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
}

function startOutroPlay() {
    outroLayout();
    buildOutroTiles();
    outroStage.style.visibility = 'visible';
    outroStage.style.transition = 'opacity .4s ease';
    outroStage.style.opacity = 1;
    outroVideo.currentTime = 0;
    const pr = outroVideo.play();
    if (pr && pr.catch) {
        pr.catch(() => {     // sin permiso para sonido: reproducir mudo y avisar
            outroVideo.muted = true;
            outroSoundHint.style.opacity = 1;
            outroVideo.play().catch(() => { outroFailed = true; });
        });
    }
    outroReconStart = performance.now();
    outroState = 'recon';
}

function animateOutro(now) {
    requestAnimationFrame(animateOutro);
    const dt = Math.min(0.05, (now - outroLast) / 1000);
    outroLast = now;

    // Empezar a descargar el video con tiempo, antes de que termine la canción
    if (!outroLoadStarted && isFinite(audio.duration) && audio.duration > 0 &&
        audio.currentTime >= audio.duration - OUTRO_PRELOAD_BEFORE) startOutroLoad();

    if (!finaleEnded) { outroReset(); return; }
    startOutroLoad();

    outroHide += (outroHideTarget - outroHide) * Math.min(1, dt * 4);

    if (outroFailed && (outroState === 'idle' || outroState === 'wait')) {
        outroState = 'done';
        outroHideTarget = 0;
        if (outroHintAt === null) outroHintAt = finaleEndedAt + 2500;
        return;
    }

    if (outroState === 'idle') {
        if (now - finaleEndedAt >= OUTRO_DELAY) { outroState = 'wait'; outroWaitSince = now; outroHideTarget = 1; }
    } else if (outroState === 'wait') {
        const waited = now - outroWaitSince;
        if (outroVideo.readyState >= 3 || (outroVideo.readyState >= 2 && waited > 1500)) {
            startOutroPlay();
        } else if (waited > OUTRO_WAIT_MAX) {
            outroFailed = true;
        }
    } else if (outroState === 'recon') {
        const t = (now - outroReconStart) / 1000;
        drawRecon(t);
        if (t >= RECON_SECONDS) {
            outroState = 'play';
            outroVideo.style.opacity = 1;
            outroVideo.style.pointerEvents = 'auto';
            ctlShow();
            reconCanvas.style.transition = 'opacity .45s ease';
            reconCanvas.style.opacity = 0;
            // destello al encajar la última pieza
            outroBox.style.boxShadow = '0 0 110px 24px rgba(249,168,212,0.95), 0 0 50px rgba(236,72,153,0.9)';
            setTimeout(() => {
                outroBox.style.boxShadow = '0 0 38px rgba(236,72,153,0.55), 0 0 90px rgba(168,85,247,0.4)';
            }, 120);
        }
    } else if (outroState === 'play') {
        if (reconCanvas.style.opacity === '0' && now - outroReconStart > (RECON_SECONDS + 0.6) * 1000) {
            rCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
            reconCanvas.style.transition = '';
            reconCanvas.style.opacity = 1;   // queda vacío; se muestra de nuevo en la próxima reconstrucción
        }
    }
}
requestAnimationFrame(animateOutro);

/* =====================================================
   CONTROLES DEL VIDEO FINAL
   Barra sobre el video: pausa/play, barra para adelantar o atrasar (tocar o
   arrastrar), tiempo, sonido y "Saltar" (pasa directo al final). Se esconde
   sola a los 3 segundos; al tocar o mover sobre el video vuelve a aparecer.
   Teclado: espacio = pausa, flechas = ±5 s.
   ===================================================== */

const CTL_HIDE_MS = 3200;       // milisegundos sin tocar antes de esconder la barra

const outroCtl = document.createElement('div');
outroCtl.style.cssText =
    'position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;gap:10px;padding:26px 12px 10px;' +
    'background:linear-gradient(transparent,rgba(8,4,15,0.78));opacity:0;pointer-events:none;transition:opacity .3s ease;' +
    'font-family:monospace;font-size:0.8rem;color:#f5d0fe;';
function ctlButton(text, label) {
    const b = document.createElement('button');
    b.textContent = text;
    b.setAttribute('aria-label', label);
    b.style.cssText =
        'flex:none;background:rgba(236,72,153,0.22);border:1px solid #ec4899;color:#fff;border-radius:999px;' +
        'padding:6px 12px;font-size:0.85rem;font-family:inherit;cursor:pointer;line-height:1;';
    return b;
}
const ctlPlay = ctlButton('❚❚', 'Pausar');
const ctlTime = document.createElement('span');
ctlTime.style.cssText = 'flex:none;min-width:82px;text-align:center;';
ctlTime.textContent = '0:00 / 0:00';
const ctlSeek = document.createElement('input');
ctlSeek.type = 'range';
ctlSeek.min = 0; ctlSeek.max = 1000; ctlSeek.value = 0; ctlSeek.step = 1;
ctlSeek.setAttribute('aria-label', 'Avance del video');
ctlSeek.style.cssText = 'flex:1;min-width:0;height:24px;margin:0;accent-color:#ec4899;cursor:pointer;';
const ctlMute = ctlButton('🔊', 'Sonido');
const ctlSkip = ctlButton('Saltar ⏭', 'Saltar el video');
outroCtl.append(ctlPlay, ctlTime, ctlSeek, ctlMute, ctlSkip);
outroBox.appendChild(outroCtl);

let ctlShownAt = 0;
let ctlDragging = false;

function ctlShow() {
    if (outroState !== 'play') return;
    ctlShownAt = performance.now();
    outroCtl.style.opacity = 1;
    outroCtl.style.pointerEvents = 'auto';
}
function ctlHide() {
    outroCtl.style.opacity = 0;
    outroCtl.style.pointerEvents = 'none';
}
function ctlRefresh() {
    const d = outroVideo.duration;
    if (isFinite(d) && d > 0) {
        if (!ctlDragging) ctlSeek.value = Math.round((outroVideo.currentTime / d) * 1000);
        ctlTime.textContent = formatTime(outroVideo.currentTime) + ' / ' + formatTime(d);
    }
    ctlPlay.textContent = outroVideo.paused ? '▶' : '❚❚';
    ctlPlay.setAttribute('aria-label', outroVideo.paused ? 'Reproducir' : 'Pausar');
    ctlMute.textContent = outroVideo.muted ? '🔇' : '🔊';
}

function ctlSeekBy(sec) {
    const d = outroVideo.duration;
    if (!isFinite(d)) return;
    outroVideo.currentTime = Math.max(0, Math.min(d - 0.05, outroVideo.currentTime + sec));
    ctlShow();
}

ctlPlay.addEventListener('click', () => {
    if (outroVideo.paused) outroVideo.play().catch(() => {}); else outroVideo.pause();
    ctlShow(); ctlRefresh();
});
ctlMute.addEventListener('click', () => {
    outroVideo.muted = !outroVideo.muted;
    outroSoundHint.style.opacity = 0;
    ctlShow(); ctlRefresh();
});
ctlSkip.addEventListener('click', () => { outroVideo.pause(); finishOutro(); });

ctlSeek.addEventListener('input', () => {
    ctlDragging = true;
    const d = outroVideo.duration;
    if (isFinite(d) && d > 0) outroVideo.currentTime = (ctlSeek.value / 1000) * d;
    ctlShow(); ctlRefresh();
});
['change', 'pointerup', 'touchend'].forEach(ev => ctlSeek.addEventListener(ev, () => { ctlDragging = false; }));

// Tocar o mover sobre el video muestra la barra (y si estaba mudo por el navegador, activa el sonido)
outroBox.addEventListener('pointermove', ctlShow);
outroBox.addEventListener('pointerdown', ctlShow);
outroVideo.addEventListener('click', () => { ctlRefresh(); });
['timeupdate', 'play', 'pause', 'volumechange', 'loadedmetadata'].forEach(ev => outroVideo.addEventListener(ev, ctlRefresh));

document.addEventListener('keydown', (e) => {
    if (outroState !== 'play') return;
    if (e.code === 'Space') { e.preventDefault(); ctlPlay.click(); }
    else if (e.code === 'ArrowRight') { e.preventDefault(); ctlSeekBy(5); }
    else if (e.code === 'ArrowLeft') { e.preventDefault(); ctlSeekBy(-5); }
});

// Esconder sola la barra si no se toca (y dejarla fija si el video está en pausa)
setInterval(() => {
    if (outroState !== 'play') { if (outroCtl.style.opacity !== '0') ctlHide(); return; }
    if (outroCtl.style.opacity === '0' && !outroVideo.paused && ctlShownAt === 0) return;
    if (!outroVideo.paused && !ctlDragging && performance.now() - ctlShownAt > CTL_HIDE_MS) ctlHide();
}, 400);