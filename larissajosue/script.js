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