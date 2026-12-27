(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const CX = 300;
  const CY = 360;

  // Colors carefully matched from the watch photo
  const HOUR_CIRCLE_COLORS = {
    12: "#e51f38", // Red-pink
    1: "#f05a28",  // Red-orange
    2: "#f78d20",  // Orange
    3: "#ffbe0b",  // Golden yellow
    4: "#94c926",  // Lime green
    5: "#47b547",  // Bright green
    6: "#178a3d",  // Emerald green
    7: "#00a6a6",  // Teal
    8: "#0095d9",  // Light cyan blue
    9: "#0e4d9c",  // Royal blue
    10: "#6b2b7a", // Purple
    11: "#d6196b", // Magenta / hot pink
  };

  const dotsLayer = document.getElementById("minute-dots-layer");
  const minuteNumbersLayer = document.getElementById("minute-numbers-layer");
  const hourCirclesLayer = document.getElementById("hour-circles-layer");
  const hourHand = document.getElementById("hour-hand");
  const minuteHand = document.getElementById("minute-hand");
  const secondHand = document.getElementById("second-hand");
  const digitalReadout = document.getElementById("digital-readout");
  const watchSvg = document.getElementById("watch-svg");

  const modeLiveBtn = document.getElementById("mode-live-btn");
  const modePracticeBtn = document.getElementById("mode-practice-btn");
  const toggleDigitalBtn = document.getElementById("toggle-digital-btn");
  const resetNowBtn = document.getElementById("reset-now-btn");
  const practiceHint = document.getElementById("practice-hint");

  function createSvgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [key, val] of Object.entries(attrs)) {
      el.setAttribute(key, String(val));
    }
    return el;
  }

  function polarToCartesian(radius, angleDeg) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: CX + radius * Math.cos(rad),
      y: CY + radius * Math.sin(rad),
    };
  }

  // 1. Build 60 white minute dots on the outer blue ring
  function buildMinuteDots() {
    const dotRadiusFromCenter = 144;
    for (let i = 0; i < 60; i++) {
      const angle = i * 6;
      const pos = polarToCartesian(dotRadiusFromCenter, angle);
      const isFive = i % 5 === 0;
      const dot = createSvgEl("circle", {
        cx: pos.x.toFixed(2),
        cy: pos.y.toFixed(2),
        r: isFive ? "4.1" : "2.4",
        fill: "#ffffff",
        opacity: isFive ? "0.98" : "0.92",
      });
      dotsLayer.appendChild(dot);
    }
  }

  // 2. Build outer white minute numbers (0, 5, 10, ..., 55)
  function buildMinuteNumbers() {
    const radius = 171;
    for (let i = 0; i < 12; i++) {
      const minuteValue = i * 5;
      const angle = i * 30;
      const pos = polarToCartesian(radius, angle);
      const text = createSvgEl("text", {
        x: pos.x.toFixed(2),
        y: (pos.y + 1).toFixed(2),
        "text-anchor": "middle",
        "dominant-baseline": "central",
        "font-family": "Fredoka, Nunito, sans-serif",
        "font-weight": "700",
        "font-size": "25",
        fill: "#ffffff",
      });
      text.textContent = String(minuteValue);
      minuteNumbersLayer.appendChild(text);
    }
  }

  // 3. Build 12 colorful hour circles with crisp upright white numerals (1..12)
  function buildHourCircles() {
    const ringRadius = 110;
    const circleRadius = 25.5;

    for (let i = 1; i <= 12; i++) {
      const angle = (i % 12) * 30;
      const pos = polarToCartesian(ringRadius, angle);
      const color = HOUR_CIRCLE_COLORS[i];

      const group = createSvgEl("g");

      const circle = createSvgEl("circle", {
        cx: pos.x.toFixed(2),
        cy: pos.y.toFixed(2),
        r: String(circleRadius),
        fill: color,
      });

      const numeral = createSvgEl("text", {
        x: pos.x.toFixed(2),
        y: (pos.y + 1.2).toFixed(2),
        "text-anchor": "middle",
        "dominant-baseline": "central",
        "font-family": "Fredoka, Nunito, sans-serif",
        "font-weight": "700",
        "font-size": i >= 10 ? "25" : "28",
        "letter-spacing": i >= 10 ? "-1.5" : "0",
        fill: "#ffffff",
      });
      numeral.textContent = String(i);

      group.appendChild(circle);
      group.appendChild(numeral);
      hourCirclesLayer.appendChild(group);
    }
  }

  // Clock state
  let mode = "live"; // "live" | "practice"
  let practiceMinutes = 0; // total minutes from 0..719 (12-hour dial)
  let draggingHand = null; // "hour" | "minute" | null
  let lastDragAngle = 0;

  function format12Hour(hours24, minutes, includePeriod = true) {
    const period = hours24 >= 12 ? "PM" : "AM";
    const h12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
    const mStr = String(minutes).padStart(2, "0");
    return includePeriod ? `${h12}:${mStr} ${period}` : `${h12}:${mStr}`;
  }

  function setHandsRotation(hourAngle, minuteAngle) {
    hourHand.setAttribute("transform", `rotate(${hourAngle.toFixed(2)}, ${CX}, ${CY})`);
    minuteHand.setAttribute("transform", `rotate(${minuteAngle.toFixed(2)}, ${CX}, ${CY})`);
  }

  let lastSecondTick = -1;
  function updateSecondHand(now = new Date()) {
    const seconds = now.getSeconds();
    if (seconds !== lastSecondTick) {
      lastSecondTick = seconds;
      const secondAngle = seconds * 6;
      secondHand.setAttribute("transform", `rotate(${secondAngle}, ${CX}, ${CY})`);
    }
  }

  function renderLiveTime() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    const millis = now.getMilliseconds();

    const exactMinutes = minutes + (seconds + millis / 1000) / 60;
    const minuteAngle = exactMinutes * 6;
    const hourAngle = ((hours % 12) + exactMinutes / 60) * 30;

    setHandsRotation(hourAngle, minuteAngle);
    updateSecondHand(now);
    digitalReadout.textContent = format12Hour(hours, minutes, true);
  }

  function renderPracticeTime() {
    const normalized = ((practiceMinutes % 720) + 720) % 720;
    const hours = Math.floor(normalized / 60);
    const minutes = Math.floor(normalized % 60);

    const minuteAngle = (normalized % 60) * 6;
    const hourAngle = (normalized / 60) * 30;

    setHandsRotation(hourAngle, minuteAngle);
    digitalReadout.textContent = format12Hour(hours, minutes, false);
  }

  function switchToLive() {
    mode = "live";
    document.body.classList.remove("practice-mode");
    modeLiveBtn.classList.add("btn-active");
    modePracticeBtn.classList.remove("btn-active");
    resetNowBtn.hidden = true;
    practiceHint.hidden = true;
    renderLiveTime();
  }

  function switchToPractice() {
    const now = new Date();
    practiceMinutes = (now.getHours() % 12) * 60 + now.getMinutes();
    mode = "practice";
    document.body.classList.add("practice-mode");
    modePracticeBtn.classList.add("btn-active");
    modeLiveBtn.classList.remove("btn-active");
    resetNowBtn.hidden = false;
    practiceHint.hidden = false;
    renderPracticeTime();
  }

  function getPointerAngle(clientX, clientY) {
    const rect = watchSvg.getBoundingClientRect();
    const scaleX = 600 / rect.width;
    const scaleY = 720 / rect.height;
    const x = (clientX - rect.left) * scaleX - CX;
    const y = (clientY - rect.top) * scaleY - CY;
    let deg = (Math.atan2(y, x) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;
    return deg;
  }

  function onPointerDown(handName, event) {
    if (mode !== "practice") return;
    event.preventDefault();
    draggingHand = handName;
    lastDragAngle = getPointerAngle(event.clientX, event.clientY);
    const el = handName === "hour" ? hourHand : minuteHand;
    el.classList.add("dragging");
    if (el.setPointerCapture) {
      try {
        el.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture errors on synthetic events
      }
    }
  }

  function onPointerMove(event) {
    if (mode !== "practice" || !draggingHand) return;
    const angle = getPointerAngle(event.clientX, event.clientY);
    let delta = angle - lastDragAngle;
    // Handle wrap-around at 12 o'clock
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    lastDragAngle = angle;

    if (draggingHand === "minute") {
      practiceMinutes = (practiceMinutes + delta / 6 + 720) % 720;
    } else {
      practiceMinutes = (practiceMinutes + delta * 2 + 720) % 720;
    }
    renderPracticeTime();
  }

  function onPointerUp() {
    if (!draggingHand) return;
    hourHand.classList.remove("dragging");
    minuteHand.classList.remove("dragging");
    draggingHand = null;
    // Snap cleanly to whole minute after dragging
    practiceMinutes = Math.round(practiceMinutes) % 720;
    renderPracticeTime();
  }

  // Wire up events
  let digitalVisible = false;
  function toggleDigitalTime() {
    digitalVisible = !digitalVisible;
    digitalReadout.hidden = !digitalVisible;
    toggleDigitalBtn.textContent = digitalVisible ? "Hide Time" : "Show Time";
    toggleDigitalBtn.setAttribute("aria-pressed", String(!digitalVisible));
  }

  modeLiveBtn.addEventListener("click", switchToLive);
  modePracticeBtn.addEventListener("click", switchToPractice);
  toggleDigitalBtn.addEventListener("click", toggleDigitalTime);
  resetNowBtn.addEventListener("click", switchToLive);

  hourHand.addEventListener("pointerdown", (e) => onPointerDown("hour", e));
  minuteHand.addEventListener("pointerdown", (e) => onPointerDown("minute", e));
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  // Build dial elements and start animation loop
  buildMinuteDots();
  buildMinuteNumbers();
  buildHourCircles();
  renderLiveTime();

  function tick() {
    if (mode === "live") {
      renderLiveTime();
    } else {
      updateSecondHand();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
