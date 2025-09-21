// Desktop Environment
class Desktop {
    constructor() {
        this.bootScreen = document.getElementById('boot-screen');
        this.desktop = document.getElementById('desktop');
        this.startButton = document.getElementById('start-button');
        this.startMenu = document.getElementById('start-menu');
        this.clock = document.getElementById('clock');
        
        this.currentTheme = localStorage.getItem('miniOS_theme') || 'default';
        this.wallpapers = [
            'url(images/wallpaper1.jpg)',
            'url(images/wallpaper2.jpg)',
            'url(images/wallpaper3.jpg)',
            'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)'
        ];
        this.currentWallpaper = 0;
        
        // Initialize event bus namespace for desktop
        this.events = window.EventBus.namespace('desktop');
        
        // Initialize asynchronously
        this.initializeAsync();
    }

    async initializeAsync() {
        try {
            console.log('[Desktop] Starting async initialization...');
            
            // Wait for file system to be ready
            if (window.fileSystem) {
                await window.fileSystem.ensureReady();
                console.log('[Desktop] File system ready');
            }
            
            // Initialize immediately without boot screen for now
            this.initializeDesktop();
            console.log('[Desktop] Desktop initialized');
            
            this.initializeEventListeners();
            console.log('[Desktop] Event listeners initialized');
            
            this.initializeThemeSystem();
            console.log('[Desktop] Theme system initialized');
            
            this.setupEventBusListeners();
            console.log('[Desktop] Event bus listeners setup');
            
            this.startClock();
            console.log('[Desktop] Clock started');
            
            // Hide boot screen if it exists
            if (this.bootScreen) {
                this.hideBootScreen();
                console.log('[Desktop] Boot screen hidden');
            }
            
            console.log('[Desktop] Initialization complete!');
        } catch (error) {
            console.error('[Desktop] Initialization failed:', error);
        }
    }

    async initialize() {
        // Show boot screen and simulate loading
        await this.showBootScreen();
        
        // Initialize desktop
        this.initializeDesktop();
        this.initializeEventListeners();
        this.initializeThemeSystem();
        this.startClock();
        
        // Hide boot screen and show desktop
        this.hideBootScreen();
    }

    async showBootScreen() {
        const progressFill = document.querySelector('.progress-fill');
        const bootText = document.querySelector('.boot-text');
        
        const loadingSteps = [
            { text: 'Initializing system...', progress: 20 },
            { text: 'Loading file system...', progress: 40 },
            { text: 'Starting window manager...', progress: 60 },
            { text: 'Loading applications...', progress: 80 },
            { text: 'Ready!', progress: 100 }
        ];

        for (const step of loadingSteps) {
            bootText.textContent = step.text;
            progressFill.style.width = step.progress + '%';
            await this.delay(800);
        }
    }

    hideBootScreen() {
        this.bootScreen.style.opacity = '0';
        setTimeout(() => {
            this.bootScreen.style.display = 'none';
            this.desktop.classList.remove('hidden');
            this.desktop.classList.add('fade-in');
        }, 500);
    }

    initializeDesktop() {
        // Set up desktop icons
        const desktopIcons = document.querySelectorAll('.desktop-icon');
        desktopIcons.forEach(icon => {
            // Double-click to open
            icon.addEventListener('dblclick', () => {
                const appName = icon.dataset.app;
                if (appName) {
                    window.appManager.openApp(appName);
                }
            });

            // Right-click context menu for desktop icons
            icon.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.showDesktopIconContextMenu(e.clientX, e.clientY, icon);
            });

            // Add hover effects
            icon.addEventListener('mouseenter', () => {
                icon.style.transform = 'translateY(-2px) scale(1.05)';
            });

            icon.addEventListener('mouseleave', () => {
                icon.style.transform = 'translateY(0) scale(1)';
            });
        });
    }

    initializeEventListeners() {
        // Start button and menu
        this.startButton.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleStartMenu();
        });

        // Start menu items
        const startMenuItems = document.querySelectorAll('.start-menu-item[data-app]');
        startMenuItems.forEach(item => {
            item.addEventListener('click', () => {
                const appId = item.dataset.app;
                if (appId) {
                    window.appManager.openApp(appId);
                    this.hideStartMenu();
                }
            });
        });

        // Shutdown button
        const shutdownBtn = document.getElementById('shutdown-btn');
        shutdownBtn.addEventListener('click', () => {
            this.shutdown();
        });

        // Global click handler
        document.addEventListener('click', (e) => {
            // Hide start menu if clicking outside
            if (this.isStartMenuOpen && !e.target.closest('.start-menu') && !e.target.closest('.start-button')) {
                this.hideStartMenu();
            }

            // Hide context menu
            ContextMenu.remove();
        });

        // Context menu handling
        this.desktop.addEventListener('contextmenu', (e) => {
            e.preventDefault(); // Always prevent default browser menu
            
            // Don't show context menu on desktop icons or windows
            if (e.target.closest('.desktop-icon') || 
                e.target.closest('.window') || 
                e.target.closest('.taskbar') ||
                e.target.closest('.start-menu')) {
                return;
            }
            
            this.showContextMenu(e.clientX, e.clientY);
        });

        // Prevent default context menu on all other elements but allow our custom ones
        document.addEventListener('contextmenu', (e) => {
            // Don't prevent if it's already handled by desktop or apps
            if (e.target.closest('#desktop') || e.target.closest('.window-content')) {
                return; // Let desktop and app handlers deal with it
            }
            
            // Prevent default browser context menu on other elements
            e.preventDefault();
            e.stopPropagation();
            return false;
        });


        // Prevent context menu on UI elements
        document.querySelectorAll('.taskbar, .window, .start-menu').forEach(element => {
            element.addEventListener('contextmenu', (e) => {
                e.stopPropagation();
            });
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Alt + F4 to close active window
            if (e.altKey && e.key === 'F4') {
                e.preventDefault();
                const activeWindow = window.windowManager.getActiveWindow();
                if (activeWindow) {
                    window.windowManager.closeWindow(activeWindow.id);
                }
            }

            // Windows key to toggle start menu
            if (e.key === 'Meta' || e.key === 'OS') {
                e.preventDefault();
                this.toggleStartMenu();
            }

            // Escape to close start menu
            if (e.key === 'Escape') {
                if (this.isStartMenuOpen) {
                    this.hideStartMenu();
                }
            }
        });

        // Window resize handler
        window.addEventListener('resize', () => {
            this.handleWindowResize();
        });
    }

    initializeThemeSystem() {
        // Create theme toggle button
        const themeToggle = document.createElement('button');
        themeToggle.className = 'theme-toggle';
        themeToggle.innerHTML = '<i class="fas fa-palette"></i>';
        themeToggle.title = 'Change Theme';
        document.body.appendChild(themeToggle);

        // Create theme selector
        const themeSelector = document.createElement('div');
        themeSelector.className = 'theme-selector hidden';
        themeSelector.innerHTML = `
            <div class="theme-selector-title">
                <i class="fas fa-palette"></i>
                Choose Theme
            </div>
            <div class="theme-option active" data-theme="dark">
                <div class="theme-preview dark"></div>
                <span>Dark (Default)</span>
            </div>
            <div class="theme-option" data-theme="matrix">
                <div class="theme-preview matrix"></div>
                <span>Matrix</span>
            </div>
            <div class="theme-option" data-theme="retro">
                <div class="theme-preview retro"></div>
                <span>Retro</span>
            </div>
            <div class="theme-option" data-theme="ubuntu">
                <div class="theme-preview ubuntu"></div>
                <span>Ubuntu</span>
            </div>
            <div class="theme-option" data-theme="terminal">
                <div class="theme-preview terminal"></div>
                <span>Terminal</span>
            </div>
            <div class="theme-option" data-theme="blue">
                <div class="theme-preview blue"></div>
                <span>Blue</span>
            </div>
        `;
        document.body.appendChild(themeSelector);

        // Theme toggle functionality
        themeToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            themeSelector.classList.toggle('hidden');
        });

        // Theme selection
        const themeOptions = themeSelector.querySelectorAll('.theme-option');
        themeOptions.forEach(option => {
            option.addEventListener('click', () => {
                const theme = option.dataset.theme;
                this.setTheme(theme);
                
                // Update active state
                themeOptions.forEach(opt => opt.classList.remove('active'));
                option.classList.add('active');
                
                // Hide selector
                themeSelector.classList.add('hidden');
            });
        });

        // Hide theme selector when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.theme-selector') && !e.target.closest('.theme-toggle')) {
                themeSelector.classList.add('hidden');
            }
        });

        // Load saved theme
        const savedTheme = localStorage.getItem('miniOS_theme') || 'dark';
        this.setTheme(savedTheme);
    }

    setTheme(themeName) {
        // Remove existing theme classes
        document.body.classList.remove('theme-matrix', 'theme-retro', 'theme-ubuntu', 'theme-terminal', 'theme-blue');
        
        // Add new theme class
        if (themeName !== 'dark') {
            document.body.classList.add(`theme-${themeName}`);
        }
        
        // Add transition class temporarily
        document.body.classList.add('theme-transition');
        setTimeout(() => {
            document.body.classList.remove('theme-transition');
        }, 300);

        this.currentTheme = themeName;
        localStorage.setItem('miniOS_theme', themeName);
    }

    startClock() {
        const updateClock = () => {
            const now = new Date();
            const timeString = now.toLocaleTimeString([], { 
                hour: '2-digit', 
                minute: '2-digit',
                hour12: false 
            });
            this.clock.textContent = timeString;
        };

        updateClock();
        setInterval(updateClock, 1000);
    }

    toggleStartMenu() {
        if (this.isStartMenuOpen) {
            this.hideStartMenu();
        } else {
            this.showStartMenu();
        }
    }

    showStartMenu() {
        this.startMenu.classList.remove('hidden');
        this.startMenu.classList.add('fade-in');
        this.isStartMenuOpen = true;
        this.startButton.classList.add('active');
    }

    hideStartMenu() {
        this.startMenu.classList.add('fade-out');
        setTimeout(() => {
            this.startMenu.classList.add('hidden');
            this.startMenu.classList.remove('fade-in', 'fade-out');
        }, 200);
        this.isStartMenuOpen = false;
        this.startButton.classList.remove('active');
    }

    showContextMenu(x, y) {
        // Define desktop context menu items with icons and separators
        const items = [
            { label: 'Refresh', icon: 'sync', action: 'refresh' },
            { label: 'New Folder', icon: 'folder-plus', action: 'new-folder' },
            { label: 'New File', icon: 'file-plus', action: 'new-file' },
            'separator',
            { label: 'Properties', icon: 'cog', action: 'properties' }
        ];
        
        ContextMenu.show({
            x, y,
            items,
            onSelect: (action) => this.handleContextMenuAction(action),
            context: 'desktop'
        });
    }

    showDesktopIconContextMenu(x, y, icon) {
        const appName = icon.dataset.app;
        const appTitle = icon.querySelector('.icon-label')?.textContent || appName;
        
        const items = [
            { label: 'Open', icon: 'play', action: 'open' },
            'separator',
            { label: 'Properties', icon: 'info-circle', action: 'properties' }
        ];
        
        ContextMenu.show({
            x, y,
            items,
            onSelect: (action) => this.handleDesktopIconAction(action, icon),
            context: 'desktop-icon'
        });
    }

    handleDesktopIconAction(action, icon) {
        const appName = icon.dataset.app;
        
        switch (action) {
            case 'open':
                if (appName) {
                    window.appManager.openApp(appName);
                }
                break;
            case 'properties':
                const appTitle = icon.querySelector('.icon-label')?.textContent || appName;
                window.Modal.alert('Application Properties', `Application: ${appTitle}\nType: Desktop Application\nExecutable: ${appName}.js`);
                break;
        }
    }

    initializeThemeSystem() {
    // Create theme toggle button
    const themeToggle = document.createElement('button');
    themeToggle.className = 'theme-toggle';
    themeToggle.innerHTML = '<i class="fas fa-palette"></i>';
    themeToggle.title = 'Change Theme';
    document.body.appendChild(themeToggle);

    // Create theme selector
    const themeSelector = document.createElement('div');
    themeSelector.className = 'theme-selector hidden';
    themeSelector.innerHTML = `
        <div class="theme-selector-title">
            <i class="fas fa-palette"></i>
            Choose Theme
        </div>
        <div class="theme-option active" data-theme="dark">
            <div class="theme-preview dark"></div>
            <span>Dark (Default)</span>
        </div>
        <div class="theme-option" data-theme="matrix">
            <div class="theme-preview matrix"></div>
            <span>Matrix</span>
        </div>
        <div class="theme-option" data-theme="retro">
            <div class="theme-preview retro"></div>
            <span>Retro</span>
        </div>
        <div class="theme-option" data-theme="ubuntu">
            <div class="theme-preview ubuntu"></div>
            <span>Ubuntu</span>
        </div>
        <div class="theme-option" data-theme="terminal">
            <div class="theme-preview terminal"></div>
            <span>Terminal</span>
        </div>
        <div class="theme-option" data-theme="blue">
            <div class="theme-preview blue"></div>
            <span>Blue</span>
        </div>
    `;
    document.body.appendChild(themeSelector);

    // Theme toggle functionality
    themeToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        themeSelector.classList.toggle('hidden');
    });

    // Theme selection functionality
    themeSelector.addEventListener('click', (e) => {
        const themeOption = e.target.closest('.theme-option');
        if (themeOption) {
            const theme = themeOption.dataset.theme;
            this.setTheme(theme);
            
            // Update active state
            themeSelector.querySelectorAll('.theme-option').forEach(opt => opt.classList.remove('active'));
            themeOption.classList.add('active');
            
            // Hide selector
            themeSelector.classList.add('hidden');
        }
    });

    // Hide theme selector when clicking outside
    document.addEventListener('click', (e) => {
        if (!themeSelector.contains(e.target) && !themeToggle.contains(e.target)) {
            themeSelector.classList.add('hidden');
        }
    });
}

    handleContextMenuAction(action) {
        switch (action) {
            case 'refresh':
                this.refreshDesktop();
                break;
            case 'new-folder':
                this.createNewFolder();
                break;
            case 'new-file':
                this.createNewFile();
                break;
            case 'properties':
                this.showDesktopProperties();
                break;
        }
    }

    refreshDesktop() {
        // Focus window to receive keyboard events
        this.desktop.setAttribute('tabindex', '0');
        this.desktop.focus();
    }

    setupEventBusListeners() {
        // Listen for system events
        this.events.on('theme:changed', (themeData) => {
            this.currentTheme = themeData.theme;
            this.applyTheme();
        });

        this.events.on('notification:show', (data) => {
            this.showNotification(data.message, data.type);
        });

        this.events.on('app:opened', (data) => {
            console.log(`[Desktop] App opened: ${data.appName}`);
        });

        this.events.on('app:closed', (data) => {
            console.log(`[Desktop] App closed: ${data.appName}`);
        });

        // Listen for performance events
        window.EventBus.on('performance:slow-event', (data) => {
            if (data.processingTime > 50) {
                console.warn(`[Performance] Slow event detected: ${data.eventName} took ${data.processingTime.toFixed(2)}ms`);
            }
        });
    }

    async createNewFolder() {
        try {
            const name = await window.Modal.prompt(
                'Create New Folder',
                'Enter folder name:',
                'New Folder'
            );
            
            try {
                await window.fileSystem.createDirectory('/home/user/Desktop', name);
                this.showNotification('Folder created successfully', 'success');
            } catch (error) {
                this.showNotification('Failed to create folder: ' + error.message, 'error');
            }
        } catch (error) {
            // User cancelled
        }
    }

    async createNewFile() {
        try {
            const name = await window.Modal.prompt(
                'Create New File',
                'Enter file name:',
                'new-file.txt'
            );
            
            try {
                await window.fileSystem.createFile('/home/user/Desktop', name, '');
                this.showNotification('File created successfully', 'success');
            } catch (error) {
                this.showNotification('Failed to create file: ' + error.message, 'error');
            }
        } catch (error) {
            // User cancelled
        }
    }

    showDesktopProperties() {
        const properties = {
            'Operating System': 'MiniOS 1.0',
            'Theme': this.currentTheme,
            'Screen Resolution': `${window.innerWidth}x${window.innerHeight}`,
            'Running Applications': window.windowManager.getAllWindows().length,
            'File System': 'Virtual FS',
            'Storage': this.getStorageInfo()
        };

        let content = '<div style="padding: 20px; font-family: monospace;">';
        content += '<h3 style="color: var(--accent-color); margin-bottom: 15px;">Desktop Properties</h3>';
        
        for (const [key, value] of Object.entries(properties)) {
            content += `<div style="margin-bottom: 8px;"><strong>${key}:</strong> ${value}</div>`;
        }
        
        content += '</div>';

        window.appManager.openApp('text-editor', {
            fileName: 'Desktop Properties',
            content: content.replace(/<[^>]*>/g, '\n').replace(/&nbsp;/g, ' ')
        });
    }

    getStorageInfo() {
        try {
            const used = JSON.stringify(localStorage).length;
            const quota = 5 * 1024 * 1024; // Approximate 5MB quota
            const usedMB = (used / 1024 / 1024).toFixed(2);
            const quotaMB = (quota / 1024 / 1024).toFixed(0);
            return `${usedMB}MB / ${quotaMB}MB`;
        } catch (error) {
            return 'Unknown';
        }
    }

    getNotificationIcon(type) {
        const icons = {
            'info': 'info-circle',
            'success': 'check-circle',
            'warning': 'exclamation-triangle',
            'error': 'times-circle',
            'danger': 'times-circle'
        };
        return icons[type] || 'info-circle';
    }

    showNotification(message, type = 'info', duration = 3000) {
        // Emit notification event
        if (this.events) {
            this.events.emit('notification:created', { message, type, duration });
        }

        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            background: var(--secondary-bg);
            border: 1px solid var(--border-color);
            border-radius: 6px;
            color: var(--text-primary);
            box-shadow: 0 4px 16px var(--shadow-color);
            z-index: 10000;
            transform: translateX(100%);
            transition: transform 0.3s ease;
        `;
        
        notification.innerHTML = `
            <i class="fas fa-${this.getNotificationIcon(type)}"></i>
            <span>${message}</span>
        `;

        document.body.appendChild(notification);

        // Trigger animation
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 10);

        // Auto remove
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
                if (this.events) {
                    this.events.emit('notification:removed', { message, type });
                }
            }, 300);
        }, duration);
    }

    handleWindowResize() {
        // Adjust window positions if they're off screen
        const windows = window.windowManager.getAllWindows();
        windows.forEach(windowData => {
            const element = windowData.element;
            const rect = element.getBoundingClientRect();
            
            if (rect.left > window.innerWidth - 100) {
                element.style.left = (window.innerWidth - element.offsetWidth) + 'px';
            }
            if (rect.top > window.innerHeight - 100) {
                element.style.top = (window.innerHeight - element.offsetHeight - 48) + 'px';
            }
        });
    }

    async shutdown() {
        try {
            await window.Modal.confirm(
                'Shutdown System',
                'Are you sure you want to shutdown MiniOS?',
                { danger: true, okText: 'Shutdown' }
            );
            // Close all windows
            window.windowManager.closeAllWindows();
            
            // Show shutdown screen
            const shutdownScreen = document.createElement('div');
            shutdownScreen.className = 'boot-screen';
            shutdownScreen.innerHTML = `
                <div class="boot-content">
                    <div class="boot-logo">
                        <i class="fas fa-power-off"></i>
                        <h1>Shutting Down...</h1>
                    </div>
                    <div class="boot-progress">
                        <p class="boot-text">Thank you for using MiniOS!</p>
                    </div>
                </div>
            `;
            document.body.appendChild(shutdownScreen);
            
            // Simulate shutdown
            setTimeout(() => {
                document.body.innerHTML = `
                    <div style="
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        height: 100vh;
                        background: #000;
                        color: #00ff41;
                        font-family: 'Ubuntu Mono', monospace;
                        flex-direction: column;
                        gap: 20px;
                    ">
                        <i class="fas fa-power-off" style="font-size: 4rem;"></i>
                        <h1>System Halted</h1>
                        <p>You can safely close this tab</p>
                        <button onclick="location.reload()" style="
                            padding: 10px 20px;
                            background: #00ff41;
                            color: #000;
                            border: none;
                            border-radius: 4px;
                            cursor: pointer;
                            font-size: 1rem;
                        ">Restart</button>
                    </div>
                `;
            }, 2000);
        } catch (error) {
            // User cancelled shutdown
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Add notification animations
const notificationStyle = document.createElement('style');
notificationStyle.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(notificationStyle);

// Initialize desktop when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.desktop = new Desktop();
});
