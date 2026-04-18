/* ==========================================================
   Safari Math Adventure
   Vanilla JS game logic — no build tools required.
   ========================================================== */

(() => {
    'use strict';

    /* ---------------------- CONSTANTS ---------------------- */

    const STORAGE_KEY = 'safari-math-save-v1';

    const ANIMALS = {
        giraffe:  '🦒',
        zebra:    '🦓',
        elephant: '🐘',
        monkey:   '🐵',
        hippo:    '🦛',
        rhino:    '🦏',
        lion:     '🦁',
        parrot:   '🦜',
        croc:     '🐊',
    };

    // Per-level config. Each level has a type that maps to a question generator.
    // Regular levels: 3 questions. Boss levels: 5 questions.
    const LEVELS = [
        { n: 1,  type: 'count',   range: [1, 3],  animals: ['giraffe'], label: 'Count' },
        { n: 2,  type: 'count',   range: [1, 5],  animals: ['zebra'],   label: 'Count' },
        { n: 3,  type: 'boss',    boss: 'elephant', modes: ['count'], countRange: [1, 5], label: 'Boss' },
        { n: 4,  type: 'count',   range: [1, 10], animals: ['monkey'],  label: 'Count' },
        { n: 5,  type: 'number',  range: [1, 5],                        label: 'Number' },
        { n: 6,  type: 'boss',    boss: 'hippo',    modes: ['count', 'number'], countRange: [1, 5], numRange: [1, 5], label: 'Boss' },
        { n: 7,  type: 'number',  range: [1, 10],                       label: 'Number' },
        { n: 8,  type: 'more',    range: [1, 10],                       label: 'More' },
        { n: 9,  type: 'boss',    boss: 'rhino',    modes: ['count', 'number', 'more'], countRange: [1, 10], numRange: [1, 10], moreRange: [1, 8], label: 'Boss' },
        { n: 10, type: 'add',     maxSum: 5,                            label: 'Add' },
        { n: 11, type: 'add',     maxSum: 10,                           label: 'Add' },
        { n: 12, type: 'boss',    boss: 'lion',     modes: ['count', 'number', 'more', 'add'], countRange: [1, 10], numRange: [1, 10], moreRange: [1, 9], maxSum: 10, label: 'Boss' },
    ];

    const BOSS_POSITIONS = new Set([3, 6, 9, 12]);

    // Hand-placed node positions along the trail (percent of map container).
    const NODE_POSITIONS = [
        { x:  6, y: 84 }, { x: 15, y: 76 }, { x: 24, y: 82 },  // 1 2 3(boss)
        { x: 33, y: 70 }, { x: 42, y: 64 }, { x: 51, y: 72 },  // 4 5 6(boss)
        { x: 60, y: 58 }, { x: 68, y: 50 }, { x: 76, y: 58 },  // 7 8 9(boss)
        { x: 83, y: 42 }, { x: 90, y: 32 }, { x: 95, y: 18 },  // 10 11 12(boss)
    ];

    /* ---------------------- STATE ---------------------- */

    const defaultSave = {
        highestLevel: 1,         // highest unlocked level (starts at 1)
        totalStars: 0,
        levelStars: {},          // { [levelN]: starCount }
        companions: [],          // ['elephant', 'hippo', ...]
        muted: false,
    };

    let save = loadSave();

    // In-play state
    let current = null;

    /* ---------------------- SAVE / LOAD ---------------------- */

    function loadSave() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return { ...defaultSave };
            const parsed = JSON.parse(raw);
            return { ...defaultSave, ...parsed };
        } catch {
            return { ...defaultSave };
        }
    }

    function persistSave() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
        } catch {}
    }

    /* ---------------------- AUDIO ---------------------- */

    const Audio = (() => {
        let ctx = null;
        let masterGain = null;
        let musicGain = null;
        let musicNodes = [];
        let musicPlaying = false;

        function ensureCtx() {
            if (ctx) return ctx;
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
            masterGain = ctx.createGain();
            masterGain.gain.value = save.muted ? 0 : 1;
            masterGain.connect(ctx.destination);
            musicGain = ctx.createGain();
            musicGain.gain.value = 0.08; // low volume bg
            musicGain.connect(masterGain);
            return ctx;
        }

        function beep({ freq = 600, dur = 0.12, type = 'sine', vol = 0.2, attack = 0.005, release = 0.08, freqEnd }) {
            if (!ensureCtx()) return;
            const t = ctx.currentTime;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, t);
            if (freqEnd != null) osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(vol, t + attack);
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur + release);
            osc.connect(g);
            g.connect(masterGain);
            osc.start(t);
            osc.stop(t + dur + release + 0.02);
        }

        function sequence(notes) {
            if (!ensureCtx()) return;
            let acc = 0;
            notes.forEach(n => {
                setTimeout(() => beep(n), acc * 1000);
                acc += n.gap ?? n.dur ?? 0.12;
            });
        }

        const api = {
            resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); },
            tap() { beep({ freq: 520, dur: 0.05, type: 'triangle', vol: 0.18 }); },
            correct() {
                sequence([
                    { freq: 660, dur: 0.09, type: 'triangle', vol: 0.22, gap: 0.08 },
                    { freq: 880, dur: 0.09, type: 'triangle', vol: 0.22, gap: 0.08 },
                    { freq: 1320, dur: 0.18, type: 'triangle', vol: 0.25, gap: 0.18 },
                ]);
            },
            wrong() {
                beep({ freq: 300, freqEnd: 180, dur: 0.18, type: 'sine', vol: 0.18 });
            },
            sparkle() {
                sequence([
                    { freq: 1200, dur: 0.05, type: 'sine', vol: 0.15, gap: 0.04 },
                    { freq: 1600, dur: 0.05, type: 'sine', vol: 0.15, gap: 0.04 },
                    { freq: 2000, dur: 0.08, type: 'sine', vol: 0.15, gap: 0.06 },
                ]);
            },
            levelComplete() {
                sequence([
                    { freq: 523, dur: 0.14, type: 'triangle', vol: 0.22, gap: 0.12 },
                    { freq: 659, dur: 0.14, type: 'triangle', vol: 0.22, gap: 0.12 },
                    { freq: 784, dur: 0.14, type: 'triangle', vol: 0.22, gap: 0.12 },
                    { freq: 1046, dur: 0.28, type: 'triangle', vol: 0.25, gap: 0.28 },
                ]);
            },
            bossDefeat() {
                sequence([
                    { freq: 392, dur: 0.16, type: 'square',   vol: 0.18, gap: 0.14 },
                    { freq: 523, dur: 0.16, type: 'triangle', vol: 0.22, gap: 0.14 },
                    { freq: 659, dur: 0.16, type: 'triangle', vol: 0.22, gap: 0.14 },
                    { freq: 784, dur: 0.16, type: 'triangle', vol: 0.22, gap: 0.14 },
                    { freq: 1046, dur: 0.4,  type: 'triangle', vol: 0.28, gap: 0.4 },
                ]);
            },
            startMusic() {
                if (!ensureCtx() || musicPlaying) return;
                musicPlaying = true;
                scheduleMusicLoop();
            },
            stopMusic() {
                musicPlaying = false;
                musicNodes.forEach(n => { try { n.stop(); } catch {} });
                musicNodes = [];
            },
            setMuted(m) {
                save.muted = m;
                persistSave();
                if (masterGain) masterGain.gain.value = m ? 0 : 1;
            },
        };

        function scheduleMusicLoop() {
            if (!musicPlaying || !ctx) return;
            // Simple bouncy safari melody (C major pentatonic).
            const melody = [
                523, 659, 784, 659, 523, 587, 659, 784,
                880, 784, 659, 587, 523, 659, 784, 1046,
            ];
            const noteDur = 0.32;
            const t0 = ctx.currentTime + 0.05;
            melody.forEach((freq, i) => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.value = freq;
                const t = t0 + i * noteDur;
                g.gain.setValueAtTime(0, t);
                g.gain.linearRampToValueAtTime(0.18, t + 0.02);
                g.gain.exponentialRampToValueAtTime(0.0001, t + noteDur * 0.9);
                osc.connect(g);
                g.connect(musicGain);
                osc.start(t);
                osc.stop(t + noteDur);
                musicNodes.push(osc);
            });
            const loopLen = melody.length * noteDur;
            setTimeout(() => {
                musicNodes = musicNodes.filter(n => n.context && n.context.currentTime < n.context.currentTime + 1);
                scheduleMusicLoop();
            }, loopLen * 1000);
        }

        return api;
    })();

    /* ---------------------- HELPERS ---------------------- */

    const $ = (id) => document.getElementById(id);

    function rand(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

    function showScreen(id) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        $(id).classList.add('active');
    }

    /* ---------------------- SCREEN: SPLASH ---------------------- */

    $('splash-play').addEventListener('click', () => {
        Audio.resume();
        Audio.tap();
        Audio.startMusic();
        renderHome();
        showScreen('screen-home');
    });

    /* ---------------------- SCREEN: HOME ---------------------- */

    function renderHome() {
        $('total-stars').textContent = save.totalStars;

        const nodesEl = $('level-nodes');
        nodesEl.innerHTML = '';

        LEVELS.forEach((lvl, idx) => {
            const pos = NODE_POSITIONS[idx];
            const node = document.createElement('div');
            node.className = 'level-node';
            const isBoss = lvl.type === 'boss';
            if (isBoss) node.classList.add('boss');
            const unlocked = lvl.n <= save.highestLevel;
            if (!unlocked) node.classList.add('locked');
            node.style.left = pos.x + '%';
            node.style.top  = pos.y + '%';

            const btn = document.createElement('button');
            btn.className = 'node-btn';
            btn.setAttribute('aria-label', `Level ${lvl.n}`);
            if (isBoss) {
                btn.textContent = ANIMALS[lvl.boss] || '👑';
                const crown = document.createElement('span');
                crown.className = 'node-crown';
                crown.textContent = '👑';
                node.appendChild(crown);
            } else if (!unlocked) {
                btn.textContent = '🔒';
            } else {
                btn.textContent = String(lvl.n);
            }

            btn.addEventListener('click', () => {
                if (!unlocked) { Audio.wrong(); return; }
                Audio.tap();
                startLevel(lvl.n);
            });

            node.appendChild(btn);

            const earned = save.levelStars[lvl.n] || 0;
            const maxStars = isBoss ? 5 : 3;
            const stars = document.createElement('div');
            stars.className = 'node-stars';
            stars.textContent = unlocked ? `⭐ ${earned}/${maxStars}` : '';
            node.appendChild(stars);

            nodesEl.appendChild(node);
        });

        // Companions row
        const compRow = $('companions-row');
        compRow.innerHTML = '';
        save.companions.forEach(c => {
            const span = document.createElement('span');
            span.className = 'companion';
            span.textContent = ANIMALS[c] || '✨';
            compRow.appendChild(span);
        });

        updateMuteButtons();
    }

    /* ---------------------- QUESTION GENERATORS ---------------------- */

    function buildQuestion_count(rangeMin, rangeMax, animalKey) {
        const correct = rand(rangeMin, rangeMax);
        const animalEmoji = ANIMALS[animalKey] || '🦒';
        const options = uniqueOptions(correct, rangeMin, rangeMax, 3);
        return {
            type: 'count',
            prompt: 'How many?',
            correct,
            options,
            render(stageEl) {
                stageEl.className = 'question-stage';
                for (let i = 0; i < correct; i++) {
                    const a = document.createElement('span');
                    a.className = 'stage-animal';
                    a.textContent = animalEmoji;
                    a.style.animationDelay = (i * 0.05) + 's';
                    stageEl.appendChild(a);
                }
            },
        };
    }

    function buildQuestion_number(rangeMin, rangeMax) {
        const correct = rand(rangeMin, rangeMax);
        const options = uniqueOptions(correct, rangeMin, rangeMax, 3);
        return {
            type: 'number',
            prompt: 'Tap the number',
            correct,
            options,
            render(stageEl) {
                stageEl.className = 'question-stage';
                const big = document.createElement('div');
                big.className = 'stage-big-number';
                big.textContent = String(correct);
                stageEl.appendChild(big);
            },
            // Override: answers are numbers to tap matching the shown number.
            // (Same structure — options include the correct target number.)
        };
    }

    function buildQuestion_more(rangeMin, rangeMax) {
        // Produce two different counts; ask which group has MORE.
        let a = rand(rangeMin, rangeMax);
        let b = rand(rangeMin, rangeMax);
        if (a === b) b = (b + 1 > rangeMax) ? b - 1 : b + 1;
        const animA = pick(Object.values(ANIMALS).filter(x => x !== ANIMALS.lion));
        let animB = pick(Object.values(ANIMALS).filter(x => x !== ANIMALS.lion));
        if (animB === animA) animB = ANIMALS.parrot;

        return {
            type: 'more',
            prompt: 'Which has more?',
            correctSide: a > b ? 'A' : 'B',
            render(stageEl, onTap) {
                stageEl.className = 'question-stage';
                const wrap = document.createElement('div');
                wrap.className = 'stage-groups-wrap';

                const groupA = makeGroup(animA, a, 'A', onTap);
                const groupB = makeGroup(animB, b, 'B', onTap);
                wrap.appendChild(groupA);
                wrap.appendChild(groupB);
                stageEl.appendChild(wrap);
            },
            usesTappableStage: true,
        };

        function makeGroup(emoji, count, side, onTap) {
            const g = document.createElement('div');
            g.className = 'stage-group tappable';
            g.dataset.side = side;
            for (let i = 0; i < count; i++) {
                const a = document.createElement('span');
                a.className = 'stage-animal';
                a.textContent = emoji;
                a.style.animationDelay = (i * 0.04) + 's';
                g.appendChild(a);
            }
            g.addEventListener('click', () => onTap(side, g));
            return g;
        }
    }

    function buildQuestion_add(maxSum) {
        // Pick a and b so a + b <= maxSum, each at least 1
        const sum = rand(2, maxSum);
        const a = rand(1, sum - 1);
        const b = sum - a;
        const animalEmoji = pick([ANIMALS.lion, ANIMALS.monkey, ANIMALS.giraffe, ANIMALS.zebra, ANIMALS.parrot]);
        const options = uniqueOptions(sum, 1, Math.max(maxSum, sum + 2), 3);

        return {
            type: 'add',
            prompt: `${a} + ${b} = ?`,
            correct: sum,
            options,
            render(stageEl) {
                stageEl.className = 'question-stage';
                const row = document.createElement('div');
                row.className = 'addition-row';

                row.appendChild(makeAddGroup(animalEmoji, a));
                row.appendChild(makeSign('+'));
                row.appendChild(makeAddGroup(animalEmoji, b));
                row.appendChild(makeSign('='));
                const q = document.createElement('div');
                q.className = 'addition-q';
                q.textContent = '?';
                row.appendChild(q);

                stageEl.appendChild(row);
            },
        };

        function makeAddGroup(emoji, n) {
            const g = document.createElement('div');
            g.className = 'addition-group';
            for (let i = 0; i < n; i++) {
                const s = document.createElement('span');
                s.className = 'stage-animal';
                s.textContent = emoji;
                s.style.animationDelay = (i * 0.04) + 's';
                g.appendChild(s);
            }
            return g;
        }

        function makeSign(ch) {
            const s = document.createElement('div');
            s.className = ch === '+' ? 'addition-plus' : 'addition-equals';
            s.textContent = ch;
            return s;
        }
    }

    function uniqueOptions(correct, min, max, total) {
        const set = new Set([correct]);
        let guard = 0;
        while (set.size < total && guard < 50) {
            const span = Math.max(2, Math.min(max - min, 4));
            const low = Math.max(min, correct - span);
            const high = Math.min(max, correct + span);
            set.add(rand(low, high));
            guard++;
        }
        // Fallback: pad with min..max if needed
        let candidate = min;
        while (set.size < total && candidate <= max) {
            set.add(candidate++);
        }
        return shuffle([...set]).slice(0, total);
    }

    function buildBossQuestion(lvl, qIndex, totalQ) {
        const modes = lvl.modes;
        const mode = modes[qIndex % modes.length];
        switch (mode) {
            case 'count':
                return buildQuestion_count(lvl.countRange[0], lvl.countRange[1], pick(['giraffe','zebra','monkey','parrot']));
            case 'number':
                return buildQuestion_number(lvl.numRange[0], lvl.numRange[1]);
            case 'more':
                return buildQuestion_more(lvl.moreRange[0], lvl.moreRange[1]);
            case 'add':
                return buildQuestion_add(lvl.maxSum);
        }
        return buildQuestion_count(1, 5, 'giraffe');
    }

    function buildQuestion(lvl, qIndex, totalQ) {
        switch (lvl.type) {
            case 'count':
                return buildQuestion_count(lvl.range[0], lvl.range[1], lvl.animals[0]);
            case 'number':
                return buildQuestion_number(lvl.range[0], lvl.range[1]);
            case 'more':
                return buildQuestion_more(lvl.range[0], lvl.range[1]);
            case 'add':
                return buildQuestion_add(lvl.maxSum);
            case 'boss':
                return buildBossQuestion(lvl, qIndex, totalQ);
        }
    }

    /* ---------------------- LEVEL FLOW ---------------------- */

    function startLevel(n) {
        const lvl = LEVELS[n - 1];
        const isBoss = lvl.type === 'boss';
        const totalQ = isBoss ? 5 : 3;

        current = {
            lvl,
            qIndex: 0,
            totalQ,
            starsEarned: 0,
            firstTryOnThisQuestion: true,
            question: null,
            isBoss,
        };

        if (isBoss) {
            $('boss-intro-emoji').textContent = ANIMALS[lvl.boss];
            showScreen('screen-boss-intro');
        } else {
            enterGameScreen();
            loadQuestion();
        }
    }

    $('boss-intro-start').addEventListener('click', () => {
        Audio.tap();
        enterGameScreen();
        loadQuestion();
    });

    function enterGameScreen() {
        showScreen('screen-game');
        $('level-number').textContent = current.lvl.n;
        updateMuteButtons();
        renderProgressPips();
    }

    function renderProgressPips() {
        const wrap = $('question-progress');
        wrap.innerHTML = '';
        for (let i = 0; i < current.totalQ; i++) {
            const pip = document.createElement('div');
            pip.className = 'pip';
            if (i < current.qIndex) pip.classList.add('correct'); // past questions that were answered
            wrap.appendChild(pip);
        }
        $('level-stars').textContent = current.starsEarned;
    }

    function loadQuestion() {
        current.firstTryOnThisQuestion = true;
        current.locked = false;
        const q = buildQuestion(current.lvl, current.qIndex, current.totalQ);
        current.question = q;

        $('question-text').textContent = q.prompt;

        const stage = $('question-stage');
        stage.innerHTML = '';
        const answerRow = $('answer-row');
        answerRow.innerHTML = '';

        // Boss sprite that visibly shrinks as questions are answered.
        // Remove any old one first.
        $('question-card').querySelectorAll('.boss-emoji').forEach(el => el.remove());
        if (current.isBoss) {
            const boss = document.createElement('span');
            boss.className = 'boss-emoji';
            boss.textContent = ANIMALS[current.lvl.boss];
            const sizeVw = Math.max(6, 18 - current.qIndex * 2.2);
            boss.style.fontSize = sizeVw + 'vw';
            boss.style.position = 'absolute';
            boss.style.top = '10px';
            boss.style.right = '16px';
            boss.style.pointerEvents = 'none';
            boss.style.opacity = '0.9';
            boss.style.filter = 'drop-shadow(0 6px 0 rgba(0,0,0,0.15))';
            boss.style.transition = 'font-size 0.5s ease-out';
            $('question-card').appendChild(boss);
        }

        if (q.usesTappableStage) {
            q.render(stage, (side, groupEl) => handleSideAnswer(side, groupEl));
            // No answer buttons; keep answer-row visually hidden but present.
            answerRow.style.display = 'none';
        } else {
            answerRow.style.display = '';
            q.render(stage);
            q.options.forEach(opt => {
                const btn = document.createElement('button');
                btn.className = 'answer-btn';
                btn.textContent = String(opt);
                btn.addEventListener('click', () => handleAnswer(opt, btn));
                answerRow.appendChild(btn);
            });
        }

        leoThink();
    }

    function leoThink() {
        const l = $('leo-sidekick');
        l.classList.remove('celebrate');
        l.classList.add('think');
        $('leo-face').textContent = '🦁';
    }

    function leoCheer() {
        const l = $('leo-sidekick');
        l.classList.remove('think');
        l.classList.remove('celebrate');
        // restart
        void l.offsetWidth;
        l.classList.add('celebrate');
        $('leo-face').textContent = '🦁';
    }

    function handleAnswer(choice, btnEl) {
        if (current.locked) return;
        Audio.resume();
        const q = current.question;
        if (choice === q.correct) {
            onCorrect(btnEl);
        } else {
            onWrong(btnEl);
        }
    }

    function handleSideAnswer(side, groupEl) {
        if (current.locked) return;
        Audio.resume();
        const q = current.question;
        if (side === q.correctSide) {
            onCorrect(groupEl);
        } else {
            onWrong(groupEl);
        }
    }

    function onWrong(el) {
        Audio.wrong();
        el.classList.remove('wrong');
        void el.offsetWidth;
        el.classList.add('wrong');
        current.firstTryOnThisQuestion = false;
        setTimeout(() => el.classList.remove('wrong'), 600);
    }

    function onCorrect(el) {
        current.locked = true;
        Audio.correct();
        el.classList.add('correct');
        if (current.firstTryOnThisQuestion) {
            current.starsEarned++;
            Audio.sparkle();
        }
        if (current.isBoss) {
            const bossEl = document.querySelector('.boss-emoji');
            if (bossEl) {
                bossEl.classList.remove('boss-hit');
                void bossEl.offsetWidth;
                bossEl.classList.add('boss-hit');
            }
        }
        leoCheer();
        spawnStarBurst();

        // Advance
        setTimeout(() => {
            current.qIndex++;
            renderProgressPips();
            if (current.qIndex >= current.totalQ) {
                finishLevel();
            } else {
                loadQuestion();
            }
        }, 900);
    }

    function spawnStarBurst() {
        const container = $('star-burst');
        for (let i = 0; i < 14; i++) {
            const s = document.createElement('span');
            s.className = 'burst-star';
            s.textContent = Math.random() < 0.6 ? '⭐' : '✨';
            const angle = (Math.PI * 2 * i) / 14 + Math.random() * 0.6;
            const dist = 120 + Math.random() * 180;
            s.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
            s.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
            s.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
            container.appendChild(s);
            setTimeout(() => s.remove(), 1000);
        }
    }

    function finishLevel() {
        const lvl = current.lvl;
        const earned = current.starsEarned;

        // Update save
        const prev = save.levelStars[lvl.n] || 0;
        if (earned > prev) {
            save.totalStars += (earned - prev);
            save.levelStars[lvl.n] = earned;
        }
        if (lvl.n === save.highestLevel && lvl.n < 12) {
            save.highestLevel = lvl.n + 1;
        }
        if (current.isBoss && !save.companions.includes(lvl.boss)) {
            save.companions.push(lvl.boss);
        }
        persistSave();

        if (current.isBoss) {
            Audio.bossDefeat();
            $('boss-defeat-emoji').textContent = ANIMALS[lvl.boss];
            fillCompleteStars($('boss-complete-stars'), earned, current.totalQ);
            spawnConfetti($('boss-confetti'));
            showScreen('screen-boss-defeat');
        } else {
            Audio.levelComplete();
            fillCompleteStars($('complete-stars'), earned, current.totalQ);
            spawnConfetti($('confetti'));
            showScreen('screen-complete');
        }
    }

    function fillCompleteStars(container, earned, total) {
        container.innerHTML = '';
        for (let i = 0; i < total; i++) {
            const s = document.createElement('span');
            s.className = 'big-star';
            s.textContent = '⭐';
            container.appendChild(s);
            if (i < earned) {
                setTimeout(() => {
                    s.classList.add('earned');
                    Audio.sparkle();
                }, 300 + i * 250);
            }
        }
    }

    function spawnConfetti(container) {
        container.innerHTML = '';
        const pieces = ['⭐', '✨', '🎉', '🌟', '💛'];
        for (let i = 0; i < 40; i++) {
            const p = document.createElement('span');
            p.className = 'confetti-piece';
            p.textContent = pick(pieces);
            p.style.left = Math.random() * 100 + '%';
            p.style.animationDuration = (2 + Math.random() * 2) + 's';
            p.style.animationDelay = (Math.random() * 1.2) + 's';
            container.appendChild(p);
            setTimeout(() => p.remove(), 4500);
        }
    }

    $('complete-continue').addEventListener('click', () => {
        Audio.tap();
        renderHome();
        showScreen('screen-home');
    });

    $('boss-defeat-continue').addEventListener('click', () => {
        Audio.tap();
        renderHome();
        showScreen('screen-home');
    });

    $('home-btn').addEventListener('click', () => {
        Audio.tap();
        renderHome();
        showScreen('screen-home');
    });

    /* ---------------------- MUTE ---------------------- */

    function updateMuteButtons() {
        const icon = save.muted ? '🔇' : '🔊';
        $('mute-btn-home').textContent = icon;
        $('mute-btn-game').textContent = icon;
    }

    function toggleMute() {
        Audio.setMuted(!save.muted);
        updateMuteButtons();
        if (save.muted) {
            // no-op: master gain handles it
        } else {
            Audio.resume();
            Audio.startMusic();
        }
        Audio.tap();
    }

    $('mute-btn-home').addEventListener('click', (e) => { e.stopPropagation(); toggleMute(); });
    $('mute-btn-game').addEventListener('click', (e) => { e.stopPropagation(); toggleMute(); });

    /* ---------------------- INIT ---------------------- */

    // Prevent scroll / pinch on iPad
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('touchmove', (e) => {
        if (e.scale !== undefined && e.scale !== 1) e.preventDefault();
    }, { passive: false });

    // iOS Safari: unlock audio on any first tap
    const unlock = () => {
        Audio.resume();
        document.removeEventListener('touchstart', unlock);
        document.removeEventListener('mousedown', unlock);
    };
    document.addEventListener('touchstart', unlock, { once: true });
    document.addEventListener('mousedown', unlock, { once: true });

    // Start on splash
    updateMuteButtons();
    showScreen('screen-splash');
})();
