        const gameContainer = document.getElementById('game-container');
        const canvas = document.getElementById('game-canvas');
        const ctx = canvas.getContext('2d');
        const settingsToggle = document.getElementById('settings-toggle');
        const settingsPanel = document.getElementById('settings-panel');
        const modeOptions = document.querySelectorAll('.mode-option');
        const buyBtns = document.querySelectorAll('.buy-btn');
        const totalCoinsEl = document.getElementById('total-coins');

        let lanes = [];
        let player = {
            x: 0,
            y: 0,
            width: 36,
            height: 60,
            lane: 1,
            jumping: false,
            sliding: false,
            jumpHeight: 0,
            slideTime: 0,
            runFrame: 0,
            color: '#ff6b00',
            character: 'default' // default, lady, giant, superman
        };

        let obstacles = [];
        let coins = [];
        let score = 0;
        let currentCoins = 0;
        let totalCoins = parseInt(localStorage.getItem('totalCoins'), 10) || 0;
        let speed = 5;
        let gameRunning = true;
        let highScore = parseInt(localStorage.getItem('templeRunHighScore'), 10) || 0;

        let touchStartX = 0;
        let touchStartY = 0;

        function resizeCanvas() {
            canvas.width = gameContainer.clientWidth;
            canvas.height = gameContainer.clientHeight;
            updateLanes();
            player.x = lanes[player.lane];
            if (!player.y) player.y = canvas.height - 120;
        }

        function updateLanes() {
            const center = canvas.width / 2;
            lanes = [center - 96, center, center + 96];
        }

        function setGameBackground(page, game) {
            document.body.style.background = page;
            gameContainer.style.background = game;
        }

        function handleKeyDown(e) {
            if (!gameRunning) return;
            switch (e.key) {
                case 'ArrowLeft': changeLane(-1); break;
                case 'ArrowRight': changeLane(1); break;
                case 'ArrowUp': jump(); break;
                case 'ArrowDown': slide(); break;
            }
        }

        function handleTouchStart(e) {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }

        function handleTouchEnd(e) {
            if (!gameRunning) return;
            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;
            const deltaX = touchEndX - touchStartX;
            const deltaY = touchEndY - touchStartY;

            if (Math.abs(deltaX) > Math.abs(deltaY)) {
                if (deltaX > 50) changeLane(1);
                else if (deltaX < -50) changeLane(-1);
            } else {
                if (deltaY < -50) jump();
                else if (deltaY > 50) slide();
            }
        }

        function changeLane(direction) {
            player.lane = Math.max(0, Math.min(2, player.lane + direction));
            player.x = lanes[player.lane];
        }

        function jump() {
            if (!player.jumping && !player.sliding) {
                player.jumping = true;
                player.jumpHeight = 0;
            }
        }

        function slide() {
            if (!player.jumping && !player.sliding) {
                player.sliding = true;
                player.slideTime = 0;
            }
        }

        function generateObstacle() {
            const type = ['log', 'gap', 'wall'][Math.floor(Math.random() * 3)];
            const lane = Math.floor(Math.random() * 3);
            const obstacle = {
                x: lanes[lane],
                y: -70,
                width: type === 'gap' ? 88 : type === 'wall' ? 28 : 48,
                height: type === 'gap' ? 22 : type === 'wall' ? 84 : 36,
                type,
                lane
            };

            if (type === 'gap') obstacle.y = canvas.height - 22;
            obstacles.push(obstacle);
        }

        function generateCoin() {
            const lane = Math.floor(Math.random() * 3);
            coins.push({
                x: lanes[lane],
                y: -20,
                width: 20,
                height: 20,
                collected: false
            });
        }

        function update() {
            if (!gameRunning) return;
            player.runFrame += 0.16;

            if (player.jumping) {
                player.jumpHeight += 5;
                player.y = canvas.height - 120 - player.jumpHeight;
                if (player.jumpHeight >= 100) {
                    player.jumping = false;
                    player.y = canvas.height - 120;
                }
            }

            if (player.sliding) {
                player.slideTime += 1;
                if (player.slideTime >= 36) player.sliding = false;
            }

            obstacles.forEach(obstacle => obstacle.y += speed);
            coins.forEach(coin => coin.y += speed);
            obstacles = obstacles.filter(obstacle => obstacle.y < canvas.height + 100);
            coins = coins.filter(coin => coin.y < canvas.height + 50 && !coin.collected);

            if (Math.random() < 0.018) generateObstacle();
            if (Math.random() < 0.012) generateCoin();

            obstacles.forEach(obstacle => {
                if (checkCollision(player, obstacle)) {
                    gameOver();
                }
            });
            coins.forEach(coin => {
                if (!coin.collected && checkCollision(player, coin)) {
                    coin.collected = true;
                    currentCoins += 2;
                    totalCoins += 2;
                    localStorage.setItem('totalCoins', totalCoins);
                    updateCoins();
                }
            });

            speed += 0.0012;
            score += 1;
            updateScore();
        }

        function checkCollision(rect1, rect2) {
            const px = rect1.x - rect1.width / 2;
            const py = rect1.y + (player.sliding ? 18 : 0);
            const ph = player.sliding ? 34 : 58;
            return px < rect2.x + rect2.width &&
                   px + rect1.width > rect2.x &&
                   py < rect2.y + rect2.height &&
                   py + ph > rect2.y;
        }

        function updateScore() {
            document.getElementById('score').textContent = 'Score: ' + Math.floor(score);
        }

        function updateCoins() {
            document.getElementById('current-coins').textContent = 'Coins: ' + currentCoins;
            totalCoinsEl.textContent = 'Total Coins: ' + totalCoins;
        }

        function buyCharacter(char, price) {
            if (totalCoins >= price) {
                totalCoins -= price;
                localStorage.setItem('totalCoins', totalCoins);
                player.character = char;
                localStorage.setItem('currentCharacter', char);
                updateCoins();
                alert(`Purchased ${char} character!`);
            } else {
                alert('Not enough coins!');
            }
        }

        function gameOver() {
            gameRunning = false;
            if (score > highScore) {
                highScore = Math.floor(score);
                localStorage.setItem('templeRunHighScore', highScore);
            }
            document.getElementById('final-score').textContent = 'Score: ' + Math.floor(score);
            document.getElementById('high-score').textContent = 'High Score: ' + highScore;
            document.getElementById('game-over').style.display = 'block';
        }

        function restartGame() {
            player.lane = 1;
            player.x = lanes[player.lane];
            player.y = canvas.height - 120;
            player.jumping = false;
            player.sliding = false;
            player.jumpHeight = 0;
            player.slideTime = 0;
            obstacles = [];
            coins = [];
            score = 0;
            currentCoins = 0;
            speed = 5;
            gameRunning = true;
            document.getElementById('game-over').style.display = 'none';
            updateScore();
            updateCoins();
        }

        function drawGround() {
            ctx.save();
            ctx.fillStyle = '#7a562d';
            ctx.fillRect(0, canvas.height - 18, canvas.width, 18);
            ctx.fillStyle = 'rgba(255,255,255,0.08)';
            for (let i = 0; i < 16; i++) {
                ctx.fillRect(i * 40 + 14, canvas.height - 12, 22, 3);
            }
            ctx.restore();
        }

        function drawRunner() {
            const cx = player.x;
            const cy = player.y - (player.character === 'superman' ? 20 : 0); // Superman flies higher
            const runCycle = Math.sin(player.runFrame) * 12;
            const armOffset = Math.sin(player.runFrame * 1.2);
            const legOffset = Math.cos(player.runFrame * 1.2);

            ctx.save();
            ctx.translate(cx, cy);

            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.12)';
            ctx.beginPath();
            ctx.ellipse(0, player.height + 12, 24, 8, 0, 0, Math.PI * 2);
            ctx.fill();

            if (player.character === 'superman') {
                // Superman: flying with wings and swords
                ctx.fillStyle = '#ff0000';
                ctx.fillRect(-20, player.height - 40, 40, 30); // Body
                ctx.fillStyle = '#0000ff';
                ctx.fillRect(-18, player.height - 38, 36, 8); // Cape
                ctx.fillStyle = '#ffd700';
                ctx.fillRect(-15, player.height - 50, 30, 10); // Belt
                ctx.fillStyle = '#f7d6b1';
                ctx.beginPath();
                ctx.arc(0, player.height - 55, 8, 0, Math.PI * 2);
                ctx.fill(); // Head

                // Facial features
                ctx.fillStyle = '#000000';
                ctx.beginPath(); // Eyes
                ctx.arc(-3, player.height - 58, 1.5, 0, Math.PI * 2);
                ctx.arc(3, player.height - 58, 1.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#8B4513'; // Nose
                ctx.beginPath();
                ctx.arc(0, player.height - 55, 1, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#000000'; // Mouth
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(0, player.height - 52, 2, 0, Math.PI);
                ctx.stroke();
                ctx.fillStyle = '#f7d6b1'; // Ears
                ctx.beginPath();
                ctx.arc(-8, player.height - 55, 2, 0, Math.PI * 2);
                ctx.arc(8, player.height - 55, 2, 0, Math.PI * 2);
                ctx.fill();

                // Wings
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.ellipse(-30, player.height - 35, 15, 8, -0.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.beginPath();
                ctx.ellipse(30, player.height - 35, 15, 8, 0.5, 0, Math.PI * 2);
                ctx.fill();
                // Swords
                ctx.strokeStyle = '#c0c0c0';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.moveTo(-25, player.height - 20);
                ctx.lineTo(-35, player.height - 10);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(25, player.height - 20);
                ctx.lineTo(35, player.height - 10);
                ctx.stroke();
            } else if (player.character === 'lady') {
                // Lady: similar to default but with skirt
                const bodyColor = '#ff69b4';
                const skin = '#f7d6b1';

                ctx.strokeStyle = '#4d2a0b';
                ctx.lineWidth = 8;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(-8, player.height - 10);
                ctx.lineTo(-12 + legOffset * 3, player.height + 18);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(8, player.height - 10);
                ctx.lineTo(12 - legOffset * 3, player.height + 18);
                ctx.stroke();

                ctx.fillStyle = bodyColor;
                ctx.beginPath();
                ctx.ellipse(0, player.height - 32, 22, 32, 0, 0, Math.PI * 2);
                ctx.fill();
                // Skirt
                ctx.fillStyle = '#ff1493';
                ctx.beginPath();
                ctx.ellipse(0, player.height - 10, 24, 20, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = skin;
                ctx.beginPath();
                ctx.arc(0, -14, 12, 0, Math.PI * 2);
                ctx.fill();

                // Facial features for lady
                ctx.fillStyle = '#000000';
                ctx.beginPath(); // Eyes
                ctx.arc(-4, -17, 1.5, 0, Math.PI * 2);
                ctx.arc(4, -17, 1.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#8B4513'; // Nose
                ctx.beginPath();
                ctx.arc(0, -14, 1, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#FF1493'; // Mouth (pink lipstick)
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(0, -10, 3, 0, Math.PI);
                ctx.stroke();
                ctx.fillStyle = skin; // Ears
                ctx.beginPath();
                ctx.arc(-12, -14, 2.5, 0, Math.PI * 2);
                ctx.arc(12, -14, 2.5, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = '#3d1f06';
                ctx.lineWidth = 7;
                ctx.beginPath();
                ctx.moveTo(-14, player.height - 46);
                ctx.lineTo(-24 + armOffset * 8, player.height - 24);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(14, player.height - 46);
                ctx.lineTo(24 - armOffset * 8, player.height - 24);
                ctx.stroke();

                ctx.fillStyle = 'rgba(255,255,255,0.18)';
                ctx.beginPath();
                ctx.moveTo(-12, player.height - 48);
                ctx.quadraticCurveTo(0, player.height - 70, 12, player.height - 46);
                ctx.fill();
            } else if (player.character === 'giant') {
                // Giant: larger, green, with hammer
                const bodyColor = '#228b22';
                const skin = '#8fbc8f';

                ctx.strokeStyle = '#2f4f2f';
                ctx.lineWidth = 10;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(-10, player.height - 10);
                ctx.lineTo(-14 + legOffset * 4, player.height + 20);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(10, player.height - 10);
                ctx.lineTo(14 - legOffset * 4, player.height + 20);
                ctx.stroke();

                ctx.fillStyle = bodyColor;
                ctx.beginPath();
                ctx.ellipse(0, player.height - 35, 28, 40, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = skin;
                ctx.beginPath();
                ctx.arc(0, -18, 14, 0, Math.PI * 2);
                ctx.fill();

                // Facial features for giant
                ctx.fillStyle = '#000000';
                ctx.beginPath(); // Eyes
                ctx.arc(-5, -22, 2, 0, Math.PI * 2);
                ctx.arc(5, -22, 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#654321'; // Nose
                ctx.beginPath();
                ctx.arc(0, -18, 1.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#000000'; // Mouth
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, -12, 4, 0, Math.PI);
                ctx.stroke();
                ctx.fillStyle = skin; // Ears
                ctx.beginPath();
                ctx.arc(-14, -18, 3, 0, Math.PI * 2);
                ctx.arc(14, -18, 3, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = '#654321';
                ctx.lineWidth = 8;
                ctx.beginPath();
                ctx.moveTo(-18, player.height - 50);
                ctx.lineTo(-28 + armOffset * 10, player.height - 28);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(18, player.height - 50);
                ctx.lineTo(28 - armOffset * 10, player.height - 28);
                ctx.stroke();
                // Hammer
                ctx.fillStyle = '#8b4513';
                ctx.fillRect(-32 + armOffset * 10, player.height - 32, 8, 20);
                ctx.fillStyle = '#c0c0c0';
                ctx.fillRect(-34 + armOffset * 10, player.height - 34, 12, 4);
            } else {
                // Default runner
                const bodyColor = '#ff6b00';
                const skin = '#f7d6b1';

                ctx.strokeStyle = '#4d2a0b';
                ctx.lineWidth = 8;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(-8, player.height - 10);
                ctx.lineTo(-12 + legOffset * 3, player.height + 18);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(8, player.height - 10);
                ctx.lineTo(12 - legOffset * 3, player.height + 18);
                ctx.stroke();

                ctx.fillStyle = bodyColor;
                ctx.beginPath();
                ctx.ellipse(0, player.height - 32, 22, 32, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = skin;
                ctx.beginPath();
                ctx.arc(0, -14, 12, 0, Math.PI * 2);
                ctx.fill();

                // Facial features for default runner
                ctx.fillStyle = '#000000';
                ctx.beginPath(); // Eyes
                ctx.arc(-4, -17, 1.5, 0, Math.PI * 2);
                ctx.arc(4, -17, 1.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#8B4513'; // Nose
                ctx.beginPath();
                ctx.arc(0, -14, 1, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#000000'; // Mouth
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(0, -10, 2.5, 0, Math.PI);
                ctx.stroke();
                ctx.fillStyle = skin; // Ears
                ctx.beginPath();
                ctx.arc(-12, -14, 2, 0, Math.PI * 2);
                ctx.arc(12, -14, 2, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = '#3d1f06';
                ctx.lineWidth = 7;
                ctx.beginPath();
                ctx.moveTo(-14, player.height - 46);
                ctx.lineTo(-24 + armOffset * 8, player.height - 24);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(14, player.height - 46);
                ctx.lineTo(24 - armOffset * 8, player.height - 24);
                ctx.stroke();

                ctx.fillStyle = 'rgba(255,255,255,0.18)';
                ctx.beginPath();
                ctx.moveTo(-12, player.height - 48);
                ctx.quadraticCurveTo(0, player.height - 70, 12, player.height - 46);
                ctx.fill();
            }

            if (player.sliding && player.character !== 'superman') {
                ctx.fillStyle = player.character === 'lady' ? '#ff69b4' : player.character === 'giant' ? '#228b22' : '#ff6b00';
                ctx.fillRect(-24, player.height - 10, 48, 16);
                ctx.strokeStyle = '#4d2a0b';
                ctx.lineWidth = 6;
                ctx.beginPath();
                ctx.moveTo(-18, player.height + 2);
                ctx.lineTo(18, player.height + 2);
                ctx.stroke();
            }

            ctx.restore();
        }

        function drawObstacles() {
            obstacles.forEach(obstacle => {
                if (obstacle.type === 'gap') {
                    ctx.fillStyle = 'rgba(10,10,30,0.88)';
                    ctx.fillRect(obstacle.x - obstacle.width / 2, obstacle.y, obstacle.width, obstacle.height);
                } else {
                    ctx.fillStyle = obstacle.type === 'wall' ? '#2e2a3c' : '#7b4c20';
                    ctx.fillRect(obstacle.x - obstacle.width / 2, obstacle.y, obstacle.width, obstacle.height);
                    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(obstacle.x - obstacle.width / 2, obstacle.y, obstacle.width, obstacle.height);
                }
            });
        }

        function drawCoins() {
            coins.forEach(coin => {
                if (!coin.collected) {
                    ctx.save();
                    ctx.translate(coin.x, coin.y + coin.height / 2);
                    ctx.fillStyle = '#ffd700';
                    ctx.beginPath();
                    ctx.arc(0, 0, 10, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = 'rgba(255,255,255,0.6)';
                    ctx.fillRect(-3, -10, 6, 20);
                    ctx.restore();
                }
            });
        }

        function draw() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            drawGround();
            ctx.strokeStyle = 'rgba(255,255,255,0.16)';
            ctx.lineWidth = 2;
            for (let i = 0; i < lanes.length; i++) {
                ctx.beginPath();
                ctx.moveTo(lanes[i] - 54, 0);
                ctx.lineTo(lanes[i] - 54, canvas.height);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(lanes[i] + 54, 0);
                ctx.lineTo(lanes[i] + 54, canvas.height);
                ctx.stroke();
            }
            drawObstacles();
            drawCoins();
            drawRunner();
        }

        function gameLoop() {
            update();
            draw();
            requestAnimationFrame(gameLoop);
        }

        window.addEventListener('resize', resizeCanvas);
        document.addEventListener('keydown', handleKeyDown);
        canvas.addEventListener('touchstart', handleTouchStart, { passive: true });
        canvas.addEventListener('touchend', handleTouchEnd, { passive: true });
        settingsToggle.addEventListener('click', () => settingsPanel.classList.toggle('open'));
        modeOptions.forEach(option => {
            option.addEventListener('click', () => setGameBackground(option.dataset.page, option.dataset.game));
        });
        buyBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const char = btn.dataset.char;
                const price = parseInt(btn.dataset.price, 10);
                buyCharacter(char, price);
            });
        });
        document.getElementById('restart-btn').addEventListener('click', restartGame);

        resizeCanvas();
        player.x = lanes[player.lane];
        player.y = canvas.height - 120;
        player.character = localStorage.getItem('currentCharacter') || 'default';
        setGameBackground('linear-gradient(to bottom, #87CEEB, #98FB98)', '#f8f9fb');
        updateCoins();
        gameLoop();