/**
 * GAME CONFIGURATION
 */
const FPS = 60;
const FRICTION = 0.7; 
const SHIP_SIZE = 30; 
const SHIP_THRUST = 5; 
const SHIP_TURN_SPEED = 360; 
const LASER_MAX = 10; 
const LASER_SPD = 500; 
const LASER_DIST = 0.6; 
const ASTEROID_NUM = 5; 
const ASTEROID_SIZE = 100; 
const ASTEROID_SPD = 50; 
const ASTEROID_VERT = 10; 

/** @type {HTMLCanvasElement} */
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score-val");
const livesEl = document.getElementById("lives-val");
const gameOverEl = document.getElementById("game-over");

let score, lives, ship, asteroids, lasers, gameRunning;

function init() {
    canvas.width = window.innerWidth * 0.8;
    canvas.height = window.innerHeight * 0.8;
    score = 0;
    lives = 3;
    gameRunning = true;
    gameOverEl.style.display = "none";
    
    ship = newShip();
    asteroids = [];
    createAsteroidBelt();
    lasers = [];
    
    updateUI();
}

function newShip() {
    return {
        x: canvas.width / 2,
        y: canvas.height / 2,
        r: SHIP_SIZE / 2,
        a: 90 / 180 * Math.PI, 
        rot: 0,
        thrusting: false,
        thrust: { x: 0, y: 0 },
        dead: false
    };
}

function createAsteroidBelt() {
    asteroids = [];
    for (let i = 0; i < ASTEROID_NUM; i++) {
        let x, y;
        do {
            x = Math.floor(Math.random() * canvas.width);
            y = Math.floor(Math.random() * canvas.height);
        } while (distBetweenPoints(ship.x, ship.y, x, y) < ASTEROID_SIZE * 2 + ship.r);
        asteroids.push(newAsteroid(x, y, Math.ceil(ASTEROID_SIZE / 2)));
    }
}

function newAsteroid(x, y, r) {
    let lvl = 1;
    if (r < ASTEROID_SIZE / 2) lvl = 2;
    if (r < ASTEROID_SIZE / 4) lvl = 3;

    let ast = {
        x: x,
        y: y,
        xv: Math.random() * ASTEROID_SPD / FPS * (Math.random() < 0.5 ? 1 : -1),
        yv: Math.random() * ASTEROID_SPD / FPS * (Math.random() < 0.5 ? 1 : -1),
        r: r,
        a: Math.random() * Math.PI * 2,
        vert: Math.floor(Math.random() * (ASTEROID_VERT + 1) + ASTEROID_VERT / 2),
        offs: [],
        level: lvl
    };
    for (let i = 0; i < ast.vert; i++) {
        ast.offs.push(Math.random() * 0.4 * 2 + 1 - 0.4);
    }
    return ast;
}

function distBetweenPoints(x1, y1, x2, y2) {
    return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
}

// Handle Input
document.addEventListener("keydown", keyDown);
document.addEventListener("keyup", keyUp);

function keyDown(ev) {
    if (!gameRunning) return;
    switch(ev.keyCode) {
        case 32: // Space
            shootLaser();
            break;
        case 37: // Left
        case 65: // A
            ship.rot = SHIP_TURN_SPEED / 180 * Math.PI / FPS;
            break;
        case 38: // Up
        case 87: // W
            ship.thrusting = true;
            break;
        case 39: // Right
        case 68: // D
            ship.rot = -SHIP_TURN_SPEED / 180 * Math.PI / FPS;
            break;
    }
}

function keyUp(ev) {
    if (!gameRunning) return;
    switch(ev.keyCode) {
        case 37: // Left
        case 65: // A
        case 39: // Right
        case 68: // D
            ship.rot = 0;
            break;
        case 38: // Up
        case 87: // W
            ship.thrusting = false;
            break;
    }
}

function shootLaser() {
    if (lasers.length < LASER_MAX) {
        lasers.push({
            x: ship.x + 4 / 3 * ship.r * Math.cos(ship.a),
            y: ship.y - 4 / 3 * ship.r * Math.sin(ship.a),
            xv: LASER_SPD * Math.cos(ship.a) / FPS,
            yv: -LASER_SPD * Math.sin(ship.a) / FPS,
            dist: 0
        });
    }
}

function destroyAsteroid(index) {
    let x = asteroids[index].x;
    let y = asteroids[index].y;
    let r = asteroids[index].r;

    if (r > ASTEROID_SIZE / 4) {
        asteroids.push(newAsteroid(x, y, Math.ceil(r / 2)));
        asteroids.push(newAsteroid(x, y, Math.ceil(r / 2)));
    }

    score += (r > ASTEROID_SIZE / 2) ? 20 : (r > ASTEROID_SIZE / 4) ? 50 : 100;
    asteroids.splice(index, 1);
    updateUI();

    if (asteroids.length === 0) {
        createAsteroidBelt();
    }
}

function updateUI() {
    scoreEl.innerText = score;
    livesEl.innerText = lives;
}

function resetGame() {
    init();
}

function gameUpdate() {
    if (!gameRunning) return;

    // Clear Screen
    ctx.fillStyle = "#050505";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Asteroids
    ctx.lineWidth = 2;
    asteroids.forEach((ast) => {
        ctx.strokeStyle = "#bc13fe";
        ctx.beginPath();
        ctx.moveTo(
            ast.x + ast.r * ast.offs[0] * Math.cos(ast.a),
            ast.y + ast.r * ast.offs[0] * Math.sin(ast.a)
        );
        for (let i = 1; i < ast.vert; i++) {
            ctx.lineTo(
                ast.x + ast.r * ast.offs[i] * Math.cos(ast.a + i * Math.PI * 2 / ast.vert),
                ast.y + ast.r * ast.offs[i] * Math.sin(ast.a + i * Math.PI * 2 / ast.vert)
            );
        }
        ctx.closePath();
        ctx.stroke();

        ast.x += ast.xv;
        ast.y += ast.yv;

        if (ast.x < 0 - ast.r) ast.x = canvas.width + ast.r;
        else if (ast.x > canvas.width + ast.r) ast.x = 0 - ast.r;
        if (ast.y < 0 - ast.r) ast.y = canvas.height + ast.r;
        else if (ast.y > canvas.height + ast.r) ast.y = 0 - ast.r;
    });

    // Thrust Ship
    if (ship.thrusting) {
        ship.thrust.x += SHIP_THRUST * Math.cos(ship.a) / FPS;
        ship.thrust.y -= SHIP_THRUST * Math.sin(ship.a) / FPS;

        ctx.fillStyle = "#ff00de";
        ctx.strokeStyle = "#00f2ff";
        ctx.beginPath();
        ctx.moveTo(
            ship.x - ship.r * (2/3 * Math.cos(ship.a) + 0.5 * Math.sin(ship.a)),
            ship.y + ship.r * (2/3 * Math.sin(ship.a) - 0.5 * Math.cos(ship.a))
        );
        ctx.lineTo(
            ship.x - ship.r * 5/3 * Math.cos(ship.a),
            ship.y + ship.r * 5/3 * Math.sin(ship.a)
        );
        ctx.lineTo(
            ship.x - ship.r * (2/3 * Math.cos(ship.a) - 0.5 * Math.sin(ship.a)),
            ship.y + ship.r * (2/3 * Math.sin(ship.a) + 0.5 * Math.cos(ship.a))
        );
        ctx.closePath();
        ctx.fill();
    } else {
        ship.thrust.x -= FRICTION * ship.thrust.x / FPS;
        ship.thrust.y -= FRICTION * ship.thrust.y / FPS;
    }

    // Draw Ship
    ctx.strokeStyle = "#00f2ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(
        ship.x + 4/3 * ship.r * Math.cos(ship.a),
        ship.y - 4/3 * ship.r * Math.sin(ship.a)
    );
    ctx.lineTo(
        ship.x - ship.r * (2/3 * Math.cos(ship.a) + Math.sin(ship.a)),
        ship.y + ship.r * (2/3 * Math.sin(ship.a) - Math.cos(ship.a))
    );
    ctx.lineTo(
        ship.x - ship.r * (2/3 * Math.cos(ship.a) - Math.sin(ship.a)),
        ship.y + ship.r * (2/3 * Math.sin(ship.a) + Math.cos(ship.a))
    );
    ctx.closePath();
    ctx.stroke();

    ship.a += ship.rot;
    ship.x += ship.thrust.x;
    ship.y += ship.thrust.y;

    if (ship.x < 0 - ship.r) ship.x = canvas.width + ship.r;
    else if (ship.x > canvas.width + ship.r) ship.x = 0 - ship.r;
    if (ship.y < 0 - ship.r) ship.y = canvas.height + ship.r;
    else if (ship.y > canvas.height + ship.r) ship.y = 0 - ship.r;

    // Draw Lasers
    for (let i = lasers.length - 1; i >= 0; i--) {
        let laser = lasers[i];
        ctx.fillStyle = "#ff00de";
        ctx.beginPath();
        ctx.arc(laser.x, laser.y, 2, 0, Math.PI * 2);
        ctx.fill();

        laser.x += laser.xv;
        laser.y += laser.yv;
        laser.dist += Math.sqrt(Math.pow(laser.xv, 2) + Math.pow(laser.yv, 2));

        if (laser.x < 0) laser.x = canvas.width;
        else if (laser.x > canvas.width) laser.x = 0;
        if (laser.y < 0) laser.y = canvas.height;
        else if (laser.y > canvas.height) laser.y = 0;

        if (laser.dist > LASER_DIST * canvas.width) {
            lasers.splice(i, 1);
        }
    }

    // Collision Detection
    for (let i = asteroids.length - 1; i >= 0; i--) {
        for (let j = lasers.length - 1; j >= 0; j--) {
            if (distBetweenPoints(asteroids[i].x, asteroids[i].y, lasers[j].x, lasers[j].y) < asteroids[i].r) {
                destroyAsteroid(i);
                lasers.splice(j, 1);
                break;
            }
        }
    }

    for (let i = 0; i < asteroids.length; i++) {
        if (distBetweenPoints(ship.x, ship.y, asteroids[i].x, asteroids[i].y) < ship.r + asteroids[i].r) {
            lives--;
            updateUI();
            if (lives <= 0) {
                gameRunning = false;
                gameOverEl.style.display = "block";
            } else {
                ship = newShip();
            }
            break;
        }
    }

    requestAnimationFrame(gameUpdate);
}

window.onload = () => {
    init();
    gameUpdate();
};

window.onresize = () => {
    canvas.width = window.innerWidth * 0.8;
    canvas.height = window.innerHeight * 0.8;
}