const display = document.getElementById("display");
const keys = document.querySelectorAll(".keys button");
const historyList = document.getElementById("historyList");
const historyEmpty = document.getElementById("historyEmpty");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const tabBtns = document.querySelectorAll(".tab-btn");
const tabs = document.querySelectorAll(".tab");
const themeBtn = document.getElementById("themeBtn");

const unitType = document.getElementById("unitType");
const unitInput = document.getElementById("unitInput");
const unitError = document.getElementById("unitError");
const unitResult = document.getElementById("unitResult");

const amountInput = document.getElementById("amountInput");
const amountError = document.getElementById("amountError");
const fromCurrency = document.getElementById("fromCurrency");
const toCurrency = document.getElementById("toCurrency");
const currencyResult = document.getElementById("currencyResult");

let current = "";
let firstNumber = null;
let operator = null;
let justCalculated = false;
let history = JSON.parse(localStorage.getItem("history")) || [];

const symbols = { "+": "+", "-": "−", "*": "×", "/": "÷" };

function updateDisplay() {
  display.textContent = current || (firstNumber ?? "0");
}

function resetAll() {
  current = "";
  firstNumber = null;
  operator = null;
  justCalculated = false;
}

function showError(message) {
  resetAll();
  display.textContent = message;
}

function calculate(a, op, b) {
  let result;
  switch (op) {
    case "+": result = a + b; break;
    case "-": result = a - b; break;
    case "*": result = a * b; break;
    case "/":
      if (b === 0) return null;
      result = a / b;
      break;
  }
  return parseFloat(result.toFixed(8));
}

function pressOperator(op) {
  if (current === "") return;
  if (operator !== null) {
    firstNumber = calculate(firstNumber, operator, Number(current));
    if (firstNumber === null) return showError("Cannot divide by 0");
  } else {
    firstNumber = Number(current);
  }
  operator = op;
  current = "";
  updateDisplay();
}

function pressEquals() {
  if (operator === null || current === "") return;
  const second = Number(current);
  const result = calculate(firstNumber, operator, second);
  if (result === null) return showError("Cannot divide by 0");

  addToHistory(`${firstNumber} ${symbols[operator]} ${second} = ${result}`, result);
  current = String(result);
  firstNumber = null;
  operator = null;
  justCalculated = true;
  updateDisplay();
}

function addDigit(value) {
  if (justCalculated) {
    current = "";
    justCalculated = false;
  }
  if (value === ".") {
    if (current === "") current = "0.";
    else if (!current.includes(".")) current += ".";
  } else {
    current = current === "0" ? value : current + value;
  }
}

function handleInput(value) {
  if (value === "C") {
    resetAll();
  } else if (value === "DEL") {
    current = current.slice(0, -1);
  } else if (value === "%") {
    current = current && String(Number(current) / 100);
  } else if (value === "SIGN") {
    current = current && String(Number(current) * -1);
  } else if (value === "=") {
    pressEquals();
    return;
  } else if ("+-*/".includes(value)) {
    pressOperator(value);
    return;
  } else {
    addDigit(value);
  }
  updateDisplay();
}

keys.forEach(btn => btn.addEventListener("click", () => handleInput(btn.dataset.value)));


const keyMap = { Enter: "=", Backspace: "DEL", Escape: "C" };
document.addEventListener("keydown", e => {
  if (e.target.matches("input, select")) return;
  let value = keyMap[e.key];
  if (!value && "0123456789+-*/.%".includes(e.key)) value = e.key;
  if (value) {
    e.preventDefault();
    handleInput(value);
  }
});

function renderHistory() {
  historyList.innerHTML = "";
  historyEmpty.style.display = history.length === 0 ? "block" : "none";
  history.forEach(item => {
    const li = document.createElement("li");
    li.textContent = item.text;
    li.dataset.result = item.result;
    historyList.prepend(li); 
  });
}

function addToHistory(text, result) {
  history.push({ text, result });
  if (history.length > 10) history.shift();
  localStorage.setItem("history", JSON.stringify(history));
  renderHistory();
}

historyList.addEventListener("click", e => {
  if (e.target.tagName === "LI") {
    resetAll();
    current = e.target.dataset.result;
    justCalculated = true;
    updateDisplay();
  }
});

clearHistoryBtn.addEventListener("click", () => {
  if (confirm("Clear history?")) {
    history = [];
    localStorage.removeItem("history");
    renderHistory();
  }
});

tabBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    tabBtns.forEach(b => b.classList.remove("active"));
    tabs.forEach(t => t.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
  });
});

function getNumber(input, errorText, allowNegative) {
  const text = input.value.trim();
  const number = Number(text);
  let message = "";

  if (text === "") message = "Please enter a value";
  else if (isNaN(number)) message = "Numbers only, please";
  else if (number < 0 && !allowNegative) message = "Value cannot be negative";

  errorText.textContent = message;
  input.classList.toggle("error", message !== "");
  return message === "" ? number : null;
}

const conversions = {
  "cm-in": [v => v / 2.54, " inch"],
  "in-cm": [v => v * 2.54, " cm"],
  "kg-lb": [v => v * 2.20462, " lb"],
  "lb-kg": [v => v / 2.20462, " kg"],
  "c-f": [v => v * 9 / 5 + 32, " °F"],
  "f-c": [v => (v - 32) * 5 / 9, " °C"]
};

function convertUnit() {
  const type = unitType.value;
  const value = getNumber(unitInput, unitError, type === "c-f" || type === "f-c");
  if (value === null) {
    unitResult.textContent = "";
    return;
  }
  const [convert, label] = conversions[type];
  unitResult.textContent = parseFloat(convert(value).toFixed(4)) + label;
}

unitInput.addEventListener("input", convertUnit);
unitType.addEventListener("change", convertUnit);

const rates = { EGP: 1, USD: 0.02, EUR: 0.019 };

Object.keys(rates).forEach(code => {
  fromCurrency.add(new Option(code, code));
  toCurrency.add(new Option(code, code));
});
fromCurrency.value = "USD";
toCurrency.value = "EGP";

function convertCurrency() {
  const amount = getNumber(amountInput, amountError, false);
  if (amount === null) {
    currencyResult.textContent = "";
    return;
  }
  const from = fromCurrency.value;
  const to = toCurrency.value;
  const result = amount / rates[from] * rates[to];
  currencyResult.textContent = `${amount} ${from} = ${result.toFixed(2)} ${to}`;
}

amountInput.addEventListener("input", convertCurrency);
fromCurrency.addEventListener("change", convertCurrency);
toCurrency.addEventListener("change", convertCurrency);

document.body.classList.toggle("dark", localStorage.getItem("theme") === "dark");

themeBtn.addEventListener("click", () => {
  const dark = document.body.classList.toggle("dark");
  localStorage.setItem("theme", dark ? "dark" : "light");
});

renderHistory();
updateDisplay();