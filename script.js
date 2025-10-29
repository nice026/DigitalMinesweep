// 游戏配置
const DIFFICULTY = {
    easy: { rows: 9, cols: 9, mines: 10 },
    medium: { rows: 16, cols: 16, mines: 40 },
    hard: { rows: 16, cols: 30, mines: 99 }
};

// 游戏状态
let gameState = {
    difficulty: 'medium',
    rows: 16,
    cols: 16,
    mines: 40,
    board: [],
    revealed: [],
    flagged: [],
    gameOver: false,
    gameWon: false,
    firstClick: true,
    mineCount: 40,
    timer: 0,
    timerInterval: null
};

// 最佳成绩
let bestScores = {
    easy: localStorage.getItem('minesweeper_best_easy') || null,
    medium: localStorage.getItem('minesweeper_best_medium') || null,
    hard: localStorage.getItem('minesweeper_best_hard') || null
};

// DOM元素
const gameBoard = document.getElementById('game-board');
const mineCountElement = document.getElementById('mine-count');
const timeElement = document.getElementById('time');
const gameStatusElement = document.getElementById('game-status');
const difficultySelect = document.getElementById('difficulty');
const newGameButton = document.getElementById('new-game');

// 初始化游戏
function initGame() {
    // 获取当前难度设置
    const difficulty = DIFFICULTY[gameState.difficulty];
    gameState.rows = difficulty.rows;
    gameState.cols = difficulty.cols;
    gameState.mines = difficulty.mines;
    gameState.mineCount = difficulty.mines;
    
    // 重置游戏状态
    gameState.board = [];
    gameState.revealed = [];
    gameState.flagged = [];
    gameState.gameOver = false;
    gameState.gameWon = false;
    gameState.firstClick = true;
    gameState.timer = 0;
    
    // 清除计时器
    if (gameState.timerInterval) {
        clearInterval(gameState.timerInterval);
        gameState.timerInterval = null;
    }
    
    // 初始化游戏板
    initBoard();
    
    // 更新UI
    updateUI();
    
    // 渲染游戏板
    renderBoard();
}

// 初始化游戏板
function initBoard() {
    // 创建空的游戏板
    for (let i = 0; i < gameState.rows; i++) {
        gameState.board[i] = [];
        gameState.revealed[i] = [];
        gameState.flagged[i] = [];
        
        for (let j = 0; j < gameState.cols; j++) {
            gameState.board[i][j] = 0; // 0表示没有雷
            gameState.revealed[i][j] = false;
            gameState.flagged[i][j] = false;
        }
    }
}

// 放置地雷
function placeMines(excludeRow, excludeCol) {
    let minesPlaced = 0;
    
    while (minesPlaced < gameState.mines) {
        const row = Math.floor(Math.random() * gameState.rows);
        const col = Math.floor(Math.random() * gameState.cols);
        
        // 确保不在第一次点击的位置及其周围放置地雷
        const isNearFirstClick = Math.abs(row - excludeRow) <= 1 && Math.abs(col - excludeCol) <= 1;
        
        // 如果该位置没有地雷且不在第一次点击的位置周围
        if (gameState.board[row][col] !== -1 && !isNearFirstClick) {
            gameState.board[row][col] = -1; // -1表示地雷
            minesPlaced++;
            
            // 更新周围格子的数字
            for (let i = -1; i <= 1; i++) {
                for (let j = -1; j <= 1; j++) {
                    const newRow = row + i;
                    const newCol = col + j;
                    
                    // 检查是否在游戏板范围内
                    if (newRow >= 0 && newRow < gameState.rows && 
                        newCol >= 0 && newCol < gameState.cols && 
                        gameState.board[newRow][newCol] !== -1) {
                        gameState.board[newRow][newCol]++;
                    }
                }
            }
        }
    }
}

// 渲染游戏板
function renderBoard() {
    // 清空游戏板
    gameBoard.innerHTML = '';
    
    // 创建游戏网格
    const gridElement = document.createElement('div');
    gridElement.className = 'mine-grid';
    gridElement.style.gridTemplateColumns = `repeat(${gameState.cols}, 30px)`;
    
    // 创建格子
    for (let i = 0; i < gameState.rows; i++) {
        for (let j = 0; j < gameState.cols; j++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.row = i;
            cell.dataset.col = j;
            
            // 添加点击事件
            cell.addEventListener('click', handleCellClick);
            cell.addEventListener('contextmenu', handleRightClick);
            
            // 更新格子状态
            updateCell(cell, i, j);
            
            gridElement.appendChild(cell);
        }
    }
    
    gameBoard.appendChild(gridElement);
}

// 更新格子状态
function updateCell(cell, row, col) {
    // 重置类名
    cell.className = 'cell';
    cell.textContent = '';
    
    // 如果格子已被揭开
    if (gameState.revealed[row][col]) {
        cell.classList.add('revealed');
        
        // 如果是地雷
        if (gameState.board[row][col] === -1) {
            cell.classList.add('mine');
        } 
        // 如果是数字
        else if (gameState.board[row][col] > 0) {
            cell.textContent = gameState.board[row][col];
            cell.classList.add(`number-${gameState.board[row][col]}`);
        }
    } 
    // 如果格子被标记
    else if (gameState.flagged[row][col]) {
        cell.classList.add('flagged');
    }
}

// 处理格子点击
function handleCellClick(event) {
    if (gameState.gameOver || gameState.gameWon) return;
    
    const row = parseInt(event.target.dataset.row);
    const col = parseInt(event.target.dataset.col);
    
    // 如果格子已被揭开或被标记，则不处理
    if (gameState.revealed[row][col] || gameState.flagged[row][col]) return;
    
    // 第一次点击
    if (gameState.firstClick) {
        gameState.firstClick = false;
        placeMines(row, col);
        startTimer();
        updateGameStatus('playing');
    }
    
    // 揭开格子
    revealCell(row, col);
    
    // 检查游戏是否结束
    checkGameEnd();
    
    // 更新UI
    updateUI();
    renderBoard();
    
    // 添加点击动画效果
    event.target.style.transform = 'scale(0.95)';
    setTimeout(() => {
        event.target.style.transform = '';
    }, 100);
}

// 处理右键点击（标记）
function handleRightClick(event) {
    event.preventDefault();
    
    if (gameState.gameOver || gameState.gameWon) return;
    
    const row = parseInt(event.target.dataset.row);
    const col = parseInt(event.target.dataset.col);
    
    // 如果格子已被揭开，则不处理
    if (gameState.revealed[row][col]) return;
    
    // 切换标记状态
    gameState.flagged[row][col] = !gameState.flagged[row][col];
    
    // 更新剩余雷数
    if (gameState.flagged[row][col]) {
        gameState.mineCount--;
    } else {
        gameState.mineCount++;
    }
    
    // 更新UI
    updateUI();
    renderBoard();
}

// 揭开格子
function revealCell(row, col) {
    // 检查是否在游戏板范围内
    if (row < 0 || row >= gameState.rows || col < 0 || col >= gameState.cols) return;
    
    // 如果格子已被揭开或被标记，则不处理
    if (gameState.revealed[row][col] || gameState.flagged[row][col]) return;
    
    // 揭开格子
    gameState.revealed[row][col] = true;
    
    // 如果是地雷，游戏结束
    if (gameState.board[row][col] === -1) {
        gameState.gameOver = true;
        revealAllMines();
        return;
    }
    
    // 如果是空格（周围没有地雷），则递归揭开周围的格子
    if (gameState.board[row][col] === 0) {
        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                revealCell(row + i, col + j);
            }
        }
    }
}

// 揭开所有地雷
function revealAllMines() {
    for (let i = 0; i < gameState.rows; i++) {
        for (let j = 0; j < gameState.cols; j++) {
            if (gameState.board[i][j] === -1) {
                gameState.revealed[i][j] = true;
            }
        }
    }
}

// 检查游戏是否结束
function checkGameEnd() {
    // 如果游戏已经结束，则不处理
    if (gameState.gameOver) return;
    
    let revealedCount = 0;
    let correctFlags = 0;
    
    // 统计已揭开的格子数和正确标记的地雷数
    for (let i = 0; i < gameState.rows; i++) {
        for (let j = 0; j < gameState.cols; j++) {
            if (gameState.revealed[i][j]) {
                revealedCount++;
            }
            
            if (gameState.flagged[i][j] && gameState.board[i][j] === -1) {
                correctFlags++;
            }
        }
    }
    
    // 检查是否获胜
    const totalCells = gameState.rows * gameState.cols;
    const nonMineCells = totalCells - gameState.mines;
    
    if (revealedCount === nonMineCells || correctFlags === gameState.mines) {
        gameState.gameWon = true;
        stopTimer();
        updateGameStatus('win');
        updateBestScore();
    }
}

// 更新最佳成绩
function updateBestScore() {
    const currentDifficulty = gameState.difficulty;
    const currentTime = gameState.timer;
    
    // 如果没有记录或者当前时间更短，则更新最佳成绩
    if (!bestScores[currentDifficulty] || currentTime < parseInt(bestScores[currentDifficulty])) {
        bestScores[currentDifficulty] = currentTime;
        localStorage.setItem(`minesweeper_best_${currentDifficulty}`, currentTime);
        showBestScoreNotification();
        updateBestScoreDisplay(); // 更新最佳成绩显示
    }
}

// 显示最佳成绩通知
function showBestScoreNotification() {
    const currentDifficulty = gameState.difficulty;
    const currentTime = gameState.timer;
    const difficultyName = {
        easy: '初级',
        medium: '中级',
        hard: '高级'
    };
    
    // 创建通知元素
    const notification = document.createElement('div');
    notification.className = 'best-score-notification';
    notification.textContent = `新纪录！${difficultyName[currentDifficulty]}难度最佳成绩：${currentTime}秒`;
    
    // 添加到页面
    document.body.appendChild(notification);
    
    // 3秒后移除通知
    setTimeout(() => {
        document.body.removeChild(notification);
    }, 3000);
}

// 开始计时
function startTimer() {
    gameState.timerInterval = setInterval(() => {
        gameState.timer++;
        updateUI();
    }, 1000);
}

// 停止计时
function stopTimer() {
    if (gameState.timerInterval) {
        clearInterval(gameState.timerInterval);
        gameState.timerInterval = null;
    }
}

// 更新UI
function updateUI() {
    // 更新剩余雷数
    mineCountElement.textContent = gameState.mineCount;
    
    // 更新计时器
    timeElement.textContent = String(gameState.timer).padStart(3, '0');
}

// 更新游戏状态显示
function updateGameStatus(status) {
    gameStatusElement.className = 'game-status';
    
    switch (status) {
        case 'playing':
            gameStatusElement.textContent = '游戏进行中';
            gameStatusElement.classList.add('playing');
            break;
        case 'win':
            gameStatusElement.textContent = '恭喜你赢了！';
            gameStatusElement.classList.add('win');
            break;
        case 'lose':
            gameStatusElement.textContent = '游戏结束！';
            gameStatusElement.classList.add('lose');
            break;
        default:
            gameStatusElement.textContent = '准备开始';
    }
}

// 事件监听器
difficultySelect.addEventListener('change', (e) => {
    gameState.difficulty = e.target.value;
    initGame();
});

newGameButton.addEventListener('click', () => {
    initGame();
});

// 键盘快捷键支持
document.addEventListener('keydown', (e) => {
    // F2 或 N: 新游戏
    if (e.key === 'F2' || (e.key === 'n' && !e.ctrlKey)) {
        e.preventDefault();
        initGame();
    }
    
    // 1-3: 切换难度
    if (e.key === '1') {
        difficultySelect.value = 'easy';
        gameState.difficulty = 'easy';
        initGame();
    } else if (e.key === '2') {
        difficultySelect.value = 'medium';
        gameState.difficulty = 'medium';
        initGame();
    } else if (e.key === '3') {
        difficultySelect.value = 'hard';
        gameState.difficulty = 'hard';
        initGame();
    }
});

// 添加最佳成绩显示
function updateBestScoreDisplay() {
    // 创建或更新最佳成绩显示区域
    let bestScoreContainer = document.getElementById('best-score-container');
    
    if (!bestScoreContainer) {
        bestScoreContainer = document.createElement('div');
        bestScoreContainer.id = 'best-score-container';
        bestScoreContainer.className = 'best-score-container';
        
        // 插入到游戏控制区域后面
        const gameControls = document.querySelector('.game-controls');
        gameControls.parentNode.insertBefore(bestScoreContainer, gameControls.nextSibling);
    }
    
    // 更新内容
    const difficultyName = {
        easy: '初级',
        medium: '中级',
        hard: '高级'
    };
    
    let html = '<h3>最佳成绩</h3>';
    for (const [level, name] of Object.entries(difficultyName)) {
        const score = bestScores[level];
        html += `<div class="best-score-item">
            <span>${name}:</span>
            <span>${score ? `${score}秒` : '无记录'}</span>
        </div>`;
    }
    
    bestScoreContainer.innerHTML = html;
}

// 初始化游戏
initGame();
updateBestScoreDisplay();