// Calculator Application
class CalculatorApp {
    constructor(windowId) {
        this.windowId = windowId;
        this.window = window.windowManager.getWindow(windowId);
        this.display = null;
        this.currentValue = '0';
        this.previousValue = null;
        this.operation = null;
        this.waitingForOperand = false;
        this.shouldResetDisplay = false;
        
        this.initializeElements();
        this.setupEventListeners();
        this.updateDisplay();
    }

    initializeElements() {
        const content = this.window.element.querySelector('.window-content');
        this.display = content.querySelector('#calc-display');
        this.buttons = content.querySelectorAll('.calc-button');
    }

    setupEventListeners() {
        // Button clicks
        this.buttons.forEach(button => {
            button.addEventListener('click', () => {
                const value = button.dataset.value;
                const action = button.dataset.action;
                
                if (value !== undefined) {
                    this.inputNumber(value);
                } else if (action) {
                    this.performAction(action);
                }
            });
        });

        // Keyboard input
        this.window.element.addEventListener('keydown', (e) => {
            this.handleKeyPress(e);
        });

        // Focus the window to receive keyboard events
        this.window.element.setAttribute('tabindex', '0');
        this.window.element.focus();
    }

    handleKeyPress(e) {
        const key = e.key;
        
        // Prevent default behavior for calculator keys
        if ('0123456789.+-*/='.includes(key) || key === 'Enter' || key === 'Escape' || key === 'Backspace') {
            e.preventDefault();
        }

        if ('0123456789'.includes(key)) {
            this.inputNumber(key);
        } else if (key === '.') {
            this.performAction('decimal');
        } else if (key === '+') {
            this.performAction('add');
        } else if (key === '-') {
            this.performAction('subtract');
        } else if (key === '*') {
            this.performAction('multiply');
        } else if (key === '/') {
            this.performAction('divide');
        } else if (key === '=' || key === 'Enter') {
            this.performAction('equals');
        } else if (key === 'Escape') {
            this.performAction('clear');
        } else if (key === 'Backspace') {
            this.performAction('backspace');
        }
    }

    inputNumber(num) {
        if (this.waitingForOperand) {
            this.currentValue = num;
            this.waitingForOperand = false;
        } else {
            if (this.shouldResetDisplay) {
                this.currentValue = num;
                this.shouldResetDisplay = false;
            } else {
                this.currentValue = this.currentValue === '0' ? num : this.currentValue + num;
            }
        }
        
        this.updateDisplay();
    }

    performAction(action) {
        switch (action) {
            case 'clear':
                this.clear();
                break;
            case 'clear-entry':
                this.clearEntry();
                break;
            case 'backspace':
                this.backspace();
                break;
            case 'decimal':
                this.inputDecimal();
                break;
            case 'add':
            case 'subtract':
            case 'multiply':
            case 'divide':
                this.performOperation(action);
                break;
            case 'equals':
                this.calculate();
                break;
        }
    }

    clear() {
        this.currentValue = '0';
        this.previousValue = null;
        this.operation = null;
        this.waitingForOperand = false;
        this.shouldResetDisplay = false;
        this.updateDisplay();
    }

    clearEntry() {
        this.currentValue = '0';
        this.updateDisplay();
    }

    backspace() {
        if (this.currentValue.length > 1) {
            this.currentValue = this.currentValue.slice(0, -1);
        } else {
            this.currentValue = '0';
        }
        this.updateDisplay();
    }

    inputDecimal() {
        if (this.waitingForOperand) {
            this.currentValue = '0.';
            this.waitingForOperand = false;
        } else if (this.currentValue.indexOf('.') === -1) {
            this.currentValue += '.';
        }
        
        this.updateDisplay();
    }

    performOperation(nextOperation) {
        const inputValue = parseFloat(this.currentValue);

        if (this.previousValue === null) {
            this.previousValue = inputValue;
        } else if (this.operation) {
            const currentValue = this.previousValue || 0;
            const newValue = this.performCalculation(currentValue, inputValue, this.operation);

            this.currentValue = String(newValue);
            this.previousValue = newValue;
            this.updateDisplay();
        }

        this.waitingForOperand = true;
        this.operation = nextOperation;
    }

    calculate() {
        const inputValue = parseFloat(this.currentValue);

        if (this.previousValue !== null && this.operation) {
            const newValue = this.performCalculation(this.previousValue, inputValue, this.operation);
            
            this.currentValue = String(newValue);
            this.previousValue = null;
            this.operation = null;
            this.waitingForOperand = true;
            this.shouldResetDisplay = true;
            
            this.updateDisplay();
            this.addToHistory(this.previousValue, inputValue, this.operation, newValue);
        }
    }

    performCalculation(firstValue, secondValue, operation) {
        switch (operation) {
            case 'add':
                return firstValue + secondValue;
            case 'subtract':
                return firstValue - secondValue;
            case 'multiply':
                return firstValue * secondValue;
            case 'divide':
                if (secondValue === 0) {
                    this.showError('Cannot divide by zero');
                    return firstValue;
                }
                return firstValue / secondValue;
            default:
                return secondValue;
        }
    }

    updateDisplay() {
        let displayValue = this.currentValue;
        
        // Format large numbers with scientific notation
        const num = parseFloat(displayValue);
        if (Math.abs(num) >= 1e15 || (Math.abs(num) < 1e-6 && num !== 0)) {
            displayValue = num.toExponential(6);
        } else if (displayValue.length > 12) {
            displayValue = parseFloat(displayValue).toPrecision(12);
        }
        
        // Remove trailing zeros after decimal point
        if (displayValue.includes('.')) {
            displayValue = displayValue.replace(/\.?0+$/, '');
        }
        
        this.display.textContent = displayValue;
        
        // Add visual feedback for operations
        this.highlightOperation();
    }

    highlightOperation() {
        // Remove previous highlights
        this.buttons.forEach(btn => btn.classList.remove('active'));
        
        // Highlight current operation
        if (this.operation && this.waitingForOperand) {
            const operationBtn = Array.from(this.buttons).find(btn => 
                btn.dataset.action === this.operation
            );
            if (operationBtn) {
                operationBtn.classList.add('active');
            }
        }
    }

    addToHistory(firstValue, secondValue, operation, result) {
        const operationSymbols = {
            'add': '+',
            'subtract': '−',
            'multiply': '×',
            'divide': '÷'
        };
        
        const symbol = operationSymbols[operation] || operation;
        const historyEntry = `${firstValue} ${symbol} ${secondValue} = ${result}`;
        
        // Store in localStorage for history feature
        let history = JSON.parse(localStorage.getItem('miniOS_calculator_history') || '[]');
        history.unshift(historyEntry);
        
        // Keep only last 50 entries
        if (history.length > 50) {
            history = history.slice(0, 50);
        }
        
        localStorage.setItem('miniOS_calculator_history', JSON.stringify(history));
    }

    showError(message) {
        this.display.textContent = 'Error';
        window.desktop.showNotification(message, 'error');
        
        // Reset after showing error
        setTimeout(() => {
            this.clear();
        }, 2000);
    }

    // Additional features
    showHistory() {
        const history = JSON.parse(localStorage.getItem('miniOS_calculator_history') || '[]');
        
        if (history.length === 0) {
            window.desktop.showNotification('No calculation history', 'info');
            return;
        }

        const historyContent = history.join('\n');
        window.appManager.openApp('text-editor', {
            fileName: 'Calculator History',
            content: historyContent
        });
    }

    // Memory functions (could be extended)
    memoryStore() {
        localStorage.setItem('miniOS_calculator_memory', this.currentValue);
        window.desktop.showNotification('Value stored in memory', 'success');
    }

    memoryRecall() {
        const memoryValue = localStorage.getItem('miniOS_calculator_memory');
        if (memoryValue) {
            this.currentValue = memoryValue;
            this.updateDisplay();
        } else {
            window.desktop.showNotification('No value in memory', 'info');
        }
    }

    memoryClear() {
        localStorage.removeItem('miniOS_calculator_memory');
        window.desktop.showNotification('Memory cleared', 'success');
    }

    // Scientific calculator functions (for future extension)
    calculateSquareRoot() {
        const value = parseFloat(this.currentValue);
        if (value < 0) {
            this.showError('Cannot calculate square root of negative number');
            return;
        }
        
        this.currentValue = String(Math.sqrt(value));
        this.updateDisplay();
        this.shouldResetDisplay = true;
    }

    calculateSquare() {
        const value = parseFloat(this.currentValue);
        this.currentValue = String(value * value);
        this.updateDisplay();
        this.shouldResetDisplay = true;
    }

    calculatePercentage() {
        const value = parseFloat(this.currentValue);
        this.currentValue = String(value / 100);
        this.updateDisplay();
        this.shouldResetDisplay = true;
    }

    toggleSign() {
        if (this.currentValue !== '0') {
            if (this.currentValue.charAt(0) === '-') {
                this.currentValue = this.currentValue.slice(1);
            } else {
                this.currentValue = '-' + this.currentValue;
            }
            this.updateDisplay();
        }
    }
}

// Register the app class globally
window.CalculatorApp = CalculatorApp;
