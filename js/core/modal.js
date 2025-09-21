// Modal Dialog System
class Modal {
    static show(options) {
        return new Promise((resolve, reject) => {
            const modal = new Modal(options, resolve, reject);
            modal.render();
        });
    }

    constructor(options, resolve, reject) {
        this.options = {
            title: 'Dialog',
            message: '',
            type: 'info', // info, confirm, prompt, custom
            input: null,
            buttons: null,
            ...options
        };
        this.resolve = resolve;
        this.reject = reject;
        this.overlay = null;
        this.dialog = null;
        this.inputElement = null;
    }

    render() {
        // Create overlay
        this.overlay = document.createElement('div');
        this.overlay.className = 'modal-overlay';
        
        // Create dialog
        this.dialog = document.createElement('div');
        this.dialog.className = 'modal-dialog';
        
        // Create content based on type
        switch (this.options.type) {
            case 'prompt':
                this.renderPrompt();
                break;
            case 'confirm':
                this.renderConfirm();
                break;
            case 'file-picker':
                this.renderFilePicker();
                break;
            case 'custom':
                this.renderCustom();
                break;
            default:
                this.renderInfo();
        }

        this.overlay.appendChild(this.dialog);
        document.body.appendChild(this.overlay);

        // Focus input if present
        if (this.inputElement) {
            setTimeout(() => {
                this.inputElement.focus();
                this.inputElement.select();
            }, 100);
        }

        // Handle escape key
        this.handleKeyboard();
    }

    renderPrompt() {
        this.dialog.innerHTML = `
            <div class="modal-header">
                <i class="fas fa-edit"></i>
                <span>${this.options.title}</span>
            </div>
            <div class="modal-content">
                <p>${this.options.message}</p>
                <input type="text" class="modal-input" value="${this.options.defaultValue || ''}" placeholder="${this.options.placeholder || ''}">
            </div>
            <div class="modal-footer">
                <button class="modal-button secondary" data-action="cancel">Cancel</button>
                <button class="modal-button primary" data-action="ok">OK</button>
            </div>
        `;

        this.inputElement = this.dialog.querySelector('.modal-input');
        this.setupEventListeners();
    }

    renderConfirm() {
        this.dialog.innerHTML = `
            <div class="modal-header">
                <i class="fas fa-question-circle"></i>
                <span>${this.options.title}</span>
            </div>
            <div class="modal-content">
                <p>${this.options.message}</p>
            </div>
            <div class="modal-footer">
                <button class="modal-button secondary" data-action="cancel">Cancel</button>
                <button class="modal-button ${this.options.danger ? 'danger' : 'primary'}" data-action="ok">
                    ${this.options.okText || 'OK'}
                </button>
            </div>
        `;

        this.setupEventListeners();
    }

    renderInfo() {
        this.dialog.innerHTML = `
            <div class="modal-header">
                <i class="fas fa-info-circle"></i>
                <span>${this.options.title}</span>
            </div>
            <div class="modal-content">
                <p>${this.options.message}</p>
            </div>
            <div class="modal-footer">
                <button class="modal-button primary" data-action="ok">OK</button>
            </div>
        `;

        this.setupEventListeners();
    }

    renderFilePicker() {
        const files = this.options.files || [];
        const filesList = files.map(file => `
            <div class="file-picker-item" data-path="${file.path}" data-type="${file.type}">
                <i class="file-picker-icon ${window.fileSystem.getFileIcon(file)}"></i>
                <span>${file.name}</span>
            </div>
        `).join('');

        this.dialog.innerHTML = `
            <div class="modal-header">
                <i class="fas fa-folder-open"></i>
                <span>${this.options.title}</span>
            </div>
            <div class="modal-content">
                <p>${this.options.message}</p>
                <div class="file-picker-list">
                    ${filesList || '<p style="padding: 20px; text-align: center; color: rgba(255,255,255,0.5);">No files found</p>'}
                </div>
            </div>
            <div class="modal-footer">
                <button class="modal-button secondary" data-action="cancel">Cancel</button>
                <button class="modal-button primary" data-action="ok" disabled>Open</button>
            </div>
        `;

        this.setupFilePickerEvents();
        this.setupEventListeners();
    }

    renderCustom() {
        this.dialog.innerHTML = this.options.content;
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Button clicks
        this.dialog.addEventListener('click', (e) => {
            const action = e.target.dataset.action;
            if (action) {
                this.handleAction(action);
            }
        });

        // Enter key for inputs
        if (this.inputElement) {
            this.inputElement.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.handleAction('ok');
                }
            });
        }

        // Click outside to close (for non-critical dialogs)
        if (this.options.type === 'info') {
            this.overlay.addEventListener('click', (e) => {
                if (e.target === this.overlay) {
                    this.handleAction('cancel');
                }
            });
        }
    }

    setupFilePickerEvents() {
        const items = this.dialog.querySelectorAll('.file-picker-item');
        const okButton = this.dialog.querySelector('[data-action="ok"]');
        let selectedFile = null;

        items.forEach(item => {
            item.addEventListener('click', () => {
                // Remove previous selection
                items.forEach(i => i.classList.remove('selected'));
                
                // Select this item
                item.classList.add('selected');
                selectedFile = {
                    path: item.dataset.path,
                    type: item.dataset.type,
                    name: item.textContent.trim()
                };
                
                okButton.disabled = false;
            });

            item.addEventListener('dblclick', () => {
                selectedFile = {
                    path: item.dataset.path,
                    type: item.dataset.type,
                    name: item.textContent.trim()
                };
                this.handleAction('ok');
            });
        });

        // Store selected file for retrieval
        this.selectedFile = () => selectedFile;
    }

    handleKeyboard() {
        this.keyHandler = (e) => {
            if (e.key === 'Escape') {
                this.handleAction('cancel');
            }
        };
        document.addEventListener('keydown', this.keyHandler);
    }

    handleAction(action) {
        let result = null;

        switch (action) {
            case 'ok':
                if (this.options.type === 'prompt') {
                    result = this.inputElement.value;
                } else if (this.options.type === 'file-picker') {
                    result = this.selectedFile ? this.selectedFile() : null;
                    if (!result) return; // Don't close if no file selected
                } else {
                    result = true;
                }
                this.resolve(result);
                break;
            case 'cancel':
                this.reject(new Error('User cancelled'));
                break;
            default:
                if (this.options.onAction) {
                    this.options.onAction(action);
                }
                return;
        }

        this.close();
    }

    close() {
        if (this.keyHandler) {
            document.removeEventListener('keydown', this.keyHandler);
        }
        
        this.overlay.style.animation = 'fadeOut 0.2s ease-in';
        setTimeout(() => {
            if (this.overlay && this.overlay.parentNode) {
                this.overlay.parentNode.removeChild(this.overlay);
            }
        }, 200);
    }

    // Static convenience methods
    static async prompt(title, message, defaultValue = '', placeholder = '') {
        return Modal.show({
            type: 'prompt',
            title,
            message,
            defaultValue,
            placeholder
        });
    }

    static async confirm(title, message, options = {}) {
        return Modal.show({
            type: 'confirm',
            title,
            message,
            danger: options.danger || false,
            okText: options.okText || 'OK'
        });
    }

    static async alert(title, message) {
        return Modal.show({
            type: 'info',
            title,
            message
        });
    }

    static async filePicker(title, message, files) {
        return Modal.show({
            type: 'file-picker',
            title,
            message,
            files
        });
    }
}

// Add fadeOut animation
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        from { opacity: 1; }
        to { opacity: 0; }
    }
`;
document.head.appendChild(style);

// Global modal instance
window.Modal = Modal;
