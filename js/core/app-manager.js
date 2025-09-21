// Application Manager
class AppManager {
    constructor() {
        this.apps = new Map();
        this.runningApps = new Map();
        this.registerDefaultApps();
    }

    registerDefaultApps() {
        // Register all default applications
        this.registerApp('file-manager', {
            name: 'File Manager',
            icon: 'fas fa-folder',
            description: 'Browse and manage files',
            singleton: false,
            defaultSize: { width: 900, height: 600 },
            minSize: { width: 600, height: 400 }
        });

        this.registerApp('text-editor', {
            name: 'Text Editor',
            icon: 'fas fa-file-text',
            description: 'Create and edit text files',
            singleton: false,
            defaultSize: { width: 800, height: 600 },
            minSize: { width: 500, height: 400 }
        });

        this.registerApp('calculator', {
            name: 'Calculator',
            icon: 'fas fa-calculator',
            description: 'Perform calculations',
            singleton: true,
            defaultSize: { width: 350, height: 500 },
            minSize: { width: 300, height: 450 },
            resizable: false
        });

        this.registerApp('terminal', {
            name: 'Terminal',
            icon: 'fas fa-terminal',
            description: 'Command line interface',
            singleton: false,
            defaultSize: { width: 800, height: 500 },
            minSize: { width: 600, height: 300 }
        });

        this.registerApp('browser', {
            name: 'Browser',
            icon: 'fas fa-globe',
            description: 'Web browser',
            singleton: false,
            defaultSize: { width: 1000, height: 700 },
            minSize: { width: 600, height: 400 }
        });

        this.registerApp('music-player', {
            name: 'Music Player',
            icon: 'fas fa-music',
            description: 'Play music files',
            singleton: true,
            defaultSize: { width: 400, height: 600 },
            minSize: { width: 350, height: 500 }
        });
    }

    registerApp(appId, config) {
        this.apps.set(appId, {
            id: appId,
            ...config,
            instances: []
        });
    }

    async openApp(appId, args = {}) {
        const appConfig = this.apps.get(appId);
        if (!appConfig) {
            console.error(`App not found: ${appId}`);
            return null;
        }

        // Check if app is singleton and already running
        if (appConfig.singleton && appConfig.instances.length > 0) {
            const existingInstance = appConfig.instances[0];
            window.windowManager.focusWindow(existingInstance.windowId);
            return existingInstance.windowId;
        }

        try {
            // Load app content
            const content = await this.loadAppContent(appId, args);
            
            // Create window
            const windowOptions = {
                width: appConfig.defaultSize.width,
                height: appConfig.defaultSize.height,
                minWidth: appConfig.minSize.width,
                minHeight: appConfig.minSize.height,
                resizable: appConfig.resizable !== false,
                icon: appConfig.icon
            };

            const windowId = window.windowManager.createWindow(
                appId,
                appConfig.name,
                content,
                windowOptions
            );

            // Create app instance
            const instance = {
                appId: appId,
                windowId: windowId,
                args: args,
                createdAt: Date.now()
            };

            // Store instance
            appConfig.instances.push(instance);
            this.runningApps.set(windowId, instance);

            // Initialize app-specific functionality
            this.initializeApp(appId, windowId, args);

            return windowId;
        } catch (error) {
            console.error(`Failed to open app ${appId}:`, error);
            return null;
        }
    }

    async loadAppContent(appId, args) {
        switch (appId) {
            case 'file-manager':
                return this.createFileManagerContent(args);
            case 'text-editor':
                return this.createTextEditorContent(args);
            case 'calculator':
                return this.createCalculatorContent();
            case 'terminal':
                return this.createTerminalContent();
            case 'browser':
                return this.createBrowserContent(args);
            case 'music-player':
                return this.createMusicPlayerContent();
            default:
                return '<div class="app-error">App not implemented yet</div>';
        }
    }

    createFileManagerContent(args) {
        const currentPath = args.path || window.fileSystem.getCurrentPath();
        return `
            <div class="file-manager">
                <div class="file-manager-toolbar">
                    <button class="toolbar-button" id="fm-back" title="Back">
                        <i class="fas fa-arrow-left"></i>
                    </button>
                    <button class="toolbar-button" id="fm-forward" title="Forward">
                        <i class="fas fa-arrow-right"></i>
                    </button>
                    <button class="toolbar-button" id="fm-up" title="Up">
                        <i class="fas fa-arrow-up"></i>
                    </button>
                    <button class="toolbar-button" id="fm-home" title="Home">
                        <i class="fas fa-home"></i>
                    </button>
                    <input type="text" class="address-bar" id="fm-address" value="${currentPath}" placeholder="Enter path...">
                    <button class="toolbar-button" id="fm-refresh" title="Refresh">
                        <i class="fas fa-sync"></i>
                    </button>
                </div>
                <div class="breadcrumb-nav" id="fm-breadcrumb">
                    <!-- Breadcrumb will be populated here -->
                </div>
                <div class="file-manager-content">
                    <div class="file-sidebar">
                        <div class="sidebar-section">
                            <div class="sidebar-title">Quick Access</div>
                            <div class="sidebar-item" data-path="/home/user">
                                <i class="fas fa-home"></i>
                                <span>Home</span>
                            </div>
                            <div class="sidebar-item" data-path="/home/user/Desktop">
                                <i class="fas fa-desktop"></i>
                                <span>Desktop</span>
                            </div>
                            <div class="sidebar-item" data-path="/home/user/Documents">
                                <i class="fas fa-file-text"></i>
                                <span>Documents</span>
                            </div>
                            <div class="sidebar-item" data-path="/home/user/Downloads">
                                <i class="fas fa-download"></i>
                                <span>Downloads</span>
                            </div>
                            <div class="sidebar-item" data-path="/home/user/Music">
                                <i class="fas fa-music"></i>
                                <span>Music</span>
                            </div>
                            <div class="sidebar-item" data-path="/home/user/Pictures">
                                <i class="fas fa-image"></i>
                                <span>Pictures</span>
                            </div>
                            <div class="sidebar-item" data-path="/home/user/Videos">
                                <i class="fas fa-video"></i>
                                <span>Videos</span>
                            </div>
                        </div>
                    </div>
                    <div class="file-list">
                        <div class="file-grid" id="fm-file-grid">
                            <!-- Files will be loaded here -->
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    createTextEditorContent(args) {
        const fileName = args.fileName || 'Untitled';
        const content = args.content || '';
        return `
            <div class="text-editor">
                <div class="text-editor-toolbar">
                    <button class="toolbar-button" id="te-new" title="New File">
                        <i class="fas fa-file"></i>
                        <span>New</span>
                    </button>
                    <button class="toolbar-button" id="te-open" title="Open File">
                        <i class="fas fa-folder-open"></i>
                        <span>Open</span>
                    </button>
                    <button class="toolbar-button" id="te-save" title="Save File">
                        <i class="fas fa-save"></i>
                        <span>Save</span>
                    </button>
                    <div class="toolbar-separator"></div>
                    <button class="toolbar-button" id="te-undo" title="Undo">
                        <i class="fas fa-undo"></i>
                    </button>
                    <button class="toolbar-button" id="te-redo" title="Redo">
                        <i class="fas fa-redo"></i>
                    </button>
                    <div class="toolbar-separator"></div>
                    <button class="toolbar-button" id="te-find" title="Find">
                        <i class="fas fa-search"></i>
                        <span>Find</span>
                    </button>
                    <button class="toolbar-button" id="te-replace" title="Replace">
                        <i class="fas fa-exchange-alt"></i>
                        <span>Replace</span>
                    </button>
                </div>
                <div class="editor-content">
                    <div class="line-numbers" id="te-line-numbers"></div>
                    <textarea class="editor-textarea" id="te-textarea" placeholder="Start typing...">${content}</textarea>
                </div>
                <div class="window-status">
                    <div class="status-left">
                        <span id="te-file-name">${fileName}</span>
                        <span id="te-modified" class="hidden">●</span>
                    </div>
                    <div class="status-right">
                        <span id="te-cursor-pos">Line 1, Column 1</span>
                        <span id="te-char-count">0 characters</span>
                    </div>
                </div>
            </div>
        `;
    }

    createCalculatorContent() {
        return `
            <div class="calculator">
                <div class="calc-display" id="calc-display">0</div>
                <div class="calc-buttons">
                    <button class="calc-button clear" data-action="clear">C</button>
                    <button class="calc-button clear" data-action="clear-entry">CE</button>
                    <button class="calc-button" data-action="backspace">⌫</button>
                    <button class="calc-button operator" data-action="divide">÷</button>
                    
                    <button class="calc-button" data-value="7">7</button>
                    <button class="calc-button" data-value="8">8</button>
                    <button class="calc-button" data-value="9">9</button>
                    <button class="calc-button operator" data-action="multiply">×</button>
                    
                    <button class="calc-button" data-value="4">4</button>
                    <button class="calc-button" data-value="5">5</button>
                    <button class="calc-button" data-value="6">6</button>
                    <button class="calc-button operator" data-action="subtract">−</button>
                    
                    <button class="calc-button" data-value="1">1</button>
                    <button class="calc-button" data-value="2">2</button>
                    <button class="calc-button" data-value="3">3</button>
                    <button class="calc-button operator" data-action="add">+</button>
                    
                    <button class="calc-button" data-value="0" style="grid-column: span 2;">0</button>
                    <button class="calc-button" data-action="decimal">.</button>
                    <button class="calc-button equals" data-action="equals">=</button>
                </div>
            </div>
        `;
    }

    createTerminalContent() {
        return `
            <div class="terminal">
                <div class="terminal-output" id="terminal-output">
                    <!-- Terminal content will be populated by the app -->
                </div>
                <div class="terminal-input-line">
                    <span class="terminal-prompt-text">user@zeros:~$</span>
                    <input type="text" class="terminal-input" id="terminal-input" autocomplete="off" spellcheck="false">
                    <span class="terminal-cursor"></span>
                </div>
            </div>
        `;
    }

    createBrowserContent(args) {
        const initialUrl = args.url || 'about:blank';
        return `
            <div class="browser">
                <div class="browser-toolbar">
                    <div class="browser-nav-buttons">
                        <button class="nav-button" id="browser-back" title="Back" disabled>
                            <i class="fas fa-arrow-left"></i>
                        </button>
                        <button class="nav-button" id="browser-forward" title="Forward" disabled>
                            <i class="fas fa-arrow-right"></i>
                        </button>
                        <button class="nav-button" id="browser-refresh" title="Refresh">
                            <i class="fas fa-sync"></i>
                        </button>
                        <button class="nav-button" id="browser-home" title="Home">
                            <i class="fas fa-home"></i>
                        </button>
                    </div>
                    <input type="text" class="url-bar" id="browser-url" value="${initialUrl}" placeholder="Enter URL or search...">
                    <button class="nav-button" id="browser-go" title="Go">
                        <i class="fas fa-arrow-right"></i>
                    </button>
                </div>
                <div class="browser-content">
                    <div class="browser-loading hidden" id="browser-loading">
                        <i class="fas fa-spinner fa-spin"></i>
                        <span>Loading...</span>
                    </div>
                    <iframe class="browser-iframe" id="browser-iframe" src="${initialUrl}"></iframe>
                </div>
            </div>
        `;
    }

    createMusicPlayerContent() {
        return `
            <div class="music-player">
                <div class="player-display">
                    <div class="album-art">
                        <i class="fas fa-music"></i>
                    </div>
                    <div class="track-info">
                        <div class="track-title" id="mp-track-title">No track selected</div>
                        <div class="track-artist" id="mp-track-artist">Unknown Artist</div>
                    </div>
                    <div class="progress-container">
                        <div class="progress-bar-container" id="mp-progress-container">
                            <div class="progress-bar-fill" id="mp-progress-fill"></div>
                        </div>
                        <div class="time-display">
                            <span id="mp-current-time">0:00</span>
                            <span id="mp-total-time">0:00</span>
                        </div>
                    </div>
                </div>
                <div class="player-controls">
                    <button class="control-button" id="mp-previous" title="Previous">
                        <i class="fas fa-step-backward"></i>
                    </button>
                    <button class="control-button play-pause" id="mp-play-pause" title="Play">
                        <i class="fas fa-play"></i>
                    </button>
                    <button class="control-button" id="mp-next" title="Next">
                        <i class="fas fa-step-forward"></i>
                    </button>
                </div>
                <div class="volume-control">
                    <i class="fas fa-volume-down"></i>
                    <div class="volume-slider" id="mp-volume-slider">
                        <div class="volume-fill" id="mp-volume-fill"></div>
                    </div>
                    <i class="fas fa-volume-up"></i>
                </div>
                <div class="playlist">
                    <div class="playlist-header">
                        <div class="playlist-title">Playlist</div>
                        <button class="import-button" id="mp-import" title="Import Music Files">
                            <i class="fas fa-plus"></i>
                            Import
                        </button>
                    </div>
                    <div class="playlist-item active">
                        <div class="playlist-item-info">
                            <div class="playlist-item-title">Sample Track 1</div>
                            <div class="playlist-item-artist">Sample Artist</div>
                        </div>
                        <div class="playlist-item-duration">3:45</div>
                    </div>
                    <div class="playlist-item">
                        <div class="playlist-item-info">
                            <div class="playlist-item-title">Sample Track 2</div>
                            <div class="playlist-item-artist">Another Artist</div>
                        </div>
                        <div class="playlist-item-duration">4:12</div>
                    </div>
                </div>
            </div>
        `;
    }

    initializeApp(appId, windowId, args) {
        // Initialize app-specific functionality after window is created
        setTimeout(() => {
            switch (appId) {
                case 'file-manager':
                    if (window.FileManagerApp) {
                        new window.FileManagerApp(windowId, args);
                    }
                    break;
                case 'text-editor':
                    if (window.TextEditorApp) {
                        new window.TextEditorApp(windowId, args);
                    }
                    break;
                case 'calculator':
                    if (window.CalculatorApp) {
                        new window.CalculatorApp(windowId);
                    }
                    break;
                case 'terminal':
                    if (window.TerminalApp) {
                        new window.TerminalApp(windowId);
                    }
                    break;
                case 'browser':
                    if (window.BrowserApp) {
                        new window.BrowserApp(windowId, args);
                    }
                    break;
                case 'music-player':
                    if (window.MusicPlayerApp) {
                        new window.MusicPlayerApp(windowId);
                    }
                    break;
            }
        }, 100);
    }

    onWindowClosed(appId, windowId) {
        const appConfig = this.apps.get(appId);
        if (appConfig) {
            // Remove instance from app config
            appConfig.instances = appConfig.instances.filter(
                instance => instance.windowId !== windowId
            );
        }

        // Remove from running apps
        this.runningApps.delete(windowId);
    }

    getRunningApps() {
        return Array.from(this.runningApps.values());
    }

    getAppConfig(appId) {
        return this.apps.get(appId);
    }

    getAllApps() {
        return Array.from(this.apps.values());
    }
}

// Global app manager instance
window.appManager = new AppManager();
