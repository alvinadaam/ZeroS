// Window Manager
class WindowManager {
    constructor() {
        this.windows = new Map();
        this.activeWindow = null;
        this.zIndex = 1000;
        this.windowIdCounter = 0;
        this.container = document.getElementById('windows-container');
        this.taskbarApps = document.getElementById('taskbar-apps');
        
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        // Global click handler for window focus
        document.addEventListener('click', (e) => {
            const window = e.target.closest('.window');
            if (window) {
                this.focusWindow(window.dataset.windowId);
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.altKey) {
                switch (e.key.toLowerCase()) {
                    case 't':
                        e.preventDefault();
                        window.appManager.openApp('terminal');
                        break;
                    case 'f':
                        e.preventDefault();
                        window.appManager.openApp('file-manager');
                        break;
                    case 'e':
                        e.preventDefault();
                        window.appManager.openApp('text-editor');
                        break;
                }
            }
        });
    }

    createWindow(appId, title, content, options = {}) {
        const windowId = `window-${++this.windowIdCounter}`;
        
        const defaultOptions = {
            width: 800,
            height: 600,
            x: 50 + (this.windowIdCounter * 30),
            y: 50 + (this.windowIdCounter * 30),
            minWidth: 400,
            minHeight: 300,
            resizable: true,
            maximizable: true,
            minimizable: true,
            icon: 'fas fa-window-maximize'
        };

        const config = { ...defaultOptions, ...options };

        // Create window element
        const windowElement = document.createElement('div');
        windowElement.className = 'window opening';
        windowElement.dataset.windowId = windowId;
        windowElement.dataset.appId = appId;
        windowElement.style.width = config.width + 'px';
        windowElement.style.height = config.height + 'px';
        windowElement.style.left = config.x + 'px';
        windowElement.style.top = config.y + 'px';
        windowElement.style.zIndex = ++this.zIndex;

        // Create window structure
        windowElement.innerHTML = `
            <div class="window-header">
                <div class="window-title">
                    <i class="${config.icon}"></i>
                    <span>${title}</span>
                </div>
                <div class="window-controls">
                    ${config.minimizable ? '<button class="window-control minimize" title="Minimize"><i class="fas fa-minus"></i></button>' : ''}
                    ${config.maximizable ? '<button class="window-control maximize" title="Maximize"><i class="fas fa-expand"></i></button>' : ''}
                    <button class="window-control close" title="Close"><i class="fas fa-times"></i></button>
                </div>
            </div>
            <div class="window-content">
                ${content}
            </div>
        `;

        // Add resize handles if resizable
        if (config.resizable) {
            const resizeHandles = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
            resizeHandles.forEach(direction => {
                const handle = document.createElement('div');
                handle.className = `resize-handle ${direction}`;
                windowElement.appendChild(handle);
            });
        }

        // Add to container
        this.container.appendChild(windowElement);

        // Store window data
        const windowData = {
            id: windowId,
            appId: appId,
            element: windowElement,
            title: title,
            config: config,
            isMaximized: false,
            isMinimized: false,
            originalBounds: null
        };

        this.windows.set(windowId, windowData);

        // Add taskbar entry
        this.addTaskbarEntry(windowData);

        // Set up event listeners
        this.setupWindowEventListeners(windowData);

        // Focus the new window
        this.focusWindow(windowId);

        // Remove opening animation class
        setTimeout(() => {
            windowElement.classList.remove('opening');
        }, 300);

        return windowId;
    }

    setupWindowEventListeners(windowData) {
        const { element, id } = windowData;
        const header = element.querySelector('.window-header');
        const minimizeBtn = element.querySelector('.window-control.minimize');
        const maximizeBtn = element.querySelector('.window-control.maximize');
        const closeBtn = element.querySelector('.window-control.close');

        // Window controls
        if (minimizeBtn) {
            minimizeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.minimizeWindow(id);
            });
        }

        if (maximizeBtn) {
            maximizeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleMaximizeWindow(id);
            });
        }

        closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.closeWindow(id);
        });

        // Double-click to maximize
        header.addEventListener('dblclick', () => {
            if (windowData.config.maximizable) {
                this.toggleMaximizeWindow(id);
            }
        });

        // Dragging
        this.setupWindowDragging(windowData);

        // Resizing
        if (windowData.config.resizable) {
            this.setupWindowResizing(windowData);
        }
    }

    setupWindowDragging(windowData) {
        const { element, id } = windowData;
        const header = element.querySelector('.window-header');
        let isDragging = false;
        let dragOffset = { x: 0, y: 0 };

        header.addEventListener('mousedown', (e) => {
            if (e.target.closest('.window-control')) return;
            
            isDragging = true;
            element.classList.add('dragging');
            this.focusWindow(id);

            const rect = element.getBoundingClientRect();
            dragOffset.x = e.clientX - rect.left;
            dragOffset.y = e.clientY - rect.top;

            e.preventDefault();
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging || windowData.isMaximized) return;

            const x = e.clientX - dragOffset.x;
            const y = e.clientY - dragOffset.y;

            // Constrain to viewport
            const maxX = window.innerWidth - element.offsetWidth;
            const maxY = window.innerHeight - element.offsetHeight - 48; // Account for taskbar

            element.style.left = Math.max(0, Math.min(maxX, x)) + 'px';
            element.style.top = Math.max(0, Math.min(maxY, y)) + 'px';
        });

        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                element.classList.remove('dragging');
            }
        });
    }

    setupWindowResizing(windowData) {
        const { element, config } = windowData;
        const resizeHandles = element.querySelectorAll('.resize-handle');
        let isResizing = false;
        let resizeData = null;

        resizeHandles.forEach(handle => {
            handle.addEventListener('mousedown', (e) => {
                isResizing = true;
                element.classList.add('resizing');
                
                const rect = element.getBoundingClientRect();
                const direction = handle.className.split(' ')[1];
                
                resizeData = {
                    direction,
                    startX: e.clientX,
                    startY: e.clientY,
                    startWidth: rect.width,
                    startHeight: rect.height,
                    startLeft: rect.left,
                    startTop: rect.top
                };

                e.preventDefault();
                e.stopPropagation();
            });
        });

        document.addEventListener('mousemove', (e) => {
            if (!isResizing || !resizeData) return;

            const deltaX = e.clientX - resizeData.startX;
            const deltaY = e.clientY - resizeData.startY;
            const { direction } = resizeData;

            let newWidth = resizeData.startWidth;
            let newHeight = resizeData.startHeight;
            let newLeft = resizeData.startLeft;
            let newTop = resizeData.startTop;

            // Calculate new dimensions based on resize direction
            if (direction.includes('e')) {
                newWidth = Math.max(config.minWidth, resizeData.startWidth + deltaX);
            }
            if (direction.includes('w')) {
                newWidth = Math.max(config.minWidth, resizeData.startWidth - deltaX);
                newLeft = resizeData.startLeft + (resizeData.startWidth - newWidth);
            }
            if (direction.includes('s')) {
                newHeight = Math.max(config.minHeight, resizeData.startHeight + deltaY);
            }
            if (direction.includes('n')) {
                newHeight = Math.max(config.minHeight, resizeData.startHeight - deltaY);
                newTop = resizeData.startTop + (resizeData.startHeight - newHeight);
            }

            // Apply constraints
            const maxWidth = window.innerWidth - newLeft;
            const maxHeight = window.innerHeight - newTop - 48;

            newWidth = Math.min(newWidth, maxWidth);
            newHeight = Math.min(newHeight, maxHeight);

            // Apply new dimensions
            element.style.width = newWidth + 'px';
            element.style.height = newHeight + 'px';
            element.style.left = newLeft + 'px';
            element.style.top = newTop + 'px';
        });

        document.addEventListener('mouseup', () => {
            if (isResizing) {
                isResizing = false;
                resizeData = null;
                element.classList.remove('resizing');
            }
        });
    }

    focusWindow(windowId) {
        // Unfocus all windows
        this.windows.forEach((windowData, id) => {
            windowData.element.classList.remove('focused');
            const taskbarEntry = document.querySelector(`[data-window-id="${id}"]`);
            if (taskbarEntry) {
                taskbarEntry.classList.remove('active');
            }
        });

        // Focus the selected window
        const windowData = this.windows.get(windowId);
        if (windowData && !windowData.isMinimized) {
            windowData.element.classList.add('focused');
            windowData.element.style.zIndex = ++this.zIndex;
            this.activeWindow = windowId;

            // Update taskbar
            const taskbarEntry = document.querySelector(`[data-window-id="${windowId}"]`);
            if (taskbarEntry) {
                taskbarEntry.classList.add('active');
            }
        }
    }

    minimizeWindow(windowId) {
        const windowData = this.windows.get(windowId);
        if (!windowData) return;

        windowData.element.classList.add('minimized');
        windowData.isMinimized = true;

        // If this was the active window, find another to focus
        if (this.activeWindow === windowId) {
            this.activeWindow = null;
            // Focus the next available window
            for (const [id, data] of this.windows) {
                if (!data.isMinimized && id !== windowId) {
                    this.focusWindow(id);
                    break;
                }
            }
        }

        // Update taskbar
        const taskbarEntry = document.querySelector(`[data-window-id="${windowId}"]`);
        if (taskbarEntry) {
            taskbarEntry.classList.remove('active');
        }
    }

    restoreWindow(windowId) {
        const windowData = this.windows.get(windowId);
        if (!windowData) return;

        windowData.element.classList.remove('minimized');
        windowData.isMinimized = false;
        this.focusWindow(windowId);
    }

    toggleMaximizeWindow(windowId) {
        const windowData = this.windows.get(windowId);
        if (!windowData) return;

        if (windowData.isMaximized) {
            // Restore
            if (windowData.originalBounds) {
                const { width, height, left, top } = windowData.originalBounds;
                windowData.element.style.width = width + 'px';
                windowData.element.style.height = height + 'px';
                windowData.element.style.left = left + 'px';
                windowData.element.style.top = top + 'px';
            }
            windowData.element.classList.remove('maximized');
            windowData.isMaximized = false;
            
            // Update maximize button icon
            const maximizeBtn = windowData.element.querySelector('.window-control.maximize i');
            if (maximizeBtn) {
                maximizeBtn.className = 'fas fa-expand';
            }
        } else {
            // Maximize
            const rect = windowData.element.getBoundingClientRect();
            windowData.originalBounds = {
                width: rect.width,
                height: rect.height,
                left: rect.left,
                top: rect.top
            };

            windowData.element.classList.add('maximized');
            windowData.isMaximized = true;
            
            // Update maximize button icon
            const maximizeBtn = windowData.element.querySelector('.window-control.maximize i');
            if (maximizeBtn) {
                maximizeBtn.className = 'fas fa-compress';
            }
        }
    }

    closeWindow(windowId) {
        const windowData = this.windows.get(windowId);
        if (!windowData) return;

        // Add closing animation
        windowData.element.classList.add('closing');

        // Remove after animation
        setTimeout(() => {
            // Remove from DOM
            windowData.element.remove();

            // Remove taskbar entry
            this.removeTaskbarEntry(windowId);

            // Remove from windows map
            this.windows.delete(windowId);

            // If this was the active window, focus another
            if (this.activeWindow === windowId) {
                this.activeWindow = null;
                for (const [id, data] of this.windows) {
                    if (!data.isMinimized) {
                        this.focusWindow(id);
                        break;
                    }
                }
            }

            // Notify app manager
            if (window.appManager) {
                window.appManager.onWindowClosed(windowData.appId, windowId);
            }
        }, 300);
    }

    addTaskbarEntry(windowData) {
        const entry = document.createElement('div');
        entry.className = 'taskbar-app';
        entry.dataset.windowId = windowData.id;
        entry.innerHTML = `
            <i class="${windowData.config.icon}"></i>
            <span>${windowData.title}</span>
        `;

        entry.addEventListener('click', () => {
            if (windowData.isMinimized) {
                this.restoreWindow(windowData.id);
            } else if (this.activeWindow === windowData.id) {
                this.minimizeWindow(windowData.id);
            } else {
                this.focusWindow(windowData.id);
            }
        });

        this.taskbarApps.appendChild(entry);
    }

    removeTaskbarEntry(windowId) {
        const entry = document.querySelector(`[data-window-id="${windowId}"]`);
        if (entry) {
            entry.remove();
        }
    }

    getWindow(windowId) {
        return this.windows.get(windowId);
    }

    getAllWindows() {
        return Array.from(this.windows.values());
    }

    getActiveWindow() {
        return this.activeWindow ? this.windows.get(this.activeWindow) : null;
    }

    closeAllWindows() {
        const windowIds = Array.from(this.windows.keys());
        windowIds.forEach(id => this.closeWindow(id));
    }
}

// Global window manager instance
window.windowManager = new WindowManager();
