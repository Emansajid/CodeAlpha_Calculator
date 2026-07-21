const resultEl = document.getElementById("result");
const exprEl = document.getElementById("expr");
const calculator = document.getElementById("calculator");
const displayArea = document.getElementById("displayArea");
const copyToast = document.getElementById("copyToast");
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const historyList = document.getElementById("historyList");
const historyClearBtn = document.getElementById("historyClear");

const SUN_ICON = '<path d="M12 3v2M12 19v2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M3 12h2M19 12h2M5.6 18.4l1.4-1.4M17 7l1.4-1.4"></path><circle cx="12" cy="12" r="4.5"></circle>';
const MOON_ICON = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';

let calcHistory = []; // { expr: "5 + 3", result: "8" }

let current = "0";       // number currently being typed / shown
let previous = null;     // stored left-hand operand
let operator = null;     // current pending operator: + − × ÷
let justEvaluated = false;

const MAX_DIGITS = 14;

// ---------- Formatting ----------
function formatNumber(numStr) {
  if (numStr === "Error") return numStr;
  const [intPart, decPart] = numStr.split(".");
  const formattedInt = new Intl.NumberFormat("en-US").format(Number(intPart || 0));
  const sign = numStr.startsWith("-") ? "-" : "";
  const cleanInt = formattedInt.replace("-", "");
  return sign + cleanInt + (decPart !== undefined ? "." + decPart : "");
}

function render() {
  resultEl.textContent = formatNumber(current);
  resultEl.classList.toggle("error", current === "Error");
  exprEl.textContent = previous !== null
    ? `${formatNumber(previous)} ${operator ?? ""}`
    : "\u00A0";
}

// ---------- Core actions ----------
function inputDigit(d) {
  if (current === "Error") resetAll();
  if (justEvaluated) {
    current = d === "." ? "0." : d;
    justEvaluated = false;
    render();
    return;
  }
  if (d === "." && current.includes(".")) return;
  if (current === "0" && d !== ".") current = d;
  else if (current.replace(/[-.]/g, "").length >= MAX_DIGITS) return;
  else current += d;
  render();
}

function chooseOperator(op) {
  if (current === "Error") return;
  if (operator && !justEvaluated) {
    evaluate();
  }
  previous = current;
  operator = op;
  justEvaluated = false;
  current = "0";
  render();
  highlightOperator(op);
}

function evaluate() {
  if (operator === null || previous === null) return;
  const a = parseFloat(previous);
  const b = parseFloat(current);
  let res;

  switch (operator) {
    case "+": res = a + b; break;
    case "−": res = a - b; break;
    case "×": res = a * b; break;
    case "÷":
      if (b === 0) { current = "Error"; previous = null; operator = null; render(); return; }
      res = a / b;
      break;
    default: return;
  }

  // Round off floating point noise, cap decimal length
  res = Math.round((res + Number.EPSILON) * 1e10) / 1e10;

  const exprText = `${formatNumber(previous)} ${operator} ${formatNumber(current)}`;
  addToHistory(exprText, formatNumber(String(res)));

  current = String(res);
  previous = null;
  operator = null;
  justEvaluated = true;
  render();
}

function clearAll() {
  resetAll();
  render();
}

function resetAll() {
  current = "0";
  previous = null;
  operator = null;
  justEvaluated = false;
}

function backspace() {
  if (current === "Error" || justEvaluated) { resetAll(); render(); return; }
  current = current.length > 1 ? current.slice(0, -1) : "0";
  render();
}

function percent() {
  if (current === "Error") return;
  current = String(parseFloat(current) / 100);
  render();
}

function highlightOperator(op) {
  document.querySelectorAll(".key-op").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.op === op);
  });
}

function clearOperatorHighlight() {
  document.querySelectorAll(".key-op").forEach(btn => btn.classList.remove("active"));
}

// ---------- Button clicks ----------
calculator.addEventListener("click", (e) => {
  const btn = e.target.closest(".key");
  if (!btn) return;

  flashKey(btn);

  if (btn.dataset.num !== undefined) {
    clearOperatorHighlight();
    inputDigit(btn.dataset.num);
  } else if (btn.dataset.op !== undefined) {
    chooseOperator(btn.dataset.op);
  } else if (btn.dataset.action === "equals") {
    clearOperatorHighlight();
    evaluate();
  } else if (btn.dataset.action === "clear") {
    clearOperatorHighlight();
    clearAll();
  } else if (btn.dataset.action === "backspace") {
    backspace();
  } else if (btn.dataset.action === "percent") {
    percent();
  }
});

function flashKey(btn) {
  btn.classList.add("pressed");
  setTimeout(() => btn.classList.remove("pressed"), 100);
}

// ---------- Keyboard support (bonus) ----------
const KEY_OP_MAP = { "+": "+", "-": "−", "*": "×", "/": "÷" };

document.addEventListener("keydown", (e) => {
  const { key } = e;

  if (/^[0-9]$/.test(key)) {
    clearOperatorHighlight();
    inputDigit(key);
    flashMatchingKey(`[data-num="${key}"]`);
  } else if (key === ".") {
    clearOperatorHighlight();
    inputDigit(".");
    flashMatchingKey(`[data-num="."]`);
  } else if (KEY_OP_MAP[key]) {
    chooseOperator(KEY_OP_MAP[key]);
    flashMatchingKey(`[data-op="${KEY_OP_MAP[key]}"]`);
  } else if (key === "Enter" || key === "=") {
    e.preventDefault();
    clearOperatorHighlight();
    evaluate();
    flashMatchingKey(`[data-action="equals"]`);
  } else if (key === "Escape") {
    clearOperatorHighlight();
    clearAll();
    flashMatchingKey(`[data-action="clear"]`);
  } else if (key === "Backspace") {
    backspace();
    flashMatchingKey(`[data-action="backspace"]`);
  } else if (key === "%") {
    percent();
    flashMatchingKey(`[data-action="percent"]`);
  }
});

function flashMatchingKey(selector) {
  const btn = calculator.querySelector(selector);
  if (btn) flashKey(btn);
}

// ---------- Init ----------
render();

// ---------- History log ----------
function addToHistory(exprText, resultText) {
  calcHistory.unshift({ expr: exprText, result: resultText });
  if (calcHistory.length > 8) calcHistory.pop();
  renderHistory();
}

function renderHistory() {
  if (calcHistory.length === 0) {
    historyList.innerHTML = `<li class="history-empty">No calculations yet</li>`;
    return;
  }
  historyList.innerHTML = calcHistory
    .map(item => `
      <li data-result="${item.result.replace(/,/g, "")}">
        <span class="h-expr">${item.expr}</span>
        <span class="h-result">${item.result}</span>
      </li>
    `)
    .join("");
}

// Click a history row to reload that result into the display
historyList.addEventListener("click", (e) => {
  const li = e.target.closest("li[data-result]");
  if (!li) return;
  current = li.dataset.result;
  previous = null;
  operator = null;
  justEvaluated = true;
  clearOperatorHighlight();
  render();
});

historyClearBtn.addEventListener("click", () => {
  calcHistory = [];
  renderHistory();
});

// ---------- Copy result to clipboard ----------
displayArea.addEventListener("click", async () => {
  if (current === "Error") return;
  try {
    await navigator.clipboard.writeText(current);
  } catch {
    // Fallback for older browsers
    const temp = document.createElement("textarea");
    temp.value = current;
    document.body.appendChild(temp);
    temp.select();
    document.execCommand("copy");
    document.body.removeChild(temp);
  }
  copyToast.classList.add("show");
  clearTimeout(displayArea._toastTimer);
  displayArea._toastTimer = setTimeout(() => copyToast.classList.remove("show"), 1200);
});

// ---------- Theme toggle ----------
function applyTheme(isLight) {
  document.body.classList.toggle("light-theme", isLight);
  themeIcon.innerHTML = isLight ? MOON_ICON : SUN_ICON;
}

let isLightTheme = false;
applyTheme(isLightTheme);

themeToggle.addEventListener("click", () => {
  isLightTheme = !isLightTheme;
  applyTheme(isLightTheme);
});