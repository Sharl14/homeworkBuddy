// Homework Buddy - main JS
(() => {
  const state = {
    name: null,
    age: null,
    stars: 0,
    wins: 0,
    ttsEnabled: true,
    recognition: null,
  };

  // DOM
  const loginModal = document.getElementById("loginModal");
  const startBtn = document.getElementById("startBtn");
  const nameInput = document.getElementById("nameInput");
  const ageSelect = document.getElementById("ageSelect");
  const greeting = document.getElementById("greeting");
  const ageNote = document.getElementById("ageNote");
  const mathBtn = document.getElementById("mathBtn");
  const litBtn = document.getElementById("litBtn");
  const activityArea = document.getElementById("activityArea");
  const starsEl = document.getElementById("stars");
  const winsEl = document.getElementById("wins");
  const voiceBtn = document.getElementById("voiceBtn");
  const micBtn = document.getElementById("micBtn");
  const restartBtn = document.getElementById("restartBtn");
  const confettiCanvas = document.getElementById("confettiCanvas");

  // Text-to-speech helper
  function speak(text, opts = {}) {
    if (!("speechSynthesis" in window) || !state.ttsEnabled) return;
    const ut = new SpeechSynthesisUtterance(text);
    ut.rate = opts.rate || 1;
    ut.pitch = opts.pitch || 1;
    ut.lang = opts.lang || "en-US";
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(ut);
  }

  // Small audio feedback using WebAudio
  function beep(freq = 880, duration = 0.12, type = "sine") {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = freq;
      o.connect(g);
      g.connect(ctx.destination);
      g.gain.value = 0.001;
      const now = ctx.currentTime;
      g.gain.exponentialRampToValueAtTime(0.12, now + 0.01);
      o.start(now);
      o.stop(now + duration);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    } catch (e) {
      /* ignore */
    }
  }

  // Age-based content generators
  function mathProblemForAge(age) {
    age = Number(age);
    if (age <= 5) {
      // simple counting / add within 5
      const a = randInt(1, 5),
        b = randInt(1, 5);
      return {
        type: "mc",
        question: `What is ${a} + ${b}?`,
        answer: a + b,
        options: shuffle([a + b, a + b + 1, Math.max(0, a + b - 1)]),
      };
    } else if (age <= 8) {
      const a = randInt(1, 12),
        b = randInt(1, 12);
      return {
        type: "mc",
        question: `What is ${a} + ${b}?`,
        answer: a + b,
        options: shuffle([a + b, a + b - 2, a + b + 3, a + b + 1]),
      };
    } else if (age <= 11) {
      const a = randInt(2, 12),
        b = randInt(2, 12);
      return {
        type: "mc",
        question: `What is ${a} × ${b}?`,
        answer: a * b,
        options: shuffle([a * b, a * b + 2, a * b - 3, a * b + 1]),
      };
    } else {
      const a = randInt(10, 99),
        b = randInt(2, 9);
      return {
        type: "short",
        question: `Divide ${a} by ${b}. What's the integer quotient?`,
        answer: Math.floor(a / b),
      };
    }
  }

  function literacyForAge(age) {
    age = Number(age);
    if (age <= 5) {
      const words = [
        ["cat", "bat", "hat"],
        ["sun", "run", "fun"],
        ["dog", "log", "frog"],
      ];
      const w = words[randInt(0, words.length - 1)][0];
      return {
        type: "mc",
        question: `Which word rhymes with ${w}?`,
        answer: words[0][1],
        options: shuffle([words[0][1], "car", "pen"]),
      };
    } else if (age <= 8) {
      const questions = [
        {
          q: "Which word starts with the letter B?",
          choices: ["Ball", "Cat", "Sun"],
          a: 0,
        },
        {
          q: 'Choose the noun: "The dog ran fast."',
          choices: ["ran", "dog", "fast"],
          a: 1,
        },
      ];
      const pick = questions[randInt(0, questions.length - 1)];
      return {
        type: "mc",
        question: pick.q,
        options: pick.choices,
        answer: pick.choices[pick.a],
      };
    } else {
      const sentences = [
        {
          q: "Pick the correctly spelled word.",
          choices: ["recieve", "receive", "receve"],
          a: 1,
        },
        {
          q: 'Choose the adjective: "The bright moon"',
          choices: ["bright", "moon", "the"],
          a: 0,
        },
      ];
      const pick = sentences[randInt(0, sentences.length - 1)];
      return {
        type: "mc",
        question: pick.q,
        options: pick.choices,
        answer: pick.choices[pick.a],
      };
    }
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
  function shuffle(a) {
    return a.sort(() => 0.5 - Math.random());
  }

  // Renderers
  function showActivity(card) {
    activityArea.innerHTML = "";
    activityArea.appendChild(card);
  }

  function makeMCActivity(data) {
    const wrap = document.createElement("div");
    wrap.className = "task";
    const q = document.createElement("h3");
    q.textContent = data.question;
    wrap.appendChild(q);
    const opts = document.createElement("div");
    opts.className = "options";
    data.options.forEach((opt) => {
      const b = document.createElement("button");
      b.className = "opt-btn";
      b.textContent = opt;
      b.addEventListener("click", () => checkAnswer(b, opt, data.answer));
      opts.appendChild(b);
    });
    wrap.appendChild(opts);
    const hint = document.createElement("p");
    hint.className = "hint-text";
    hint.textContent = "You can click an answer or say it with the mic.";
    wrap.appendChild(hint);
    speak(data.question);
    return wrap;
  }

  function makeShortActivity(data) {
    const wrap = document.createElement("div");
    wrap.className = "task";
    const q = document.createElement("h3");
    q.textContent = data.question;
    wrap.appendChild(q);
    const input = document.createElement("input");
    input.style.padding = "12px";
    input.placeholder = "Type your answer";
    wrap.appendChild(input);
    const sub = document.createElement("button");
    sub.className = "primary";
    sub.textContent = "Submit";
    sub.style.marginTop = "8px";
    sub.addEventListener("click", () => {
      const val = input.value.trim();
      if (val === "") return;
      checkAnswer(sub, parseInt(val, 10), data.answer);
    });
    wrap.appendChild(sub);
    speak(data.question);
    return wrap;
  }

  function checkAnswer(buttonEl, given, correct) {
    const correctVal =
      typeof correct === "number" ? Number(correct) : String(correct);
    const givenVal = typeof given === "number" ? Number(given) : String(given);
    const isCorrect = givenVal === correctVal;
    if (isCorrect) {
      buttonEl.classList.add("correct");
      state.stars += 1;
      starsEl.textContent = state.stars;
      state.wins += 1;
      winsEl.textContent = state.wins;
      beep(880, 0.12, "sine");
      launchConfetti();
      speak("Great job! That is correct.");
      setTimeout(() => generateCurrentActivity(), 1200);
    } else {
      buttonEl.classList.add("wrong");
      beep(220, 0.2, "sawtooth");
      speak("Not quite. Try again or pick another task.");
    }
  }

  // State: which activity type is active
  let current = { mode: null, data: null };

  function generateCurrentActivity() {
    if (!current.mode) return;
    if (current.mode === "math") {
      current.data = mathProblemForAge(state.age);
    } else {
      current.data = literacyForAge(state.age);
    }
    const node =
      current.data.type === "mc"
        ? makeMCActivity(current.data)
        : makeShortActivity(current.data);
    showActivity(node);
  }

  // Controls
  mathBtn.addEventListener("click", () => {
    current.mode = "math";
    generateCurrentActivity();
  });
  litBtn.addEventListener("click", () => {
    current.mode = "lit";
    generateCurrentActivity();
  });

  restartBtn.addEventListener("click", () => {
    // cancel any ongoing speech or recognition and re-open the login modal so name/age can be changed
    try {
      window.speechSynthesis.cancel();
    } catch (e) {}
    if (state.recognition) {
      try {
        state.recognition.stop();
      } catch (e) {}
      state.recognition = null;
      micBtn.style.opacity = 1;
      micBtn.title = "Speak answer";
    }
    // restore inputs from current state for easy editing
    nameInput.value = state.name || "";
    ageSelect.value = state.age || "6";
    loginModal.style.display = "flex";
    // small delay to allow CSS transitions
    setTimeout(() => {
      loginModal.classList.add("show");
      loginModal.style.opacity = 1;
    }, 8);
    nameInput.focus();
  });

  voiceBtn.addEventListener("click", () => {
    state.ttsEnabled = !state.ttsEnabled;
    voiceBtn.style.opacity = state.ttsEnabled ? 1 : 0.4;
    voiceBtn.title = state.ttsEnabled ? "TTS: On" : "TTS: Off";
    if (state.ttsEnabled) speak("Text to speech enabled");
  });

  // mic: optional speech recognition
  micBtn.addEventListener("click", () => {
    if (
      !("webkitSpeechRecognition" in window) &&
      !("SpeechRecognition" in window)
    ) {
      speak("Sorry, speech recognition not available in this browser.");
      return;
    }
    if (state.recognition) {
      // stop if already listening
      try {
        state.recognition.stop();
      } catch (e) {}
      state.recognition = null;
      micBtn.style.opacity = 1;
      micBtn.title = "Speak answer";
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new SR();
    state.recognition = r;
    r.lang = "en-US";
    r.interimResults = false;
    r.maxAlternatives = 1;
    micBtn.style.opacity = 0.6;
    r.onresult = (ev) => {
      const text = ev.results[0][0].transcript.trim();
      speak("You said: " + text);
      // attempt to match to option text or number
      if (current.data) {
        if (current.data.type === "mc") {
          // find option that matches numbers or words
          const found = current.data.options.find(
            (o) => String(o).toLowerCase() === text.toLowerCase()
          );
          if (found !== undefined) {
            // find button and click
            const btns = document.querySelectorAll(".opt-btn");
            btns.forEach((b) => {
              if (b.textContent == String(found)) b.click();
            });
          } else {
            // maybe user said a number
            const n = parseInt(text, 10);
            if (!isNaN(n)) {
              const btns = document.querySelectorAll(".opt-btn");
              btns.forEach((b) => {
                if (Number(b.textContent) === n) b.click();
              });
            }
          }
        } else {
          const n = parseInt(text, 10);
          if (!isNaN(n)) {
            const submit = document.querySelector(".primary");
            const input = document.querySelector(".task input");
            if (input) {
              input.value = n;
              submit.click();
            }
          }
        }
      }
    };
    r.onstart = () => {
      micBtn.title = "Listening...";
    };
    r.onend = () => {
      state.recognition = null;
      micBtn.style.opacity = 1;
      micBtn.title = "Speak answer";
    };
    r.onerror = (err) => {
      console.warn("Speech recognition error", err);
      state.recognition = null;
      micBtn.style.opacity = 1;
      micBtn.title = "Speak answer";
    };
    r.start();
  });

  // Confetti
  function launchConfetti() {
    // simple canvas confetti
    const c = confettiCanvas;
    const ctx = c.getContext("2d");
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    const pieces = [];
    for (let i = 0; i < 80; i++)
      pieces.push({
        x: Math.random() * c.width,
        y: Math.random() * -c.height,
        vy: 1 + Math.random() * 4,
        size: 6 + Math.random() * 8,
        color: "#" + ((Math.random() * 0xffffff) << 0).toString(16),
      });
    let t = 0;
    function frame() {
      ctx.clearRect(0, 0, c.width, c.height);
      pieces.forEach((p) => {
        p.y += p.vy;
        p.x += Math.sin((t + p.x) / 10);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      });
      t++;
      if (t < 120) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, c.width, c.height);
    }
    frame();
  }

  // Ensure confetti canvas resizes with the window
  function resizeCanvas() {
    try {
      confettiCanvas.width = window.innerWidth;
      confettiCanvas.height = window.innerHeight;
    } catch (e) {}
  }
  window.addEventListener("resize", resizeCanvas);
  // initial size
  resizeCanvas();

  // small UI nicety: clicking the logo speaks a friendly line
  const logoEl = document.querySelector(".logo");
  if (logoEl) {
    logoEl.style.cursor = "pointer";
    logoEl.addEventListener("click", () => {
      if (state.name) speak(`Hello ${state.name}! Ready to learn?`);
      else speak("Hello! Pick your name and age to begin.");
    });
  }

  // cleanup on unload
  window.addEventListener("beforeunload", () => {
    try {
      window.speechSynthesis.cancel();
    } catch (e) {}
    if (state.recognition) {
      try {
        state.recognition.stop();
      } catch (e) {}
    }
  });

  // Login flow
  startBtn.addEventListener("click", () => {
    const name = nameInput.value.trim() || "Friend";
    const age = ageSelect.value;
    state.name = name;
    state.age = age;
    greeting.textContent = `Hi ${name}!`;
    ageNote.textContent = `Age group: ${age}`;
    starsEl.textContent = state.stars;
    winsEl.textContent = state.wins;
    // persist basic user info
    try {
      localStorage.setItem(
        "hb_user",
        JSON.stringify({ name, age, stars: state.stars, wins: state.wins })
      );
    } catch (e) {}
    // hide modal and permit a small fade
    loginModal.classList.remove("show");
    loginModal.style.opacity = 0;
    setTimeout(() => {
      loginModal.style.display = "none";
    }, 420);
    speak(
      `Hello ${name}, let's learn and have fun! Pick Math or Literacy to begin.`
    );
    mathBtn.focus();
  });

  // allow Enter key to start from the modal inputs
  [nameInput, ageSelect].forEach((el) => {
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter") startBtn.click();
    });
  });

  // Initialize small animation on load
  window.addEventListener("load", () => {
    // lively title
    const logo = document.querySelector(".logo");
    if (logo) {
      logo.style.transform = "scale(0.98)";
      setTimeout(() => {
        logo.style.transition = "transform .6s cubic-bezier(.2,.9,.3,1)";
        logo.style.transform = "scale(1)";
      }, 120);
    }
    // load saved user if present
    try {
      const raw = localStorage.getItem("hb_user");
      if (raw) {
        const u = JSON.parse(raw);
        if (u.name) {
          state.name = u.name;
          state.age = u.age;
          state.stars = u.stars || 0;
          state.wins = u.wins || 0;
          greeting.textContent = `Hi ${state.name}!`;
          ageNote.textContent = `Age group: ${state.age}`;
          starsEl.textContent = state.stars;
          winsEl.textContent = state.wins;
          loginModal.style.display = "none";
          loginModal.classList.remove("show");
        }
      }
    } catch (e) {}
  });
})();
