document.addEventListener("DOMContentLoaded", () => {
    // Stopwatch State Variables
    let startTime = 0;
    let elapsedTime = 0;
    let timerInterval = null;
    let isRunning = false;
    let laps = [];
    let lastLapTime = 0;
    let isSoundEnabled = true;

    // DOM Elements
    const hoursEl = document.getElementById("hours");
    const minutesEl = document.getElementById("minutes");
    const secondsEl = document.getElementById("seconds");
    const millisecondsEl = document.getElementById("milliseconds");

    const startBtn = document.getElementById("start");
    const startIcon = document.getElementById("startIcon");
    const startText = document.getElementById("startText");

    const resetBtn = document.getElementById("reset");
    const lapBtn = document.getElementById("lap");
    const statusBadge = document.getElementById("statusBadge");

    const lapList = document.getElementById("lapList");
    const emptyState = document.getElementById("emptyState");
    const clearLapsBtn = document.getElementById("clearLaps");

    const statsGrid = document.getElementById("statsGrid");
    const statTotalLaps = document.getElementById("statTotalLaps");
    const statFastest = document.getElementById("statFastest");
    const statSlowest = document.getElementById("statSlowest");

    const progressRing = document.getElementById("progressRing");
    const soundToggle = document.getElementById("soundToggle");
    const soundIcon = document.getElementById("soundIcon");

    // Audio Synthesizer using Web Audio API
    let audioCtx = null;

    function playBeep(freq = 600, duration = 0.05, type = "sine") {
        if (!isSoundEnabled) return;
        try {
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (audioCtx.state === "suspended") {
                audioCtx.resume();
            }
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = type;
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + duration);
        } catch (e) {
            console.error("Audio error:", e);
        }
    }

    // Format Milliseconds into object
    function formatTime(ms) {
        const hrs = Math.floor(ms / 3600000);
        const mins = Math.floor((ms % 3600000) / 60000);
        const secs = Math.floor((ms % 60000) / 1000);
        const millis = Math.floor((ms % 1000) / 10);

        return {
            h: String(hrs).padStart(2, "0"),
            m: String(mins).padStart(2, "0"),
            s: String(secs).padStart(2, "0"),
            ms: String(millis).padStart(2, "0")
        };
    }

    function formatTimeString(ms) {
        const t = formatTime(ms);
        return `${t.h}:${t.m}:${t.s}.${t.ms}`;
    }

    // Update Display UI
    function updateDisplay() {
        const time = formatTime(elapsedTime);
        hoursEl.textContent = time.h;
        minutesEl.textContent = time.m;
        secondsEl.textContent = time.s;
        millisecondsEl.textContent = time.ms;

        // Progress Ring stroke offset (60 seconds per loop)
        const totalSeconds = (elapsedTime % 60000) / 1000;
        const circumference = 848; // 2 * pi * r (135)
        const offset = circumference - (totalSeconds / 60) * circumference;
        if (progressRing) {
            progressRing.style.strokeDashoffset = offset;
        }
    }

    // Start / Pause Stopwatch Function
    function toggleTimer() {
        if (!isRunning) {
            // Start Stopwatch
            startTime = performance.now() - elapsedTime;
            timerInterval = requestAnimationFrame(step);
            isRunning = true;

            // UI State Updates
            startText.textContent = "Pause";
            startIcon.className = "fa-solid fa-pause";
            startBtn.classList.add("paused-state");

            statusBadge.textContent = "RUNNING";
            statusBadge.className = "status-badge running";

            resetBtn.disabled = false;
            lapBtn.disabled = false;

            playBeep(800, 0.08, "sine");
        } else {
            // Pause Stopwatch
            cancelAnimationFrame(timerInterval);
            isRunning = false;

            // UI State Updates
            startText.textContent = "Resume";
            startIcon.className = "fa-solid fa-play";
            startBtn.classList.remove("paused-state");

            statusBadge.textContent = "PAUSED";
            statusBadge.className = "status-badge paused";

            playBeep(450, 0.08, "sine");
        }
    }

    function step() {
        if (!isRunning) return;
        elapsedTime = performance.now() - startTime;
        updateDisplay();
        timerInterval = requestAnimationFrame(step);
    }

    // Reset Stopwatch
    function resetTimer() {
        if (isRunning) {
            cancelAnimationFrame(timerInterval);
            isRunning = false;
        }

        elapsedTime = 0;
        lastLapTime = 0;
        laps = [];

        updateDisplay();

        startText.textContent = "Start";
        startIcon.className = "fa-solid fa-play";
        startBtn.classList.remove("paused-state");

        statusBadge.textContent = "READY";
        statusBadge.className = "status-badge";

        resetBtn.disabled = true;
        lapBtn.disabled = true;

        renderLaps();
        playBeep(300, 0.1, "triangle");
    }

    // Record Lap
    function recordLap() {
        if (elapsedTime === 0) return;

        const currentTotal = elapsedTime;
        const lapDuration = currentTotal - lastLapTime;
        lastLapTime = currentTotal;

        laps.unshift({
            id: laps.length + 1,
            duration: lapDuration,
            total: currentTotal
        });

        renderLaps();
        playBeep(1000, 0.06, "sine");
    }

    // Render Laps List & Analytics
    function renderLaps() {
        lapList.innerHTML = "";

        if (laps.length === 0) {
            emptyState.style.display = "flex";
            clearLapsBtn.style.display = "none";
            statsGrid.style.display = "none";
            return;
        }

        emptyState.style.display = "none";
        clearLapsBtn.style.display = "inline-block";
        statsGrid.style.display = "grid";

        // Find fastest and slowest lap durations
        let minTime = Infinity;
        let maxTime = -Infinity;

        if (laps.length > 1) {
            laps.forEach(lap => {
                if (lap.duration < minTime) minTime = lap.duration;
                if (lap.duration > maxTime) maxTime = lap.duration;
            });
        }

        // Update Stat Cards
        statTotalLaps.textContent = laps.length;
        statFastest.textContent = minTime !== Infinity ? formatTimeString(minTime) : formatTimeString(laps[0].duration);
        statSlowest.textContent = maxTime !== -Infinity ? formatTimeString(maxTime) : formatTimeString(laps[0].duration);

        laps.forEach(lap => {
            const li = document.createElement("li");
            let extraClass = "";
            let badgeHtml = "";

            if (laps.length > 1) {
                if (lap.duration === minTime) {
                    extraClass = "fastest";
                    badgeHtml = `<span class="badge badge-fastest">Best</span>`;
                } else if (lap.duration === maxTime) {
                    extraClass = "slowest";
                    badgeHtml = `<span class="badge badge-slowest">Slowest</span>`;
                }
            }

            li.className = `lap-item ${extraClass}`;
            li.innerHTML = `
                <div class="lap-num-wrapper">
                    <span>Lap ${lap.id}</span>
                    ${badgeHtml}
                </div>
                <div class="lap-time-details">
                    <span class="lap-split">${formatTimeString(lap.duration)}</span>
                    <span class="lap-total">Total: ${formatTimeString(lap.total)}</span>
                </div>
            `;
            lapList.appendChild(li);
        });
    }

    // Event Listeners
    startBtn.addEventListener("click", toggleTimer);
    resetBtn.addEventListener("click", resetTimer);
    lapBtn.addEventListener("click", recordLap);

    clearLapsBtn.addEventListener("click", () => {
        laps = [];
        lastLapTime = 0;
        renderLaps();
        playBeep(400, 0.05, "sine");
    });

    soundToggle.addEventListener("click", () => {
        isSoundEnabled = !isSoundEnabled;
        soundIcon.className = isSoundEnabled ? "fa-solid fa-volume-high" : "fa-solid fa-volume-xmark";
        soundToggle.style.opacity = isSoundEnabled ? "1" : "0.5";
    });

    // Keyboard Shortcuts
    document.addEventListener("keydown", (e) => {
        if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

        if (e.code === "Space") {
            e.preventDefault();
            toggleTimer();
        } else if (e.code === "KeyL") {
            e.preventDefault();
            if (!lapBtn.disabled) recordLap();
        } else if (e.code === "KeyR") {
            e.preventDefault();
            if (!resetBtn.disabled) resetTimer();
        }
    });

    // Initialize UI
    updateDisplay();
});