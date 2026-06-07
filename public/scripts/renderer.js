// renderer.js — Dibuja el tablero, la comida y la serpiente con sprites e interpolación suave

class Renderer {
    // Inicializa el canvas, carga los assets y configura el resize reactivo
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");

        // --- FOOD ---
        this.foodImages = {
            pizza: this._loadImage("assets/sprites/pizza.svg"),
            mate:  this._loadImage("assets/sprites/mate.svg"),
        };

        // --- BODY SPRITES ---
        // "horizontal" = segmento moviéndose en eje X (se muestra tal cual)
        // "vertical"   = segmento moviéndose en eje Y (se rota 90°)
        // "curve-XX"   = curvas en 4 variantes (se rotan según necesidad)
        this.snakeBodies = {
            1: {
                horizontal: this._loadImage("assets/sprites/italia-horizontal.png"),
                vertical:   this._loadImage("assets/sprites/italia-horizontal.png"), // misma imagen, rotada
                curve:      this._loadImage("assets/sprites/curve-italia.png"),
            },
            2: {
                horizontal: this._loadImage("assets/sprites/argentina-horizontal.png"),
                vertical:   this._loadImage("assets/sprites/argentina-horizontal.png"),
                curve:      this._loadImage("assets/sprites/curve-argentina.png"),
            },
        };

        // --- HEAD SPRITES ---
        // Solo hay una imagen de cabeza por jugador; la rotamos según dirección
        this.snakeHeads = {
            1: this._loadImage("assets/sprites/head-italia.png"),
            2: this._loadImage("assets/sprites/head-argentina.png"),
        };

        // --- RESIZE ---
        this.dpr = window.devicePixelRatio || 1;
        this._setupResize();
        setTimeout(() => this.resize(), 50);
    }

    // Crea un Image() y le asigna un src de forma abreviada
    _loadImage(src) {
        const img = new Image();
        img.src = src;
        return img;
    }

    // Configura el listener de resize con debounce
    _setupResize() {
        let timer = null;
        window.addEventListener("resize", () => {
            clearTimeout(timer);
            timer = setTimeout(() => this.resize(), 80);
        });

        if (window.ResizeObserver && this.canvas.parentElement) {
            this._ro = new ResizeObserver(() => this.resize());
            this._ro.observe(this.canvas.parentElement);
        }
    }

    // Ajusta el canvas al tamaño real del wrapper respetando el devicePixelRatio
    resize() {
        const wrapper = this.canvas.parentElement;
        if (!wrapper) return;
        const rect = wrapper.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        this.dpr = window.devicePixelRatio || 1;

        this.canvas.style.width  = `${rect.width}px`;
        this.canvas.style.height = `${rect.height}px`;
        this.canvas.width  = Math.round(rect.width  * this.dpr);
        this.canvas.height = Math.round(rect.height * this.dpr);

        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.ctx.scale(this.dpr, this.dpr);
    }

    // Ancho lógico del canvas (sin DPR)
    get W() { return this.canvas.width  / this.dpr; }
    // Alto lógico del canvas (sin DPR)
    get H() { return this.canvas.height / this.dpr; }

    // Limpia el canvas completo
    clear() {
        this.ctx.clearRect(0, 0, this.W, this.H);
    }

    // Lee una variable CSS del documento raíz
    _cssVar(name) {
        return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    }

    // Devuelve el número de jugador de la serpiente
    _snakeId(snake) {
        return snake.playerNumber || snake.id || 1;
    }

    // Colores de fallback según el jugador
    _snakeColors(snake) {
        return this._snakeId(snake) === 1
            ? { main: "#009246", border: "#006b35", shadow: "rgba(0,80,30,0.3)"  }
            : { main: "#74acdf", border: "#2b6ca3", shadow: "rgba(0,70,120,0.3)" };
    }

    // ---------------------------------------------------------------
    // BOARD
    // ---------------------------------------------------------------

    // Dibuja el fondo del tablero con cuadrícula y bordes decorativos
    drawBoard(cols, rows) {
        const { W, H } = this;
        if (W === 0 || H === 0) return;

        const cw = W / cols;
        const ch = H / rows;

        // Fondo
        this.ctx.fillStyle = this._cssVar("--canvas-bg") || "#c8a96e";
        this.ctx.fillRect(0, 0, W, H);

        // Grilla
        this.ctx.save();
        this.ctx.strokeStyle = "rgba(90,50,20,0.18)";
        this.ctx.lineWidth = 1;
        for (let c = 0; c <= cols; c++) {
            this.ctx.beginPath();
            this.ctx.moveTo(c * cw, 0);
            this.ctx.lineTo(c * cw, H);
            this.ctx.stroke();
        }
        for (let r = 0; r <= rows; r++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, r * ch);
            this.ctx.lineTo(W, r * ch);
            this.ctx.stroke();
        }
        this.ctx.restore();

        // Borde exterior decorativo
        this.ctx.save();
        this.ctx.strokeStyle = "#6b3a1f";
        this.ctx.lineWidth = 8;
        this.ctx.strokeRect(4, 4, W - 8, H - 8);
        this.ctx.strokeStyle = "#8b5e2a";
        this.ctx.lineWidth = 3;
        this.ctx.strokeRect(12, 12, W - 24, H - 24);
        this.ctx.restore();
    }

    // ---------------------------------------------------------------
    // FOOD
    // ---------------------------------------------------------------

    // Dibuja el elemento de comida con halo y sprite (o fallback emoji)
    drawFood(food, cols, rows) {
        const { W, H } = this;
        if (!food || food.x === undefined || W === 0) return;

        const cw = W / cols;
        const ch = H / rows;
        const cx = food.x * cw + cw / 2;
        const cy = food.y * ch + ch / 2;
        const r  = Math.min(cw, ch) * 0.5;

        // Halo pulsante (no requiere estado, solo visual)
        this.ctx.save();
        this.ctx.fillStyle = "rgba(255,215,0,0.28)";
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, r, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.restore();

        const img  = this.foodImages[food.type || "pizza"];
        const size = Math.min(cw, ch) * 0.85;
        const ix   = food.x * cw + (cw - size) / 2;
        const iy   = food.y * ch + (ch - size) / 2;

        if (img && img.complete && img.naturalWidth > 0) {
            this.ctx.drawImage(img, ix, iy, size, size);
        } else {
            // Fallback emoji
            this.ctx.font = `${Math.floor(size * 0.9)}px serif`;
            this.ctx.textAlign    = "center";
            this.ctx.textBaseline = "middle";
            this.ctx.fillText(food.type === "pizza" ? "🍕" : "🧉", cx, cy);
        }
    }

    // ---------------------------------------------------------------
    // SNAKE — lógica de orientación
    // ---------------------------------------------------------------

    /**
     * Determina la rotación exacta en radianes para dibujar el segmento en `index`.
     *
     * Sistema de coordenadas del canvas: Y crece hacia ABAJO.
     *   - horizontal.png = serpiente moviéndose en eje X (izquierda↔derecha), SIN rotación.
     *   - Para vertical (eje Y), rotamos horizontal.png 90° (Math.PI/2).
     *
     * SUPOSICIÓN sobre curve.png en orientación 0:
     *   Conecta el lado DERECHO y el lado ABAJO → forma de esquina ┌
     *   Rotando ese sprite:
     *     0        → connectsRight + connectsDown  (┌)
     *     PI/2     → connectsLeft  + connectsDown  (┐)
     *     PI       → connectsLeft  + connectsUp    (┘)
     *    -PI/2     → connectsRight + connectsUp    (└)
     */
    _getSegmentInfo(snake, index) {
        const body = snake.body;
        const cur  = body[index];
        const prev = body[index - 1]; // más cerca de la cabeza
        const next = body[index + 1]; // más cerca de la cola

        // ── Segmento de cabeza (index 0): usar dirección actual
        if (index === 0) {
            const dir = snake.direction || "RIGHT";
            const isVert = (dir === "UP" || dir === "DOWN");
            return { type: "straight", rotation: isVert ? Math.PI / 2 : 0 };
        }

        // ── Cola (no hay next): orientar igual que el tramo anterior
        if (!next) {
            const isVert = prev && (prev.x === cur.x);
            return { type: "straight", rotation: isVert ? Math.PI / 2 : 0 };
        }

        // ── Tramo recto: ambos vecinos comparten columna (vertical) o fila (horizontal)
        if (prev.x === next.x) return { type: "straight", rotation: Math.PI / 2 }; // vertical
        if (prev.y === next.y) return { type: "straight", rotation: 0 };            // horizontal

        // ── Curva: vecinos en fila y columna distintas — detectar cuáles lados conecta
        const cLeft  = prev.x < cur.x || next.x < cur.x;
        const cRight = prev.x > cur.x || next.x > cur.x;
        const cUp    = prev.y < cur.y || next.y < cur.y;  // y menor = más arriba en pantalla
        const cDown  = prev.y > cur.y || next.y > cur.y;  // y mayor = más abajo en pantalla

        // Rotaciones — base curve.png = ┘ (conecta LEFT + UP) en rotation = 0
        //   ┘ rotado  90° CW  → └ (RIGHT + UP)
        //   ┘ rotado 180°     → ┌ (RIGHT + DOWN)
        //   ┘ rotado  90° CCW → ┐ (LEFT  + DOWN)
        let rotation = 0;
        if      (cLeft  && cUp)   rotation = 0;
        else if (cRight && cUp)   rotation = Math.PI / 2;
        else if (cRight && cDown) rotation = Math.PI;
        else if (cLeft  && cDown) rotation = -Math.PI / 2;

        return { type: "curve", rotation };
    }

    // ---------------------------------------------------------------
    // SNAKE — dibujo de segmentos con sprite
    // ---------------------------------------------------------------

    // Dibuja un segmento de cuerpo usando el sprite correcto y su rotación
    _drawSegmentSprite(snake, cx, cy, cw, ch, index) {
        const id   = this._snakeId(snake);
        const info = this._getSegmentInfo(snake, index);
        const imgs = this.snakeBodies[id];
        // "straight" usa el mismo sprite horizontal, rotado PI/2 para vertical
        // "curve"    usa el sprite de curva, rotado según la variante
        const img = info.type === "curve" ? imgs.curve : imgs.horizontal;

        if (!img || !img.complete || img.naturalWidth === 0) return false;

        // Tamaño ligeramente mayor a la celda para cubrir gaps
        const w = cw * 1.05;
        const h = ch * 1.05;

        this.ctx.save();
        this.ctx.translate(cx + cw / 2, cy + ch / 2);
        this.ctx.rotate(info.rotation);
        this.ctx.drawImage(img, -w / 2, -h / 2, w, h);
        this.ctx.restore();
        return true;
    }

    // Dibuja la cabeza usando el sprite único, rotado según la dirección actual
    _drawHeadSprite(snake, cx, cy, cw, ch) {
        const id  = this._snakeId(snake);
        const img = this.snakeHeads[id];

        if (!img || !img.complete || img.naturalWidth === 0) return false;

        // Dirección → ángulo de rotación
        // Se asume que head-italia.png y head-argentina.png miran hacia la DERECHA
        const dirRotation = {
            RIGHT: 0,
            DOWN:  Math.PI / 2,
            LEFT:  Math.PI,
            UP:   -Math.PI / 2,
        };
        const rotation = dirRotation[snake.direction || "RIGHT"] ?? 0;

        // Tamaño de la cabeza (un poco mayor para que destaque)
        const isEating = snake.eatingTimer && snake.eatingTimer > 0;
        const size = Math.min(cw, ch) * (isEating ? 1.5 : 1.3);

        this.ctx.save();
        this.ctx.shadowColor  = "rgba(0,0,0,0.35)";
        this.ctx.shadowBlur   = 6;
        this.ctx.shadowOffsetY = 2;
        this.ctx.translate(cx + cw / 2, cy + ch / 2);
        this.ctx.rotate(rotation);
        this.ctx.drawImage(img, -size / 2, -size / 2, size, size);
        this.ctx.restore();
        return true;
    }

    // ---------------------------------------------------------------
    // SNAKE — fallbacks primitivos (cuando los sprites no cargan)
    // ---------------------------------------------------------------

    // Rectángulo redondeado auxiliar
    _roundRect(x, y, w, h, r) {
        this.ctx.beginPath();
        this.ctx.moveTo(x + r, y);
        this.ctx.lineTo(x + w - r, y);
        this.ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        this.ctx.lineTo(x + w, y + h - r);
        this.ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        this.ctx.lineTo(x + r, y + h);
        this.ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        this.ctx.lineTo(x, y + r);
        this.ctx.quadraticCurveTo(x, y, x + r, y);
        this.ctx.closePath();
    }

    // Dibuja un segmento de cuerpo con primitivas (fallback sin sprite)
    _drawSegmentFallback(snake, x, y, cw, ch) {
        const c  = this._snakeColors(snake);
        const sw = cw * 0.82;
        const sh = ch * 0.82;
        const ix = x + (cw - sw) / 2;
        const iy = y + (ch - sh) / 2;
        const r  = Math.min(sw, sh) * 0.28;

        this.ctx.save();
        this._roundRect(ix, iy, sw, sh, r);
        this.ctx.fillStyle = c.main;
        this.ctx.fill();
        this.ctx.lineWidth = 1.5;
        this.ctx.strokeStyle = c.border;
        this.ctx.stroke();
        this.ctx.restore();
    }

    // Dibuja una cabeza con primitivas (fallback sin sprite)
    _drawHeadFallback(snake, x, y, cw, ch) {
        const c  = this._snakeColors(snake);
        const sw = cw * 0.9;
        const sh = ch * 0.9;
        const ix = x + (cw - sw) / 2;
        const iy = y + (ch - sh) / 2;
        const r  = Math.min(sw, sh) * 0.35;
        const es = Math.max(2, Math.min(cw, ch) * 0.11);

        this.ctx.save();
        this._roundRect(ix, iy, sw, sh, r);
        this.ctx.fillStyle = c.main;
        this.ctx.fill();
        this.ctx.lineWidth = 2;
        this.ctx.strokeStyle = c.border;
        this.ctx.stroke();

        // Ojos
        this.ctx.fillStyle = "#fff";
        this.ctx.beginPath();
        this.ctx.arc(x + cw * 0.35, y + ch * 0.38, es, 0, Math.PI * 2);
        this.ctx.arc(x + cw * 0.65, y + ch * 0.38, es, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.fillStyle = "#111";
        this.ctx.beginPath();
        this.ctx.arc(x + cw * 0.36, y + ch * 0.38, es * 0.5, 0, Math.PI * 2);
        this.ctx.arc(x + cw * 0.66, y + ch * 0.38, es * 0.5, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.restore();
    }

    // ---------------------------------------------------------------
    // SNAKE — dibujo completo con interpolación lineal (LERP)
    // ---------------------------------------------------------------

    /**
     * Dibuja la serpiente completa.
     * @param {Snake}  snake    — objeto serpiente activo
     * @param {number} cols     — columnas del tablero
     * @param {number} rows     — filas del tablero
     * @param {number} progress — valor 0→1, progreso de animación entre el tick anterior y el actual
     *
     * LERP: para cada segmento interpolamos entre su posición VIEJA (oldBody)
     * y su posición NUEVA (body), usando el factor `progress`.
     * Esto produce un deslizamiento suave entre casillas.
     */
    drawSnake(snake, cols, rows, progress = 0) {
        if (!snake || !snake.body) return;
        const { W, H } = this;
        if (W === 0 || H === 0) return;

        const cw = W / cols;
        const ch = H / rows;

        // Función LERP para una coordenada
        const lerp = (a, b, t) => a + (b - a) * t;

        // Dibujar de cola a cabeza (así la cabeza queda encima de todo)
        for (let i = snake.body.length - 1; i >= 0; i--) {
            const cur = snake.body[i];
            // Posición anterior del mismo segmento
            const old = (snake.oldBody && snake.oldBody[i]) ? snake.oldBody[i] : cur;

            // Posición interpolada en coordenadas de celda
            const px = lerp(old.x, cur.x, progress);
            const py = lerp(old.y, cur.y, progress);

            // Coordenadas en píxeles
            const sx = px * cw;
            const sy = py * ch;

            if (i === 0) {
                // ── CABEZA ──
                if (!this._drawHeadSprite(snake, sx, sy, cw, ch)) {
                    this._drawHeadFallback(snake, sx, sy, cw, ch);
                }
            } else {
                // ── CUERPO ──
                if (!this._drawSegmentSprite(snake, sx, sy, cw, ch, i)) {
                    this._drawSegmentFallback(snake, sx, sy, cw, ch);
                }
            }
        }
    }

    // ---------------------------------------------------------------
    // ENTRY POINT
    // ---------------------------------------------------------------

    // Renderiza una escena completa: tablero, comida y serpiente
    drawGame(snake, food, cols, rows, progress = 0) {
        if (!this.canvas || !this.ctx) return;
        if (this.W === 0 || this.H === 0) return;

        this.clear();
        this.drawBoard(cols, rows);
        this.drawFood(food, cols, rows);
        this.drawSnake(snake, cols, rows, progress);
    }
}