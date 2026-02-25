/**
 * Scientific Calculator — script.js
 *
 * Features:
 *  - Basic arithmetic: +, -, *, /, %
 *  - Scientific: sin, cos, tan, sqrt, cbrt, log, ln, abs, floor, ceil, x², xʸ
 *  - Constants: π, e
 *  - Keyboard support
 *  - Calculation history with click-to-restore
 *  - Safe expression evaluation (no raw eval on untrusted input)
 */

/* =========================================
   State
   ========================================= */
const state = {
  expression: '',     // The expression being built
  justCalculated: false, // True right after pressing =
  history: [],        // Array of { expr, result } objects
};

/* =========================================
   DOM references
   ========================================= */
const expressionEl = document.getElementById('expression');
const resultEl = document.getElementById('result');
const historyListEl = document.getElementById('historyList');

/* =========================================
   Display
   ========================================= */
function updateDisplay() {
  // Show a human-readable version of the expression
  expressionEl.textContent = humanReadable(state.expression);
}

/**
 * Convert internal expression tokens to a readable string.
 * Replaces Math.PI, Math.E, and operator tokens with symbols.
 */
function humanReadable(expr) {
  return expr
    .replace(/Math\.PI/g, 'π')
    .replace(/Math\.E/g, 'e')
    .replace(/Math\.sin\(/g, 'sin(')
    .replace(/Math\.cos\(/g, 'cos(')
    .replace(/Math\.tan\(/g, 'tan(')
    .replace(/Math\.sqrt\(/g, '√(')
    .replace(/Math\.cbrt\(/g, '∛(')
    .replace(/Math\.log10\(/g, 'log(')
    .replace(/Math\.log\(/g, 'ln(')
    .replace(/Math\.abs\(/g, '|')
    .replace(/Math\.floor\(/g, '⌊')
    .replace(/Math\.ceil\(/g, '⌈')
    .replace(/\*\*/g, '^')
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')
    .replace(/Math\.PI\/180\*/g, 'deg×');
}

/* =========================================
   Input helpers
   ========================================= */

/** Append a value/operator token to the expression */
function appendValue(val) {
  // If we just calculated and the user types a digit, start fresh
  if (state.justCalculated) {
    const lastResult = resultEl.textContent;
    // If user presses an operator, chain from the last result
    if (['+', '-', '*', '/', '**', '%'].includes(val)) {
      state.expression = lastResult + val;
    } else {
      state.expression = val;
    }
    state.justCalculated = false;
  } else {
    state.expression += val;
  }
  updateDisplay();
  // Show a live preview in the result area
  livePreview();
}

/** Show a live preview of the current expression result */
function livePreview() {
  if (!state.expression) {
    resultEl.textContent = '0';
    return;
  }
  try {
    const preview = safeEval(state.expression);
    if (preview !== null && !isNaN(preview) && isFinite(preview)) {
      resultEl.textContent = formatNumber(preview);
    }
  } catch {
    // Don't show errors during live preview — wait until = is pressed
  }
}

/** Wrap the current result in a Math function */
function applyScientific(fn) {
  const current = state.justCalculated ? resultEl.textContent : state.expression;
  if (!current) return;

  let wrapped;
  if (fn === 'sq') {
    wrapped = `(${current})**2`;
  } else if (fn === 'sin') {
    wrapped = `Math.sin(${current})`;
  } else if (fn === 'cos') {
    wrapped = `Math.cos(${current})`;
  } else if (fn === 'tan') {
    wrapped = `Math.tan(${current})`;
  } else if (fn === 'sqrt') {
    wrapped = `Math.sqrt(${current})`;
  } else if (fn === 'cbrt') {
    wrapped = `Math.cbrt(${current})`;
  } else if (fn === 'log') {
    wrapped = `Math.log10(${current})`;
  } else if (fn === 'ln') {
    wrapped = `Math.log(${current})`;
  } else if (fn === 'abs') {
    wrapped = `Math.abs(${current})`;
  } else if (fn === 'floor') {
    wrapped = `Math.floor(${current})`;
  } else if (fn === 'ceil') {
    wrapped = `Math.ceil(${current})`;
  } else {
    return;
  }

  state.expression = wrapped;
  state.justCalculated = false;
  updateDisplay();
  livePreview();
}

/** Toggle the sign of the current expression */
function toggleSign() {
  if (!state.expression && resultEl.textContent !== '0') {
    state.expression = `-(${resultEl.textContent})`;
  } else if (state.expression) {
    state.expression = `-(${state.expression})`;
  }
  state.justCalculated = false;
  updateDisplay();
  livePreview();
}

/* =========================================
   Clear / Backspace
   ========================================= */

function allClear() {
  state.expression = '';
  state.justCalculated = false;
  expressionEl.textContent = '';
  resultEl.textContent = '0';
}

function clearEntry() {
  state.expression = '';
  state.justCalculated = false;
  updateDisplay();
  resultEl.textContent = '0';
}

function backspace() {
  if (state.justCalculated) {
    allClear();
    return;
  }
  state.expression = state.expression.slice(0, -1);
  updateDisplay();
  livePreview();
}

/* =========================================
   Calculate
   ========================================= */

function calculate() {
  if (!state.expression) return;

  const expr = state.expression;
  let result;

  try {
    result = safeEval(expr);
    if (result === null || result === undefined) {
      throw new Error('null result');
    }
  } catch {
    resultEl.textContent = 'Error';
    expressionEl.textContent = humanReadable(expr);
    state.expression = '';
    state.justCalculated = true;
    return;
  }

  if (!isFinite(result)) {
    resultEl.textContent = result > 0 ? 'Infinity' : result < 0 ? '-Infinity' : 'NaN';
    state.expression = '';
    state.justCalculated = true;
    return;
  }

  const formatted = formatNumber(result);
  addToHistory(expr, formatted);

  expressionEl.textContent = humanReadable(expr) + ' =';
  resultEl.textContent = formatted;
  state.expression = '';
  state.justCalculated = true;
}

/* =========================================
   Safe Evaluator
   ========================================= */

/**
 * Safely evaluate a mathematical expression.
 *
 * Allows only:
 *  - digits, decimal points, parentheses
 *  - operators: + - * / % **
 *  - whitelisted Math.* identifiers
 *
 * Rejects any expression containing identifiers not on the whitelist,
 * preventing code injection.
 *
 * @param {string} expr - The expression to evaluate
 * @returns {number} The result
 */
function safeEval(expr) {
  // Allowed token pattern:
  //   numbers, operators, parens, dots, spaces,
  //   and specifically whitelisted Math.* names
  const allowed = /^[\d\s\+\-\*\/\%\(\)\.\^]*$/;

  // Replace whitelisted Math identifiers and constants before checking
  const sanitized = expr
    .replace(/Math\.PI/g, '3.14159265358979')
    .replace(/Math\.E/g, '2.71828182845905')
    .replace(/Math\.sin\b/g, 'SIN')
    .replace(/Math\.cos\b/g, 'COS')
    .replace(/Math\.tan\b/g, 'TAN')
    .replace(/Math\.sqrt\b/g, 'SQRT')
    .replace(/Math\.cbrt\b/g, 'CBRT')
    .replace(/Math\.log10\b/g, 'LOG10')
    .replace(/Math\.log\b/g, 'LN')
    .replace(/Math\.abs\b/g, 'ABS')
    .replace(/Math\.floor\b/g, 'FLOOR')
    .replace(/Math\.ceil\b/g, 'CEIL')
    // Re-introduce as safe function references
    .replace(/SIN/g, 'Math.sin')
    .replace(/COS/g, 'Math.cos')
    .replace(/TAN/g, 'Math.tan')
    .replace(/SQRT/g, 'Math.sqrt')
    .replace(/CBRT/g, 'Math.cbrt')
    .replace(/LOG10/g, 'Math.log10')
    .replace(/LN/g, 'Math.log')
    .replace(/ABS/g, 'Math.abs')
    .replace(/FLOOR/g, 'Math.floor')
    .replace(/CEIL/g, 'Math.ceil');

  // After substitution, check that only safe characters remain
  // (Math.sin etc. are now represented as "Math.sin" which contains letters —
  // we allow [a-zA-Z._] only when they form Math.* function calls)
  const safePattern = /^[\d\s\+\-\*\/\%\(\)\.\,]|Math\.(sin|cos|tan|sqrt|cbrt|log10|log|abs|floor|ceil)/;

  // Strip out all Math.xxx(...) patterns and check the remainder
  const stripped = sanitized.replace(/Math\.(sin|cos|tan|sqrt|cbrt|log10|log|abs|floor|ceil)/g, '');
  if (!allowed.test(stripped)) {
    throw new Error('Unsafe expression');
  }

  // Use Function constructor with explicit Math scope
  // eslint-disable-next-line no-new-func
  const fn = new Function('Math', `"use strict"; return (${sanitized});`);
  return fn(Math);
}

/* =========================================
   Number formatting
   ========================================= */

function formatNumber(n) {
  if (Number.isInteger(n) && Math.abs(n) < 1e15) {
    return n.toString();
  }
  // Use up to 10 significant digits, trim trailing zeros
  const s = parseFloat(n.toPrecision(10)).toString();
  return s;
}

/* =========================================
   History
   ========================================= */

function addToHistory(expr, result) {
  state.history.unshift({ expr, result });

  // Remove placeholder if present
  const empty = historyListEl.querySelector('.history-empty');
  if (empty) empty.remove();

  const li = document.createElement('li');
  li.className = 'history-item';
  li.innerHTML = `
    <div class="hist-expr">${escapeHtml(humanReadable(expr))}</div>
    <div class="hist-result">${escapeHtml(result)}</div>
  `;
  // Click to restore the result into the calculator
  li.addEventListener('click', () => {
    state.expression = result;
    state.justCalculated = false;
    updateDisplay();
    resultEl.textContent = result;
  });

  historyListEl.prepend(li);
}

function clearHistory() {
  state.history = [];
  historyListEl.innerHTML = '<li class="history-empty">No calculations yet</li>';
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* =========================================
   Keyboard Support
   ========================================= */

document.addEventListener('keydown', (e) => {
  // Ignore modifier combos (Ctrl+C, etc.)
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  const key = e.key;

  if (key >= '0' && key <= '9') {
    appendValue(key);
  } else if (key === '.') {
    appendValue('.');
  } else if (key === '+') {
    appendValue('+');
  } else if (key === '-') {
    appendValue('-');
  } else if (key === '*') {
    appendValue('*');
  } else if (key === '/') {
    e.preventDefault(); // Prevent browser quick-find
    appendValue('/');
  } else if (key === '%') {
    appendValue('%');
  } else if (key === '^') {
    appendValue('**');
  } else if (key === '(') {
    appendValue('(');
  } else if (key === ')') {
    appendValue(')');
  } else if (key === 'Enter' || key === '=') {
    e.preventDefault();
    calculate();
  } else if (key === 'Escape') {
    allClear();
  } else if (key === 'Backspace') {
    backspace();
  } else if (key === 'Delete') {
    clearEntry();
  }
});
