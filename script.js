// DOM elements
const calculatorForm = document.getElementById("calculator-form");
const displayElement = document.getElementById("display");
const keypadElement = document.querySelector(".keypad");

// Calculator state variables
let currentInput = "0";
let previousInput = null;
let selectedOperator = null;
let justCalculated = false;
let hasError = false;

// Map internal operators to display symbols
const OPERATOR_SYMBOLS = {
    "+": "+",
    "-": "−",
    "*": "×",
    "/": "÷"
};

// Arithmetic operation functions
function add(a, b) {
    return a + b;
}

function subtract(a, b) {
    return a - b;
}

function multiply(a, b) {
    return a * b;
}

function divide(a, b) {
    if (b === 0) {
        return null;
    }
    return a / b;
}

function calculatePercentage(currentValue, previousValue, operator) {
    if (previousValue !== null && (operator === "+" || operator === "-")) {
        return (previousValue * currentValue) / 100;
    }
    return currentValue / 100;
}

// Execute the selected arithmetic operation safely without eval()
function performCalculation(firstOperand, secondOperand, operator) {
    switch (operator) {
        case "+":
            return add(firstOperand, secondOperand);
        case "-":
            return subtract(firstOperand, secondOperand);
        case "*":
            return multiply(firstOperand, secondOperand);
        case "/":
            return divide(firstOperand, secondOperand);
        default:
            return null;
    }
}

// Format result to avoid JavaScript floating-point precision artifacts (e.g., 0.1 + 0.2)
function formatNumber(value) {
    if (!Number.isFinite(value)) {
        return null;
    }
    return Number(value.toPrecision(12)).toString();
}

// Update the display DOM element based on current calculator state
function updateDisplay() {
    if (hasError) {
        displayElement.value = "Cannot divide by 0";
        displayElement.classList.add("error");
        return;
    }

    displayElement.classList.remove("error");

    if (selectedOperator !== null && previousInput !== null) {
        const symbol = OPERATOR_SYMBOLS[selectedOperator];
        displayElement.value = `${previousInput} ${symbol} ${currentInput}`.trimEnd();
        return;
    }

    displayElement.value = currentInput;
}

// Reset entire calculator state (AC)
function resetCalculator() {
    currentInput = "0";
    previousInput = null;
    selectedOperator = null;
    justCalculated = false;
    hasError = false;
    updateDisplay();
}

// Clear only the current entry (C)
function clearCurrentEntry() {
    if (hasError) {
        resetCalculator();
        return;
    }

    if (selectedOperator !== null) {
        currentInput = "";
    } else {
        currentInput = "0";
        justCalculated = false;
    }

    updateDisplay();
}

// Append a numeric digit (0-9) with input validation
function handleNumberInput(digit) {
    if (hasError) {
        resetCalculator();
    }

    if (justCalculated && selectedOperator === null) {
        currentInput = digit;
        justCalculated = false;
        updateDisplay();
        return;
    }

    // Prevent multiple leading zeros (e.g., "00")
    if (currentInput === "0") {
        currentInput = digit;
    } else {
        currentInput += digit;
    }

    updateDisplay();
}

// Append a decimal point with input validation
function handleDecimalInput() {
    if (hasError) {
        resetCalculator();
    }

    if (justCalculated && selectedOperator === null) {
        currentInput = "0.";
        justCalculated = false;
        updateDisplay();
        return;
    }

    // Prevent multiple decimal points in the same number
    if (currentInput.includes(".")) {
        return;
    }

    if (currentInput === "") {
        currentInput = "0.";
    } else {
        currentInput += ".";
    }

    updateDisplay();
}

// Handle arithmetic operator selection (+, -, *, /)
function handleOperatorInput(operator) {
    if (hasError) {
        return;
    }

    // If an operator is already active and no second number was entered yet, replace operator
    if (selectedOperator !== null && currentInput === "") {
        selectedOperator = operator;
        updateDisplay();
        return;
    }

    // If a complete expression is already entered, evaluate it before chaining
    if (selectedOperator !== null && previousInput !== null && currentInput !== "") {
        const evaluated = evaluateCurrentExpression();
        if (!evaluated) {
            return;
        }
    }

    // Validate current input before storing as first operand
    const parsedNumber = Number(currentInput);
    if (currentInput === "" || Number.isNaN(parsedNumber)) {
        return;
    }

    previousInput = formatNumber(parsedNumber);
    selectedOperator = operator;
    currentInput = "";
    justCalculated = false;
    updateDisplay();
}

// Handle percentage button (%)
function handlePercentageInput() {
    if (hasError || currentInput === "") {
        return;
    }

    const currentNumber = Number(currentInput);
    if (Number.isNaN(currentNumber)) {
        return;
    }

    const previousNumber = previousInput !== null ? Number(previousInput) : null;
    const percentResult = calculatePercentage(currentNumber, previousNumber, selectedOperator);
    const formatted = formatNumber(percentResult);

    if (formatted === null) {
        hasError = true;
    } else {
        currentInput = formatted;
    }

    updateDisplay();
}

// Evaluate the current expression and handle division-by-zero errors
function evaluateCurrentExpression() {
    if (hasError) {
        return false;
    }

    // Prevent calculating incomplete expressions (e.g., "5 + =")
    if (selectedOperator === null || previousInput === null || currentInput === "") {
        return false;
    }

    const firstOperand = Number(previousInput);
    const secondOperand = Number(currentInput);

    // Validate numeric operands
    if (Number.isNaN(firstOperand) || Number.isNaN(secondOperand)) {
        return false;
    }

    const rawResult = performCalculation(firstOperand, secondOperand, selectedOperator);

    // Handle division by zero or invalid calculation
    if (rawResult === null) {
        hasError = true;
        previousInput = null;
        selectedOperator = null;
        currentInput = "0";
        justCalculated = false;
        updateDisplay();
        return false;
    }

    const formattedResult = formatNumber(rawResult);
    if (formattedResult === null) {
        hasError = true;
        previousInput = null;
        selectedOperator = null;
        currentInput = "0";
        justCalculated = false;
        updateDisplay();
        return false;
    }

    currentInput = formattedResult;
    previousInput = null;
    selectedOperator = null;
    justCalculated = true;
    updateDisplay();
    return true;
}

// Event listener for keypad button clicks
keypadElement.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) {
        return;
    }

    const { number, operator, action } = button.dataset;

    if (number !== undefined) {
        handleNumberInput(number);
    } else if (operator !== undefined) {
        handleOperatorInput(operator);
    } else if (action === "decimal") {
        handleDecimalInput();
    } else if (action === "percent") {
        handlePercentageInput();
    } else if (action === "clear-entry") {
        clearCurrentEntry();
    } else if (action === "clear-all") {
        resetCalculator();
    }
});

// Event listener for form submission (= button)
calculatorForm.addEventListener("submit", (event) => {
    event.preventDefault();
    evaluateCurrentExpression();
});

// Initialize display on load
updateDisplay();
