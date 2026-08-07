(() => {
  "use strict";

  const TIERS = {
    Poor:      { color: "#F2545B", colorDark: "#B23A40", fill: 0.26 },
    Moderate:  { color: "#F4B942", colorDark: "#C7922E", fill: 0.50 },
    Good:      { color: "#7ED957", colorDark: "#5AAE3B", fill: 0.74 },
    Excellent: { color: "#43E8D8", colorDark: "#1FA79A", fill: 0.94 },
  };

  const TUBE_TOP = 30;     // y coordinate = empty tube
  const TUBE_BOTTOM = 246; // y coordinate = completely full

  // --- element refs ---------------------------------------------------
  const form = document.getElementById("sampleForm");
  const analyzeBtn = document.getElementById("analyzeBtn");
  const formError = document.getElementById("formError");
  const resultText = document.getElementById("resultText");
  const readoutHint = document.getElementById("readoutHint");
  const confidenceWrap = document.getElementById("confidenceWrap");
  const confidencePct = document.getElementById("confidencePct");
  const confidenceFill = document.getElementById("confidenceFill");
  const liquidRect = document.getElementById("liquidRect");
  const liquidWave = document.getElementById("liquidWave");
  const liquidStopTop = document.getElementById("liquidStopTop");
  const liquidStopBottom = document.getElementById("liquidStopBottom");
  const readout = document.querySelector(".readout");
  const legendSegs = document.querySelectorAll(".scale-legend__seg");

  const fields = {
    ph:   { range: document.getElementById("phRange"),   number: document.getElementById("ph"),   value: document.getElementById("phValue"),   decimals: 1, unit: "" },
    tds:  { range: document.getElementById("tdsRange"),  number: document.getElementById("tds"),  value: document.getElementById("tdsValue"),  decimals: 0, unit: "ppm" },
    temp: { range: document.getElementById("tempRange"), number: document.getElementById("tempValue") ? null : null, value: document.getElementById("tempValue"), decimals: 1, unit: "&deg;C" },
  };
  // fix temp number ref (id collision-safe lookup)
  fields.temp.number = document.getElementById("temp");

  // --- keep slider <-> number input <-> live readout in sync ---------
  function syncFromRange(key) {
    const f = fields[key];
    const v = parseFloat(f.range.value);
    f.number.value = v.toFixed(f.decimals);
    updateValueLabel(key, v);
  }
  function syncFromNumber(key) {
    const f = fields[key];
    let v = parseFloat(f.number.value);
    if (Number.isNaN(v)) return;
    const min = parseFloat(f.range.min), max = parseFloat(f.range.max);
    v = Math.min(max, Math.max(min, v));
    f.range.value = v;
    updateValueLabel(key, v);
  }
  function updateValueLabel(key, v) {
    const f = fields[key];
    const num = v.toFixed(f.decimals);
    f.value.innerHTML = f.unit ? `${num}<span class="unit">${f.unit}</span>` : num;
  }

  Object.keys(fields).forEach((key) => {
    const f = fields[key];
    f.range.addEventListener("input", () => syncFromRange(key));
    f.number.addEventListener("input", () => syncFromNumber(key));
    updateValueLabel(key, parseFloat(f.range.value));
  });

  // --- gauge rendering --------------------------------------------------
  function setGauge(tierName, confidence) {
    const tier = TIERS[tierName];
    if (!tier) return;

    document.documentElement.style.setProperty("--current", tier.color);
    liquidStopTop.setAttribute("stop-color", tier.color);
    liquidStopBottom.setAttribute("stop-color", tier.colorDark);

    const height = tier.fill * (TUBE_BOTTOM - TUBE_TOP);
    const y = TUBE_BOTTOM - height;
    liquidRect.setAttribute("y", y);
    liquidRect.setAttribute("height", height);

    const waveD = `M20 ${y} Q 35 ${y - 6} 50 ${y} T 80 ${y} T 110 ${y} V 260 H 20 Z`;
    liquidWave.setAttribute("d", waveD);

    resultText.textContent = tierName;
    readout.classList.add("is-active");

    if (typeof confidence === "number") {
      confidenceWrap.hidden = false;
      const pct = Math.round(confidence * 100);
      confidencePct.textContent = `${pct}%`;
      confidenceFill.style.width = `${pct}%`;
    } else {
      confidenceWrap.hidden = true;
    }

    legendSegs.forEach((seg) => {
      seg.classList.toggle("is-active", seg.dataset.tier === tierName);
    });
  }

  // --- form submit --------------------------------------------------------
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    formError.textContent = "";

    const payload = {
      ph: parseFloat(fields.ph.number.value),
      tds: parseFloat(fields.tds.number.value),
      temp: parseFloat(fields.temp.number.value),
    };

    analyzeBtn.classList.add("is-loading");
    analyzeBtn.disabled = true;
    readoutHint.textContent = "Running the sample through the model\u2026";

    try {
      const res = await fetch("/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong reading that sample.");
      }

      const confidence = data.probabilities && data.probabilities[data.prediction] !== undefined
        ? data.probabilities[data.prediction]
        : undefined;

      setGauge(data.prediction, confidence);
      readoutHint.textContent = "Adjust any reading and analyze again to compare samples.";
    } catch (err) {
      formError.textContent = err.message || "Couldn\u2019t reach the prediction service.";
      readoutHint.textContent = "Set the three readings and run analysis to see a live classification.";
    } finally {
      analyzeBtn.classList.remove("is-loading");
      analyzeBtn.disabled = false;
    }
  });
})();
