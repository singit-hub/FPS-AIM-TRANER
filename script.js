// 게임 상태 관리
const gameState = {
    isPlaying: false,
    gameMode: 'classic',
    difficulty: 'normal',
    score: 0,
    hits: 0,
    misses: 0,
    totalClicks: 0,
    reactionTimes: [],
    targetSpawnTime: 0,
    timeLeft: 30,
    targets: [],
    timerInterval: null,
    spawnInterval: null
};

// 난이도 설정
const difficultySettings = {
    easy: {
        targetSize: { min: 60, max: 80 },
        spawnRate: { min: 1000, max: 1500 },
        targetLifetime: 3000,
        maxTargets: 3,
        moveSpeed: 3000
    },
    normal: {
        targetSize: { min: 45, max: 65 },
        spawnRate: { min: 700, max: 1200 },
        targetLifetime: 2000,
        maxTargets: 4,
        moveSpeed: 2000
    },
    hard: {
        targetSize: { min: 30, max: 50 },
        spawnRate: { min: 500, max: 900 },
        targetLifetime: 1500,
        maxTargets: 5,
        moveSpeed: 1500
    },
    extreme: {
        targetSize: { min: 20, max: 35 },
        spawnRate: { min: 300, max: 600 },
        targetLifetime: 1000,
        maxTargets: 7,
        moveSpeed: 1000
    }
};

// 게임 모드 설정
const gameModeSettings = {
    classic: {
        duration: 30,
        description: '30초 동안 최대한 많은 타겟을 맞추세요'
    },
    precision: {
        duration: 30,
        sizeMultiplier: 0.6,
        description: '작은 타겟을 정확하게 맞추세요'
    },
    speed: {
        duration: 20,
        spawnMultiplier: 0.5,
        lifetimeMultiplier: 0.6,
        description: '빠르게 나타나는 타겟을 맞추세요'
    },
    tracking: {
        duration: 30,
        movingTargets: true,
        description: '움직이는 타겟을 추적하세요'
    }
};

// DOM 요소
const elements = {
    settings: document.getElementById('settings'),
    gameMode: document.getElementById('gameMode'),
    difficulty: document.getElementById('difficulty'),
    startBtn: document.getElementById('startBtn'),
    gameInfo: document.getElementById('gameInfo'),
    gameArea: document.getElementById('gameArea'),
    results: document.getElementById('results'),
    countdown: document.getElementById('countdown'),
    countdownNumber: document.getElementById('countdownNumber'),
    score: document.getElementById('score'),
    hits: document.getElementById('hits'),
    misses: document.getElementById('misses'),
    accuracy: document.getElementById('accuracy'),
    avgReaction: document.getElementById('avgReaction'),
    timer: document.getElementById('timer'),
    finalScore: document.getElementById('finalScore'),
    finalAccuracy: document.getElementById('finalAccuracy'),
    finalReaction: document.getElementById('finalReaction'),
    bestReaction: document.getElementById('bestReaction'),
    finalHits: document.getElementById('finalHits'),
    rank: document.getElementById('rank'),
    retryBtn: document.getElementById('retryBtn'),
    menuBtn: document.getElementById('menuBtn'),
    crosshair: document.querySelector('.crosshair')
};

// 이벤트 리스너 등록
function initEventListeners() {
    elements.startBtn.addEventListener('click', startCountdown);
    elements.retryBtn.addEventListener('click', startCountdown);
    elements.menuBtn.addEventListener('click', showMenu);
    elements.gameArea.addEventListener('click', handleGameAreaClick);
    elements.gameArea.addEventListener('mousemove', updateCrosshair);
    elements.gameArea.addEventListener('mouseenter', () => {
        elements.crosshair.style.display = 'block';
    });
    elements.gameArea.addEventListener('mouseleave', () => {
        elements.crosshair.style.display = 'none';
    });
}

// 십자선 업데이트
function updateCrosshair(e) {
    elements.crosshair.style.left = e.clientX + 'px';
    elements.crosshair.style.top = e.clientY + 'px';
}

// 카운트다운 시작
function startCountdown() {
    gameState.gameMode = elements.gameMode.value;
    gameState.difficulty = elements.difficulty.value;

    elements.settings.classList.add('hidden');
    elements.results.classList.add('hidden');
    elements.countdown.classList.remove('hidden');

    let count = 3;
    elements.countdownNumber.textContent = count;

    const countdownInterval = setInterval(() => {
        count--;
        if (count > 0) {
            elements.countdownNumber.textContent = count;
        } else if (count === 0) {
            elements.countdownNumber.textContent = 'GO!';
        } else {
            clearInterval(countdownInterval);
            elements.countdown.classList.add('hidden');
            startGame();
        }
    }, 1000);
}

// 게임 시작
function startGame() {
    resetGameState();

    elements.gameInfo.classList.remove('hidden');
    elements.gameArea.classList.remove('hidden');

    gameState.isPlaying = true;
    gameState.timeLeft = gameModeSettings[gameState.gameMode].duration;
    elements.timer.textContent = gameState.timeLeft;

    // 타이머 시작
    gameState.timerInterval = setInterval(updateTimer, 1000);

    // 타겟 스폰 시작
    spawnTarget();
    scheduleNextSpawn();
}

// 게임 상태 초기화
function resetGameState() {
    gameState.score = 0;
    gameState.hits = 0;
    gameState.misses = 0;
    gameState.totalClicks = 0;
    gameState.reactionTimes = [];
    gameState.targets = [];

    // 기존 타겟 제거
    const existingTargets = elements.gameArea.querySelectorAll('.target');
    existingTargets.forEach(t => t.remove());

    updateUI();
}

// 타이머 업데이트
function updateTimer() {
    gameState.timeLeft--;
    elements.timer.textContent = gameState.timeLeft;

    if (gameState.timeLeft <= 0) {
        endGame();
    }
}

// 다음 스폰 예약
function scheduleNextSpawn() {
    if (!gameState.isPlaying) return;

    const settings = difficultySettings[gameState.difficulty];
    let minRate = settings.spawnRate.min;
    let maxRate = settings.spawnRate.max;

    // 스피드 모드 적용
    if (gameState.gameMode === 'speed') {
        const multiplier = gameModeSettings.speed.spawnMultiplier;
        minRate *= multiplier;
        maxRate *= multiplier;
    }

    const delay = Math.random() * (maxRate - minRate) + minRate;

    gameState.spawnInterval = setTimeout(() => {
        spawnTarget();
        scheduleNextSpawn();
    }, delay);
}

// 타겟 생성
function spawnTarget() {
    if (!gameState.isPlaying) return;

    const settings = difficultySettings[gameState.difficulty];

    // 최대 타겟 수 확인
    if (gameState.targets.length >= settings.maxTargets) return;

    const gameAreaRect = elements.gameArea.getBoundingClientRect();

    // 타겟 크기 계산
    let size = Math.random() * (settings.targetSize.max - settings.targetSize.min) + settings.targetSize.min;

    // 정밀 모드 적용
    if (gameState.gameMode === 'precision') {
        size *= gameModeSettings.precision.sizeMultiplier;
    }

    // 위치 계산 (게임 영역 내부)
    const padding = size;
    const x = Math.random() * (gameAreaRect.width - size - padding * 2) + padding;
    const y = Math.random() * (gameAreaRect.height - size - padding * 2) + padding;

    // 타겟 요소 생성
    const target = document.createElement('div');
    target.className = 'target';

    // 랜덤 색상
    const colors = ['red', 'blue', 'yellow'];
    target.classList.add(colors[Math.floor(Math.random() * colors.length)]);

    target.style.width = size + 'px';
    target.style.height = size + 'px';
    target.style.left = x + 'px';
    target.style.top = y + 'px';

    // 트래킹 모드 - 움직이는 타겟
    if (gameState.gameMode === 'tracking' || gameModeSettings[gameState.gameMode].movingTargets) {
        target.classList.add('moving');
        target.style.setProperty('--move-x', (Math.random() * 100 - 50) + 'px');
        target.style.setProperty('--move-y', (Math.random() * 60 - 30) + 'px');
        target.style.setProperty('--move-duration', settings.moveSpeed + 'ms');
    }

    // 타겟 데이터 저장
    const targetData = {
        element: target,
        spawnTime: Date.now(),
        size: size
    };

    target.addEventListener('click', (e) => handleTargetClick(e, targetData));

    elements.gameArea.appendChild(target);
    gameState.targets.push(targetData);

    // 타겟 수명 설정
    let lifetime = settings.targetLifetime;
    if (gameState.gameMode === 'speed') {
        lifetime *= gameModeSettings.speed.lifetimeMultiplier;
    }

    setTimeout(() => {
        if (gameState.targets.includes(targetData) && gameState.isPlaying) {
            removeTarget(targetData, false);
        }
    }, lifetime);
}

// 타겟 클릭 처리
function handleTargetClick(e, targetData) {
    e.stopPropagation();

    if (!gameState.isPlaying) return;

    // 반응 시간 계산
    const reactionTime = Date.now() - targetData.spawnTime;
    gameState.reactionTimes.push(reactionTime);

    // 점수 계산 (빠른 반응 = 높은 점수, 작은 타겟 = 높은 점수)
    const baseScore = 100;
    const timeBonus = Math.max(0, 500 - reactionTime) / 5;
    const sizeBonus = Math.max(0, (60 - targetData.size) * 2);
    const totalScore = Math.round(baseScore + timeBonus + sizeBonus);

    gameState.score += totalScore;
    gameState.hits++;
    gameState.totalClicks++;

    // 히트 이펙트
    createHitEffect(e.clientX, e.clientY);
    showScorePopup(e.clientX, e.clientY, '+' + totalScore, true);

    removeTarget(targetData, true);
    updateUI();
}

// 게임 영역 클릭 (미스)
function handleGameAreaClick(e) {
    if (!gameState.isPlaying) return;
    if (e.target.classList.contains('target')) return;

    gameState.misses++;
    gameState.totalClicks++;
    gameState.score = Math.max(0, gameState.score - 25);

    // 미스 이펙트
    const rect = elements.gameArea.getBoundingClientRect();
    createMissEffect(e.clientX - rect.left, e.clientY - rect.top);
    showScorePopup(e.clientX, e.clientY, '-25', false);

    updateUI();
}

// 타겟 제거
function removeTarget(targetData, wasHit) {
    const index = gameState.targets.indexOf(targetData);
    if (index > -1) {
        gameState.targets.splice(index, 1);
    }

    if (wasHit) {
        targetData.element.classList.add('hit');
        setTimeout(() => {
            targetData.element.remove();
        }, 200);
    } else {
        // 시간 초과로 사라진 경우
        gameState.misses++;
        targetData.element.style.opacity = '0';
        setTimeout(() => {
            targetData.element.remove();
        }, 200);
        updateUI();
    }
}

// 히트 이펙트 생성
function createHitEffect(x, y) {
    const effect = document.createElement('div');
    effect.className = 'hit-effect';
    effect.style.left = x + 'px';
    effect.style.top = y + 'px';
    document.body.appendChild(effect);

    setTimeout(() => effect.remove(), 400);
}

// 미스 이펙트 생성
function createMissEffect(x, y) {
    const effect = document.createElement('div');
    effect.className = 'miss-effect';
    effect.style.left = x + 'px';
    effect.style.top = y + 'px';
    elements.gameArea.appendChild(effect);

    setTimeout(() => effect.remove(), 500);
}

// 점수 팝업 표시
function showScorePopup(x, y, text, isPositive) {
    const popup = document.createElement('div');
    popup.className = 'score-popup ' + (isPositive ? 'positive' : 'negative');
    popup.textContent = text;
    popup.style.left = x + 'px';
    popup.style.top = y + 'px';
    document.body.appendChild(popup);

    setTimeout(() => popup.remove(), 800);
}

// UI 업데이트
function updateUI() {
    elements.score.textContent = gameState.score;
    elements.hits.textContent = gameState.hits;
    elements.misses.textContent = gameState.misses;

    // 정확도 계산
    const accuracy = gameState.totalClicks > 0
        ? Math.round((gameState.hits / gameState.totalClicks) * 100)
        : 0;
    elements.accuracy.textContent = accuracy + '%';

    // 평균 반응 시간 계산
    const avgReaction = gameState.reactionTimes.length > 0
        ? Math.round(gameState.reactionTimes.reduce((a, b) => a + b, 0) / gameState.reactionTimes.length)
        : 0;
    elements.avgReaction.textContent = avgReaction + 'ms';
}

// 게임 종료
function endGame() {
    gameState.isPlaying = false;

    clearInterval(gameState.timerInterval);
    clearTimeout(gameState.spawnInterval);

    // 남은 타겟 제거
    gameState.targets.forEach(t => t.element.remove());
    gameState.targets = [];

    elements.gameInfo.classList.add('hidden');
    elements.gameArea.classList.add('hidden');

    showResults();
}

// 결과 표시
function showResults() {
    const accuracy = gameState.totalClicks > 0
        ? Math.round((gameState.hits / gameState.totalClicks) * 100)
        : 0;

    const avgReaction = gameState.reactionTimes.length > 0
        ? Math.round(gameState.reactionTimes.reduce((a, b) => a + b, 0) / gameState.reactionTimes.length)
        : 0;

    const bestReaction = gameState.reactionTimes.length > 0
        ? Math.min(...gameState.reactionTimes)
        : 0;

    // 등급 계산
    const rank = calculateRank(gameState.score, accuracy, avgReaction);

    elements.finalScore.textContent = gameState.score;
    elements.finalAccuracy.textContent = accuracy + '%';
    elements.finalReaction.textContent = avgReaction + 'ms';
    elements.bestReaction.textContent = bestReaction + 'ms';
    elements.finalHits.textContent = `${gameState.hits} / ${gameState.totalClicks}`;

    elements.rank.textContent = rank;
    elements.rank.className = 'result-value rank rank-' + rank.toLowerCase();

    elements.results.classList.remove('hidden');
}

// 등급 계산
function calculateRank(score, accuracy, avgReaction) {
    // 종합 점수 계산
    let totalPoints = 0;

    // 점수 기반 (최대 40점)
    totalPoints += Math.min(40, score / 50);

    // 정확도 기반 (최대 30점)
    totalPoints += accuracy * 0.3;

    // 반응 속도 기반 (최대 30점)
    if (avgReaction > 0) {
        totalPoints += Math.max(0, 30 - (avgReaction - 200) / 20);
    }

    // 난이도 보너스
    const difficultyBonus = {
        easy: 0,
        normal: 5,
        hard: 10,
        extreme: 20
    };
    totalPoints += difficultyBonus[gameState.difficulty] || 0;

    // 등급 결정
    if (totalPoints >= 90) return 'SS';
    if (totalPoints >= 75) return 'S';
    if (totalPoints >= 60) return 'A';
    if (totalPoints >= 45) return 'B';
    if (totalPoints >= 30) return 'C';
    return 'D';
}

// 메뉴 표시
function showMenu() {
    elements.results.classList.add('hidden');
    elements.settings.classList.remove('hidden');
}

// 초기화
document.addEventListener('DOMContentLoaded', initEventListeners);
