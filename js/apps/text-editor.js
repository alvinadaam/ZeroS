// Text Editor Application
class TextEditorApp {
    constructor(windowId, args = {}) {
        this.windowId = windowId;
        this.window = window.windowManager.getWindow(windowId);
        this.fileName = args.fileName || 'Untitled';
        this.filePath = args.filePath || null;
        this.content = args.content || '';
        this.isModified = false;
        this.undoStack = [];
        this.redoStack = [];
        this.maxUndoStack = 50;
        
        this.initializeElements();
        this.setupEventListeners();
        this.updateLineNumbers();
        this.updateStatus();
    }

    initializeElements() {
        const content = this.window.element.querySelector('.window-content');
        this.textarea = content.querySelector('#te-textarea');
        this.lineNumbers = content.querySelector('#te-line-numbers');
        this.fileNameDisplay = content.querySelector('#te-file-name');
        this.modifiedIndicator = content.querySelector('#te-modified');
        this.cursorPos = content.querySelector('#te-cursor-pos');
        this.charCount = content.querySelector('#te-char-count');
        
        // Toolbar buttons
        this.newBtn = content.querySelector('#te-new');
        this.openBtn = content.querySelector('#te-open');
        this.saveBtn = content.querySelector('#te-save');
        this.undoBtn = content.querySelector('#te-undo');
        this.redoBtn = content.querySelector('#te-redo');
        this.findBtn = content.querySelector('#te-find');
        this.replaceBtn = content.querySelector('#te-replace');

        // Set initial content
        this.textarea.value = this.content;
        this.fileNameDisplay.textContent = this.fileName;
    }

    setupEventListeners() {
        // Toolbar buttons
        this.newBtn.addEventListener('click', () => this.newFile());
        this.openBtn.addEventListener('click', () => this.openFile());
        this.saveBtn.addEventListener('click', () => this.saveFile());
        this.undoBtn.addEventListener('click', () => this.undo());
        this.redoBtn.addEventListener('click', () => this.redo());
        this.findBtn.addEventListener('click', () => this.showFindDialog());
        this.replaceBtn.addEventListener('click', () => this.showReplaceDialog());

        // Textarea events
        this.textarea.addEventListener('input', (e) => {
            this.onTextChange();
            this.updateLineNumbers();
            this.updateStatus();
        });

        this.textarea.addEventListener('scroll', () => {
            this.lineNumbers.scrollTop = this.textarea.scrollTop;
        });

        this.textarea.addEventListener('keydown', (e) => {
            this.handleKeyDown(e);
        });

        this.textarea.addEventListener('keyup', () => {
            this.updateStatus();
        });

        this.textarea.addEventListener('click', () => {
            this.updateStatus();
        });

        // Window close event
        this.window.element.addEventListener('beforeunload', (e) => {
            if (this.isModified) {
                e.preventDefault();
                return 'You have unsaved changes. Are you sure you want to close?';
            }
        });

        // Keyboard shortcuts
        this.window.element.addEventListener('keydown', (e) => {
            if (e.ctrlKey) {
                switch (e.key.toLowerCase()) {
                    case 'n':
                        e.preventDefault();
                        this.newFile();
                        break;
                    case 'o':
                        e.preventDefault();
                        this.openFile();
                        break;
                    case 's':
                        e.preventDefault();
                        this.saveFile();
                        break;
                    case 'z':
                        e.preventDefault();
                        if (e.shiftKey) {
                            this.redo();
                        } else {
                            this.undo();
                        }
                        break;
                    case 'y':
                        e.preventDefault();
                        this.redo();
                        break;
                    case 'f':
                        e.preventDefault();
                        this.showFindDialog();
                        break;
                    case 'h':
                        e.preventDefault();
                        this.showReplaceDialog();
                        break;
                }
            }
        });
    }

    onTextChange() {
        if (!this.isModified) {
            this.isModified = true;
            this.modifiedIndicator.classList.remove('hidden');
            this.updateWindowTitle();
        }

        // Add to undo stack
        this.addToUndoStack();
        this.redoStack = []; // Clear redo stack on new change
    }

    addToUndoStack() {
        const state = {
            content: this.textarea.value,
            selectionStart: this.textarea.selectionStart,
            selectionEnd: this.textarea.selectionEnd
        };

        // Don't add if content is the same as last state
        const lastState = this.undoStack[this.undoStack.length - 1];
        if (lastState && lastState.content === state.content) {
            return;
        }

        this.undoStack.push(state);
        
        // Limit undo stack size
        if (this.undoStack.length > this.maxUndoStack) {
            this.undoStack.shift();
        }
    }

    undo() {
        if (this.undoStack.length > 1) {
            const currentState = this.undoStack.pop();
            this.redoStack.push(currentState);
            
            const previousState = this.undoStack[this.undoStack.length - 1];
            this.restoreState(previousState);
        }
    }

    redo() {
        if (this.redoStack.length > 0) {
            const state = this.redoStack.pop();
            this.undoStack.push(state);
            this.restoreState(state);
        }
    }

    restoreState(state) {
        this.textarea.value = state.content;
        this.textarea.setSelectionRange(state.selectionStart, state.selectionEnd);
        this.updateLineNumbers();
        this.updateStatus();
    }

    handleKeyDown(e) {
        // Tab handling
        if (e.key === 'Tab') {
            e.preventDefault();
            const start = this.textarea.selectionStart;
            const end = this.textarea.selectionEnd;
            const value = this.textarea.value;
            
            if (e.shiftKey) {
                // Unindent
                const lineStart = value.lastIndexOf('\n', start - 1) + 1;
                const lineText = value.substring(lineStart, start);
                if (lineText.startsWith('    ')) {
                    this.textarea.value = value.substring(0, lineStart) + 
                                         lineText.substring(4) + 
                                         value.substring(start);
                    this.textarea.setSelectionRange(start - 4, end - 4);
                } else if (lineText.startsWith('\t')) {
                    this.textarea.value = value.substring(0, lineStart) + 
                                         lineText.substring(1) + 
                                         value.substring(start);
                    this.textarea.setSelectionRange(start - 1, end - 1);
                }
            } else {
                // Indent
                this.textarea.value = value.substring(0, start) + '    ' + value.substring(end);
                this.textarea.setSelectionRange(start + 4, start + 4);
            }
            
            this.onTextChange();
        }

        // Auto-close brackets and quotes
        const pairs = {
            '(': ')',
            '[': ']',
            '{': '}',
            '"': '"',
            "'": "'"
        };

        if (pairs[e.key]) {
            const start = this.textarea.selectionStart;
            const end = this.textarea.selectionEnd;
            const value = this.textarea.value;
            
            if (start === end) {
                e.preventDefault();
                const closing = pairs[e.key];
                this.textarea.value = value.substring(0, start) + e.key + closing + value.substring(end);
                this.textarea.setSelectionRange(start + 1, start + 1);
                this.onTextChange();
            }
        }
    }

    updateLineNumbers() {
        const lines = this.textarea.value.split('\n').length;
        let lineNumbersHtml = '';
        
        for (let i = 1; i <= lines; i++) {
            lineNumbersHtml += `<div>${i}</div>`;
        }
        
        this.lineNumbers.innerHTML = lineNumbersHtml;
        
        // Add class to textarea for proper padding
        this.textarea.parentElement.classList.add('editor-with-numbers');
    }

    updateStatus() {
        const cursorPosition = this.textarea.selectionStart;
        const textBeforeCursor = this.textarea.value.substring(0, cursorPosition);
        const lines = textBeforeCursor.split('\n');
        const currentLine = lines.length;
        const currentColumn = lines[lines.length - 1].length + 1;
        
        this.cursorPos.textContent = `Line ${currentLine}, Column ${currentColumn}`;
        this.charCount.textContent = `${this.textarea.value.length} characters`;
    }

    updateWindowTitle() {
        const title = this.isModified ? `${this.fileName} ●` : this.fileName;
        this.window.element.querySelector('.window-title span').textContent = title;
    }

    async newFile() {
        if (this.isModified) {
            try {
                await window.Modal.confirm(
                    'Unsaved Changes',
                    'You have unsaved changes. Create new file anyway?',
                    { danger: true, okText: 'Discard Changes' }
                );
            } catch (error) {
                return; // User cancelled
            }
        }

        this.fileName = 'Untitled';
        this.filePath = null;
        this.content = '';
        this.isModified = false;
        this.undoStack = [];
        this.redoStack = [];
        
        this.textarea.value = '';
        this.fileNameDisplay.textContent = this.fileName;
        this.modifiedIndicator.classList.add('hidden');
        this.updateWindowTitle();
        this.updateLineNumbers();
        this.updateStatus();
        
        this.textarea.focus();
    }

    openFile() {
        // Show file picker dialog
        this.showFilePickerDialog();
    }

    async showFilePickerDialog() {
        try {
            // Load files from Documents directory
            await window.fileSystem.ensureReady();
            const items = await window.fileSystem.listDirectory('/home/user/Documents');
            const files = items.filter(item => item.type === 'file');
            
            const selectedFile = await window.Modal.filePicker(
                'Open File',
                'Select a file to open:',
                files
            );
            
            if (selectedFile) {
                try {
                    const content = await window.fileSystem.readFile(selectedFile.path);
                    
                    if (this.isModified) {
                        try {
                            await window.Modal.confirm(
                                'Unsaved Changes',
                                'You have unsaved changes. Open file anyway?',
                                { danger: true, okText: 'Discard Changes' }
                            );
                        } catch (error) {
                            return; // User cancelled
                        }
                    }

                    this.fileName = selectedFile.name;
                    this.filePath = selectedFile.path;
                    this.content = content;
                    this.isModified = false;
                    this.undoStack = [];
                    this.redoStack = [];
                    
                    this.textarea.value = content;
                    this.fileNameDisplay.textContent = this.fileName;
                    this.modifiedIndicator.classList.add('hidden');
                    this.updateWindowTitle();
                    this.updateLineNumbers();
                    this.updateStatus();
                } catch (error) {
                    window.desktop.showNotification('Failed to open file: ' + error.message, 'error');
                }
            }
        } catch (error) {
            window.desktop.showNotification('Error loading files: ' + error.message, 'error');
        }
    }

    async saveFile() {
        if (this.filePath) {
            // Save to existing file
            try {
                await window.fileSystem.writeFile(this.filePath, this.textarea.value);
                this.isModified = false;
                this.modifiedIndicator.classList.add('hidden');
                this.updateWindowTitle();
                window.desktop.showNotification('File saved successfully', 'success');
            } catch (error) {
                window.desktop.showNotification('Failed to save file: ' + error.message, 'error');
            }
        } else {
            // Save as new file
            this.saveAsFile();
        }
    }

    async saveAsFile() {
        try {
            const fileName = await window.Modal.prompt(
                'Save File As',
                'Enter file name:',
                this.fileName
            );
            
            try {
                const path = '/home/user/Documents';
                await window.fileSystem.createFile(path, fileName, this.textarea.value);
                
                this.fileName = fileName;
                this.filePath = `${path}/${fileName}`;
                this.isModified = false;
                
                this.fileNameDisplay.textContent = this.fileName;
                this.modifiedIndicator.classList.add('hidden');
                this.updateWindowTitle();
                
                window.desktop.showNotification('File saved successfully', 'success');
            } catch (error) {
                window.desktop.showNotification('Failed to save file: ' + error.message, 'error');
            }
        } catch (error) {
            // User cancelled
        }
    }

    async showFindDialog() {
        try {
            const searchTerm = await window.Modal.prompt(
                'Find Text',
                'Enter text to find:',
                '',
                'Search term...'
            );
            
            if (searchTerm) {
                this.findText(searchTerm);
            }
        } catch (error) {
            // User cancelled
        }
    }

    async showReplaceDialog() {
        try {
            const searchTerm = await window.Modal.prompt(
                'Find and Replace',
                'Enter text to find:',
                '',
                'Search term...'
            );
            
            if (searchTerm) {
                try {
                    const replaceTerm = await window.Modal.prompt(
                        'Find and Replace',
                        'Replace with:',
                        '',
                        'Replacement text...'
                    );
                    
                    this.replaceText(searchTerm, replaceTerm);
                } catch (error) {
                    // User cancelled replace
                }
            }
        } catch (error) {
            // User cancelled find
        }
    }

    findText(searchTerm) {
        const content = this.textarea.value;
        const index = content.toLowerCase().indexOf(searchTerm.toLowerCase());
        
        if (index !== -1) {
            this.textarea.focus();
            this.textarea.setSelectionRange(index, index + searchTerm.length);
            this.textarea.scrollIntoView();
        } else {
            window.desktop.showNotification('Text not found', 'info');
        }
    }

    replaceText(searchTerm, replaceTerm) {
        const content = this.textarea.value;
        const newContent = content.replace(new RegExp(searchTerm, 'gi'), replaceTerm);
        
        if (newContent !== content) {
            this.textarea.value = newContent;
            this.onTextChange();
            this.updateLineNumbers();
            this.updateStatus();
            window.desktop.showNotification('Text replaced', 'success');
        } else {
            window.desktop.showNotification('Text not found', 'info');
        }
    }
}

// Register the app class globally
window.TextEditorApp = TextEditorApp;
