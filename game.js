class Game {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.screen = this.canvas.getContext("2d");
        this.gameSize = {
            x: this.canvas.width,
            y: this.canvas.height
        };

        // Элементы HTML
        this.gameOverOverlay = document.getElementById('gameOverOverlay');
        this.finalScoreElement = document.getElementById('finalScore');
        this.restartButton = document.getElementById('restartButton');

        // Добавляем загрузку спрайтов
        this.sprites = {};
        this.loadImageSprites();

        this.score = 0;
        this.isGameOver = false;

        this.player = new Player(this, this.gameSize);
        this.bodies = this.createInvaders().concat([this.player]);

        // Обработчик кнопки Restart
        this.restartButton.addEventListener("click", () => {
            this.restartGame();
        });

        // Обработчик клавиши R для рестарта
        window.addEventListener('keydown', (e) => {
            if (e.key === 'r' || e.key === 'R') {
                this.restartGame();
            }
        });

        this.gameLoop();
    }

    // Метод для загрузки спрайтов из изображений
    loadImageSprites() {
        this.sprites.player = new Image();
        this.sprites.player.src = 'player.png'; // ваш файл спрайта игрока

        this.sprites.invader = new Image();
        this.sprites.invader.src = 'player.png'; // ваш файл спрайта пришельца

        // Для пули не нужен спрайт
        this.sprites.bullet = null;
    }

    update() {
        if (this.isGameOver) return;

        let self = this;

        // Фильтруем тела, которые не сталкиваются ни с чем
        let notCollidingWithAnything = function(b1) {
            let collidingBodies = self.bodies.filter(function(b2) {
                return self.colliding(b1, b2);
            });

            collidingBodies.forEach(function(b2) {
                if ((b1 instanceof Bullet && b2 instanceof Invader) ||
                    (b2 instanceof Bullet && b1 instanceof Invader)) {
                    self.score += 100;
                }
            });

            return collidingBodies.length === 0;
        };
        this.bodies = this.bodies.filter(notCollidingWithAnything);

        // Удаляем тела, которые вышли за границы экрана
        this.bodies = this.bodies.filter(function(body) {
            return body.position.y >= -50 && body.position.y <= self.gameSize.y + 50;
        });

        // Обновляем все тела
        for (let i = 0; i < this.bodies.length; i++) {
            this.bodies[i].update();
        }

        // Проверяем столкновение игрока с врагами или пулями врагов
        for (let body of this.bodies) {
            const isHostile = (body instanceof Invader);
            const isEnemyBullet = (body instanceof Bullet && body.velocity.y > 0);
            if ((isHostile || isEnemyBullet) && this.colliding(body, this.player)) {
                this.gameOver();
                return;
            }
        }

        const invadersLeft = this.bodies.some(b => b instanceof Invader);
        if (!invadersLeft) {
            this.gameOver();
        }
    }

    draw() {
        this.clearCanvas();
        for (let i = 0; i < this.bodies.length; i++) {
            this.drawSprite(this.bodies[i]);
        }

        // Рисуем счет на Canvas (оставляем здесь для быстрого доступа)
        this.screen.fillStyle = "black";
        this.screen.font = "bold 20px Arial";
        this.screen.fillText("SCORE: " + this.score, 20, 30);
    }

    gameLoop() {
        this.update();
        this.draw();
        let self = this;
        requestAnimationFrame(function() {
            self.gameLoop();
        });
    }

    gameOver() {
        this.isGameOver = true;

        // Показываем HTML/CSS оверлей
        this.gameOverOverlay.classList.remove('hidden');
        this.finalScoreElement.textContent = this.score;
    }

    restartGame() {
        // Скрываем оверлей
        this.gameOverOverlay.classList.add('hidden');

        // Сбрасываем состояние игры
        this.score = 0;
        this.isGameOver = false;
        this.player = new Player(this, this.gameSize);
        this.bodies = this.createInvaders().concat([this.player]);
    }

    addBody(body) {
        this.bodies.push(body);
    }

    createInvaders() {
        let invaders = [];
        for (let i = 0; i < 24; i++) {
            let x = 30 + (i % 8) * 30;
            let y = 30 + (i % 3) * 30;
            invaders.push(new Invader(this, { x: x, y: y }));
        }
        return invaders;
    }

    colliding(b1, b2) {
        if (b1 === b2) return false;

        return !(b1.position.x + b1.size.width < b2.position.x ||
            b1.position.y + b1.size.height < b2.position.y ||
            b1.position.x > b2.position.x + b2.size.width ||
            b1.position.y > b2.position.y + b2.size.height);
    }

    invadersBelow(invader) {
        for (let i = 0; i < this.bodies.length; i++) {
            let body = this.bodies[i];
            if (body instanceof Invader &&
                body.position.y > invader.position.y &&
                Math.abs(body.position.x - invader.position.x) < invader.size.width) {
                return true;
            }
        }
        return false;
    }

    clearCanvas() {
        this.screen.clearRect(0, 0, this.gameSize.x, this.gameSize.y);
    }

    // Заменяем drawRect на drawSprite
    drawSprite(body) {
        let sprite;
        if (body instanceof Player) {
            sprite = this.sprites.player;
        } else if (body instanceof Invader) {
            sprite = this.sprites.invader;
        }

        // Рисуем пули геометрией
        if (body instanceof Bullet) {
            this.screen.fillStyle = body.velocity.y < 0 ? "blue" : "red";
            this.screen.fillRect(body.position.x, body.position.y, body.size.width, body.size.height);
            return;
        }

        if (sprite && sprite.complete && sprite.naturalWidth > 0) {
            // Для врагов применяем поворот на 180 градусов
            if (body instanceof Invader) {
                this.screen.save();
                this.screen.translate(body.position.x + body.size.width/2, body.position.y + body.size.height/2);
                this.screen.rotate(Math.PI); // 180 градусов
                this.screen.drawImage(sprite, -body.size.width/2, -body.size.height/2, body.size.width, body.size.height);
                this.screen.restore();
            } else {
                // Для остальных объектов рисуем без поворота
                this.screen.drawImage(
                    sprite,
                    body.position.x,
                    body.position.y,
                    body.size.width,
                    body.size.height
                );
            }
        } else {
            this.screen.fillStyle = "black";
            this.screen.fillRect(body.position.x, body.position.y, body.size.width, body.size.height);
        }
    }
}

class Invader {
    constructor(game, position) {
        this.game = game;
        this.size = { width: 16, height: 16 };
        this.position = position;
        this.patrolX = 0;
        this.speedX = 1;
    }

    update() {
        if (this.patrolX < 0 || this.patrolX > 500) {
            this.speedX = -this.speedX;
        }

        this.position.x += this.speedX;
        this.patrolX += this.speedX;

        if (Math.random() < 0.02 && !this.game.invadersBelow(this)) {
            let bullet = new Bullet(
                {
                    x: this.position.x + this.size.width / 2 - 1.5,
                    y: this.position.y + this.size.height
                },
                { x: Math.random() - 0.5, y: 2 }
            );
            this.game.addBody(bullet);
        }
    }
}

class Player {
    constructor(game, gameSize) {
        this.game = game;
        this.bullets = 0;
        this.timer = 0;
        this.size = { width: 16, height: 16 };
        this.position = {
            x: gameSize.x / 2 - this.size.width / 2,
            y: gameSize.y - this.size.height - 20
        };
        this.keyboarder = new Keyboarder();
    }

    update() {
        if (this.game.isGameOver) return;

        if (this.keyboarder.isDown(this.keyboarder.KEYS.LEFT)) {
            this.position.x = Math.max(0, this.position.x - 2);
        }

        if (this.keyboarder.isDown(this.keyboarder.KEYS.RIGHT)) {
            this.position.x = Math.min(this.game.gameSize.x - this.size.width, this.position.x + 2);
        }

        if (this.keyboarder.isDown(this.keyboarder.KEYS.SPACE) && this.bullets < 5) {
            let bullet = new Bullet(
                {
                    x: this.position.x + this.size.width / 2 - 1.5,
                    y: this.position.y - 4
                },
                { x: 0, y: -6 }
            );
            this.game.addBody(bullet);
            this.bullets++;
        }

        this.timer++;
        if (this.timer % 12 === 0) {
            this.bullets = 0;
        }
    }
}

class Bullet {
    constructor(position, velocity) {
        this.size = { width: 3, height: 3 };
        this.position = position;
        this.velocity = velocity;
    }

    update() {
        this.position.x += this.velocity.x;
        this.position.y += this.velocity.y;
    }
}

class Keyboarder {
    constructor() {
        this.keyState = {};
        this.KEYS = {
            LEFT: 'ArrowLeft',
            RIGHT: 'ArrowRight',
            SPACE: ' '
        };

        let self = this;
        window.addEventListener('keydown', function(e) {
            self.keyState[e.key] = true;
        });

        window.addEventListener('keyup', function(e) {
            self.keyState[e.key] = false;
        });
    }

    isDown(key) {
        return this.keyState[key] === true;
    }
}

// Запуск игры после загрузки страницы
window.addEventListener('load', function() {
    new Game("screen");
});