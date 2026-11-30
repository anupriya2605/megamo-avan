// ==========================================================
// OUR FIVE YEARS — CINEMATIC STORYTELLING CONTROLLER
// ==========================================================

(function () {
    "use strict";

    const scenes = [...document.querySelectorAll(".cinema-scene")];
    const hearts = [...document.querySelectorAll(".heart-portal")];
    const flash = document.getElementById("transitionFlash");
    const music = document.getElementById("bgMusic");

    const MUSIC_START_SEC = 32; // 00:32
    const MUSIC_END_SEC = 97;   // 01:37
    const MUSIC_VOLUME = 0.45;  // 45%
    const DOUBLE_TAP_MS = 450;

    let currentScene = 0;
    let isTransitioning = false;
    let audioContext = null;

    const tapTimes = new WeakMap();
    const nudgeTimers = new WeakMap();

    // ======================================================
    // 1. HEART POP + MAGICAL SPARKLE SOUND (Web Audio API)
    // ======================================================

    function playHeartBurstSound() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;

            if (!audioContext) {
                audioContext = new AudioCtx();
            }

            if (audioContext.state === "suspended") {
                audioContext.resume().catch(() => {});
            }

            const now = audioContext.currentTime;

            // Soft magical chime shimmer
            [783.99, 1046.5, 1318.51, 1760].forEach((freq, idx) => {
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();
                const start = now + idx * 0.055;

                osc.type = "sine";
                osc.frequency.setValueAtTime(freq, start);

                gain.gain.setValueAtTime(0.0001, start);
                gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);

                osc.connect(gain);
                gain.connect(audioContext.destination);

                osc.start(start);
                osc.stop(start + 0.36);
            });

            // Soft heart-pop thump
            const popOsc = audioContext.createOscillator();
            const popGain = audioContext.createGain();

            popOsc.type = "sine";
            popOsc.frequency.setValueAtTime(190, now);
            popOsc.frequency.exponentialRampToValueAtTime(58, now + 0.2);

            popGain.gain.setValueAtTime(0.26, now);
            popGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

            popOsc.connect(popGain);
            popGain.connect(audioContext.destination);

            popOsc.start(now);
            popOsc.stop(now + 0.24);
        } catch (err) {
            console.warn("[SFX] Heart burst sound unavailable:", err);
        }
    }

    // ======================================================
    // 2. OUTWARD MAGICAL SPARKLE PARTICLES
    // ======================================================

    function createSparkles(heart) {
        const area = heart.closest(".portal-area");
        if (!area) return;

        const areaRect = area.getBoundingClientRect();
        const heartRect = heart.getBoundingClientRect();
        const originX = heartRect.left - areaRect.left + heartRect.width / 2;
        const originY = heartRect.top - areaRect.top + heartRect.height / 2;

        const sparkleColors = ["#D6B77A", "#FFF8ED", "#C58B91", "#E7C582"];
        const total = 26;

        for (let i = 0; i < total; i++) {
            const sparkle = document.createElement("span");
            sparkle.className = "heart-sparkle";

            const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.22;
            const distance = 58 + Math.random() * 92;
            const x = Math.cos(angle) * distance;
            const y = Math.sin(angle) * distance;
            const size = 5 + Math.random() * 6;

            sparkle.style.left = `${originX}px`;
            sparkle.style.top = `${originY}px`;
            sparkle.style.setProperty("--spark-x", `${x.toFixed(1)}px`);
            sparkle.style.setProperty("--spark-y", `${y.toFixed(1)}px`);
            sparkle.style.setProperty("--sp-size", `${size.toFixed(1)}px`);
            sparkle.style.setProperty("--sp-color", sparkleColors[i % sparkleColors.length]);

            area.appendChild(sparkle);
            setTimeout(() => sparkle.remove(), 920);
        }
    }

    // ======================================================
    // 3. CINEMATIC SCENE TRANSITION
    // ======================================================

    function openNextScene(heart) {
        if (isTransitioning || currentScene >= scenes.length - 1) return;

        isTransitioning = true;
        heart.classList.remove("heart-nudge");
        heart.classList.add("heart-cracking");

        playHeartBurstSound();
        createSparkles(heart);

        if (flash) {
            setTimeout(() => {
                flash.classList.remove("flash-reveal");
                flash.classList.add("flash-active");
            }, 210);
        }

        setTimeout(() => {
            scenes[currentScene].classList.remove("active");
            currentScene += 1;
            const nextScene = scenes[currentScene];
            nextScene.classList.add("active");
            nextScene.scrollTop = 0;
            window.scrollTo({ top: 0, behavior: "instant" });

            heart.classList.remove("heart-cracking");

            if (flash) {
                flash.classList.remove("flash-active");
                flash.classList.add("flash-reveal");
                setTimeout(() => {
                    flash.classList.remove("flash-reveal");
                }, 720);
            }

            isTransitioning = false;
        }, 740);
    }

    // ======================================================
    // 4. DOUBLE-TAP / DOUBLE-CLICK HEART NAVIGATION
    // ======================================================

    function registerHeartTap(heart) {
        if (isTransitioning) return;

        const now = Date.now();
        const prev = tapTimes.get(heart) || 0;

        if (prev > 0 && now - prev < DOUBLE_TAP_MS) {
            tapTimes.set(heart, 0);
            openNextScene(heart);
            return;
        }

        tapTimes.set(heart, now);

        // Gentle single-tap tactile nudge so single tap does NOT navigate
        heart.classList.remove("heart-nudge");
        void heart.offsetWidth;
        heart.classList.add("heart-nudge");

        const area = heart.closest(".portal-area");
        if (area) {
            area.classList.add("hint-pulse");
            clearTimeout(nudgeTimers.get(heart));
            nudgeTimers.set(
                heart,
                setTimeout(() => {
                    heart.classList.remove("heart-nudge");
                    area.classList.remove("hint-pulse");
                }, 420)
            );
        }
    }

    hearts.forEach((heart) => {
        heart.addEventListener("pointerup", (event) => {
            if (!event.isPrimary) return;
            if (event.pointerType === "mouse" && event.button !== 0) return;
            registerHeartTap(heart);
        });

        heart.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                registerHeartTap(heart);
            }
        });

        heart.addEventListener("contextmenu", (event) => {
            event.preventDefault();
        });
    });

    // ======================================================
    // 5. BACKGROUND MUSIC CONTROLLER (00:32 -> 01:37 LOOP)
    // ======================================================

    let musicUnlocked = false;
    let needsInitialSeek = true;

    function getSafeSegmentStart() {
        if (!music || !Number.isFinite(music.duration) || music.duration <= 1) {
            return MUSIC_START_SEC;
        }
        return Math.min(MUSIC_START_SEC, Math.max(0, music.duration - 1));
    }

    function seekToSegmentStart() {
        if (!music || music.readyState < 1) return false;
        const target = getSafeSegmentStart();
        try {
            music.currentTime = target;
            if (music.currentTime >= target - 0.5) {
                needsInitialSeek = false;
            }
            return true;
        } catch (err) {
            console.warn("[Music] Unable to seek yet:", err);
            return false;
        }
    }

    function enforceSegmentBounds() {
        if (!music || !musicUnlocked || music.readyState < 1) return;

        const targetStart = getSafeSegmentStart();

        if (needsInitialSeek || music.currentTime < targetStart - 0.5) {
            seekToSegmentStart();
            return;
        }

        if (music.currentTime >= MUSIC_END_SEC) {
            try {
                music.currentTime = targetStart;
                console.log("[Music] Looped from 01:37 back to 00:32");
            } catch (err) {
                console.warn("[Music] Loop seek failed:", err);
            }
            if (music.paused) {
                music.play().catch((err) => {
                    console.warn("[Music] Resume after loop failed:", err);
                });
            }
        }
    }

    function detachInteractionListeners() {
        document.removeEventListener("click", handleFirstInteraction, true);
        document.removeEventListener("touchend", handleFirstInteraction, true);
        document.removeEventListener("keydown", handleFirstInteraction, true);
    }

    function handleFirstInteraction() {
        if (!music || (musicUnlocked && !music.paused)) return;

        music.loop = false;
        music.muted = false;
        music.volume = MUSIC_VOLUME;

        if (music.readyState >= 1 && (needsInitialSeek || music.currentTime < MUSIC_START_SEC)) {
            seekToSegmentStart();
        }

        // Call play() synchronously within the user gesture stack
        const playPromise = music.play();
        if (!playPromise || typeof playPromise.then !== "function") {
            musicUnlocked = true;
            enforceSegmentBounds();
            detachInteractionListeners();
            return;
        }

        playPromise
            .then(() => {
                musicUnlocked = true;
                enforceSegmentBounds();
                detachInteractionListeners();
                console.log("[Music] Playback started at 00:32 (volume 45%)");
            })
            .catch((err) => {
                musicUnlocked = false;
                console.warn("[Music] Playback waiting for valid user gesture:", err.message || err);
            });
    }

    if (music) {
        music.loop = false;
        music.muted = false;
        music.volume = MUSIC_VOLUME;

        document.addEventListener("click", handleFirstInteraction, { capture: true, passive: true });
        document.addEventListener("touchend", handleFirstInteraction, { capture: true, passive: true });
        document.addEventListener("keydown", handleFirstInteraction, { capture: true, passive: true });

        music.addEventListener("loadedmetadata", () => {
            if (needsInitialSeek) {
                seekToSegmentStart();
            }
        });

        music.addEventListener("canplay", () => {
            if (musicUnlocked && needsInitialSeek) {
                seekToSegmentStart();
            }
        });

        music.addEventListener("playing", () => {
            if (musicUnlocked) {
                enforceSegmentBounds();
            }
        });

        music.addEventListener("seeked", () => {
            if (music.currentTime >= getSafeSegmentStart() - 0.5) {
                needsInitialSeek = false;
            }
        });

        music.addEventListener("timeupdate", enforceSegmentBounds);

        music.addEventListener("ended", () => {
            if (!musicUnlocked) return;
            const target = getSafeSegmentStart();
            music.currentTime = target;
            music.play()
                .then(() => {
                    console.log("[Music] Restarted segment at 00:32 after track end");
                })
                .catch((err) => {
                    console.warn("[Music] Could not restart segment after track end:", err);
                });
        });

        music.addEventListener("error", () => {
            const mediaErr = music.error;
            console.error(
                "[Music] Audio load error:",
                mediaErr ? `code=${mediaErr.code}` : "unknown",
                music.currentSrc || "music/muthey muththaramey.mp3"
            );
            musicUnlocked = false;
        });
    } else {
        console.error("[Music] Audio element #bgMusic not found in DOM.");
    }

    // ======================================================
    // 6. INITIALIZE SCENE 0 IMMEDIATELY
    // ======================================================

    scenes.forEach((scene, index) => {
        scene.classList.toggle("active", index === 0);
    });
})();
