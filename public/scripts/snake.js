// snake.js — Define la serpiente del jugador, sus coordenadas, puntaje y nivel
class Snake {
    // Constructor de la serpiente con posición inicial, número de jugador y color
    constructor(playerNumber, startX, startY, color) {
        this.playerNumber = playerNumber;
        this.startX = startX;
        this.startY = startY;
        this.color = color;
        this.name = playerNumber === 1 ? "Italia" : "Argentina";
        this.direction = "RIGHT";
        this.eatingTimer = 0;
        this.reset();
    }

    // Reinicia las coordenadas del cuerpo, puntaje, nivel y estado de la serpiente
    reset() {
        this.body = [
            { x: this.startX, y: this.startY },
            { x: this.startX - 1, y: this.startY },
            { x: this.startX - 2, y: this.startY },
        ];
        this.oldBody = this.body.map(segment => ({ ...segment })); // Guarda una copia inicial para la animación suave
        this.score = 0;
        this.levelIndex = 0;
        this.alive = true;
        this.direction = "RIGHT";
        this.eatingTimer = 0;
    }

    // Mueve la serpiente hacia la dirección indicada y resguarda el cuerpo previo para interpolar
    move(direction, shouldGrow) {
        this.oldBody = this.body.map(segment => ({ ...segment })); // Guarda la posición del tick anterior
        this.direction = direction;
        const head = { ...this.body[0] };

        if (direction === "UP") head.y--;
        if (direction === "DOWN") head.y++;
        if (direction === "LEFT") head.x--;
        if (direction === "RIGHT") head.x++;

        this.body.unshift(head);
        if (!shouldGrow) {
            this.body.pop();
        }
    }

    // Incrementa la puntuación acumulada de la serpiente
    growAndScore(points) {
        this.score += points;
    }

    // Obtiene el nivel actual del juego correspondiente al índice actual
    getCurrentLevel() {
        return SNAKE_LEVELS[this.levelIndex];
    }

    // Sube de nivel automáticamente a la serpiente si alcanza el puntaje requerido
    levelUpIfNeeded() {
        const nextLevelIndex = Math.floor(this.score / 50);
        if (nextLevelIndex > this.levelIndex && nextLevelIndex < SNAKE_LEVELS.length) {
            this.levelIndex = nextLevelIndex;
            return true;
        }
        return false;
    }
}