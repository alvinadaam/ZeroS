// Terminal Application - v1.1.0 with IndexedDB Integration
class TerminalApp {
    constructor(windowId) {
        this.windowId = windowId;
        this.window = window.windowManager.getWindow(windowId);
        this.output = null;
        this.input = null;
        this.currentPath = '/home/user';
        this.commandHistory = [];
        this.historyIndex = -1;
        this.commands = {};
        this.isReady = false;
        
        // Initialize event bus namespace
        this.events = window.EventBus.namespace('terminal');
        
        this.initializeElements();
        this.setupEventListeners();
        
        // Small delay to ensure DOM is ready
        setTimeout(() => {
            this.initializeAsync();
        }, 100);
    }

    async initializeAsync() {
        try {
            // Clear any existing content first
            if (this.output) {
                this.output.innerHTML = '';
            }
            
            // Wait for file system to be ready
            await window.fileSystem.ensureReady();
            this.isReady = true;
            
            this.registerCommands();
            this.focusInput();
            this.printWelcome();
            
            // Emit ready event
            this.events.emit('ready', { path: this.currentPath });
        } catch (error) {
            this.printError('Failed to initialize terminal: ' + error.message);
        }
    }

    printWelcome() {
        this.print(`<span style="color: #00ff41;">ZeroS Terminal v1.1.0 "Harmony"</span>`, false);
        this.print(`<span style="color: #888;">Enhanced with IndexedDB file system support</span>`, false);
        this.print(``, false); // Empty line
        this.print(`Type <span style="color: #00ff41;">help</span> to see available commands.`, false);
        this.print(`Type <span style="color: #00ff41;">ls</span> to list files and directories.`, false);
        this.print(``, false); // Empty line
    }

    initializeElements() {
        const content = this.window.element.querySelector('.window-content');
        this.output = content.querySelector('#terminal-output');
        this.input = content.querySelector('#terminal-input');
        this.promptText = content.querySelector('.terminal-prompt-text');
        
        this.updatePrompt();
    }

    setupEventListeners() {
        this.input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.executeCommand();
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                this.navigateHistory(-1);
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                this.navigateHistory(1);
            } else if (e.key === 'Tab') {
                e.preventDefault();
                this.handleTabCompletion();
            }
        });

        // Focus input when clicking on terminal (but not when selecting text)
        this.window.element.addEventListener('click', (e) => {
            // Don't focus if user is selecting text
            if (window.getSelection().toString().length === 0) {
                setTimeout(() => this.focusInput(), 10);
            }
        });

        // Prevent focus when starting text selection
        this.output.addEventListener('mousedown', (e) => {
            // Allow text selection without focusing input
            e.stopPropagation();
        });

        // Keep focus on input but allow text selection
        this.input.addEventListener('blur', (e) => {
            // Only refocus if not selecting text
            setTimeout(() => {
                if (window.getSelection().toString().length === 0) {
                    this.focusInput();
                }
            }, 100);
        });
    }

    registerCommands() {
        // Initialize command handler
        this.commandHandler = new TerminalCommands(this);
        
        this.commands = {
            help: () => this.showHelp(),
            clear: () => this.clearScreen(),
            cls: () => this.clearScreen(),
            
            // File system commands (async)
            ls: (args) => this.commandHandler.ls(args),
            ll: (args) => this.commandHandler.ls(['-l', ...args]),
            la: (args) => this.commandHandler.ls(['-a', ...args]),
            cd: (args) => this.commandHandler.cd(args),
            pwd: (args) => this.commandHandler.pwd(args),
            mkdir: (args) => this.commandHandler.mkdir(args),
            rmdir: (args) => this.commandHandler.rmdir(args),
            touch: (args) => this.commandHandler.touch(args),
            rm: (args) => this.commandHandler.rm(args),
            cat: (args) => this.commandHandler.cat(args),
            file: (args) => this.commandHandler.file(args),
            cp: (args) => this.commandHandler.cp(args),
            mv: (args) => this.commandHandler.mv(args),
            find: (args) => this.commandHandler.find(args),
            df: (args) => this.commandHandler.df(args),
            
            // System commands
            uname: (args) => this.commandHandler.uname(args),
            ps: (args) => this.commandHandler.ps(args),
            whoami: () => this.print('user'),
            date: () => this.print(new Date().toString()),
            uptime: () => this.showUptime(),
            
            // Utility commands
            echo: (args) => this.print(args.join(' ')),
            history: () => this.showHistory(),
            
            // Application commands
            nano: (args) => this.openTextEditor(args),
            vim: (args) => this.openTextEditor(args),
            edit: (args) => this.openTextEditor(args),
            calc: () => this.openCalculator(),
            fm: () => this.openFileManager(),
            
            // System control
            theme: (args) => this.changeTheme(args),
            kill: (args) => this.killProcess(args),
            exit: () => this.closeTerminal(),
            logout: () => this.closeTerminal(),
            
            // Fun commands
            cowsay: (args) => this.cowsay(args),
            fortune: () => this.fortune(),
            neofetch: () => this.neofetch()
        };
    }

    async executeCommand() {
        const command = this.input.value.trim();
        if (!command) return;

        if (!this.isReady) {
            this.printError('Terminal is still initializing...');
            return;
        }

        // Add to history
        this.commandHistory.push(command);
        this.historyIndex = this.commandHistory.length;

        // Print command (without adding a new prompt)
        this.print(`${this.getPromptPrefix()} ${command}`, false);

        // Parse and execute
        const parts = command.split(' ');
        const cmd = parts[0].toLowerCase();
        const args = parts.slice(1);

        // Emit command event
        this.events.emit('command:executed', { command: cmd, args, path: this.currentPath });

        if (this.commands[cmd]) {
            try {
                await this.commands[cmd](args);
            } catch (error) {
                console.error(`[Terminal] Command error:`, error);
                this.printError(`Error executing ${cmd}: ${error.message || 'Unknown error'}`, false);
                
                // Emit error event for debugging
                this.events.emit('command:error', { command: cmd, args, error: error.message });
            }
        } else {
            this.printError(`Command not found: ${cmd}. Type 'help' for available commands.`, false);
            
            // Suggest similar commands
            const suggestions = this.getSimilarCommands(cmd);
            if (suggestions.length > 0) {
                this.print(`<span style="color: #888;">Did you mean: ${suggestions.join(', ')}?</span>`, false);
            }
        }

        // Clear input and add new prompt
        this.input.value = '';
        this.addPromptLine();
        this.updatePrompt();
    }

    navigateHistory(direction) {
        if (this.commandHistory.length === 0) return;

        this.historyIndex += direction;
        
        if (this.historyIndex < 0) {
            this.historyIndex = 0;
        } else if (this.historyIndex >= this.commandHistory.length) {
            this.historyIndex = this.commandHistory.length;
            this.input.value = '';
            return;
        }

        this.input.value = this.commandHistory[this.historyIndex] || '';
    }

    handleTabCompletion() {
        const input = this.input.value;
        const commands = Object.keys(this.commands);
        const matches = commands.filter(cmd => cmd.startsWith(input));
        
        if (matches.length === 1) {
            this.input.value = matches[0] + ' ';
        } else if (matches.length > 1) {
            this.print(`\nPossible completions:`);
            this.print(matches.join('  '));
            this.print(`${this.getPromptPrefix()} ${input}`, false);
        }
    }

    getSimilarCommands(input) {
        const commands = Object.keys(this.commands);
        const suggestions = [];
        
        // Find commands that start with similar letters
        for (const cmd of commands) {
            if (cmd.startsWith(input.charAt(0)) || 
                this.levenshteinDistance(input, cmd) <= 2) {
                suggestions.push(cmd);
            }
        }
        
        return suggestions.slice(0, 3); // Max 3 suggestions
    }

    levenshteinDistance(str1, str2) {
        const matrix = [];
        
        for (let i = 0; i <= str2.length; i++) {
            matrix[i] = [i];
        }
        
        for (let j = 0; j <= str1.length; j++) {
            matrix[0][j] = j;
        }
        
        for (let i = 1; i <= str2.length; i++) {
            for (let j = 1; j <= str1.length; j++) {
                if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j - 1] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j] + 1
                    );
                }
            }
        }
        
        return matrix[str2.length][str1.length];
    }

    showHelp() {
        const helpText = `
<span style="color: #00ff41;">ZeroS Terminal Commands:</span>

<span style="color: #ffff00;">File System:</span>
  ls, ll, la     - List directory contents
  cd [dir]       - Change directory
  pwd            - Print working directory
  mkdir [dir]    - Create directory
  rmdir [dir]    - Remove directory
  touch [file]   - Create empty file
  rm [file]      - Remove files/directories
  cat [file]     - Display file contents
  file [file]    - Show file information
  cp [src] [dst] - Copy files
  mv [src] [dst] - Move/rename files
  find [pattern] - Find files
  df             - Show disk usage

<span style="color: #ffff00;">System:</span>
  ps             - Show processes
  uname          - System information
  whoami         - Current user
  date           - Current date/time
  uptime         - System uptime
  history        - Command history

<span style="color: #ffff00;">Applications:</span>
  nano/vim/edit [file] - Open text editor
  calc           - Open calculator
  fm             - Open file manager

<span style="color: #ffff00;">System Control:</span>
  theme [name]   - Change theme
  clear/cls      - Clear screen
  exit/logout    - Close terminal

<span style="color: #ffff00;">Fun:</span>
  cowsay [text]  - ASCII cow
  fortune        - Random quote
  neofetch       - System info

Use Tab for command completion, ↑↓ for history.
`;
        this.print(helpText, false);
    }

    clearScreen() {
        this.output.innerHTML = '';
    }

    showHistory() {
        if (this.commandHistory.length === 0) {
            this.print('No command history');
            return;
        }

        this.commandHistory.forEach((cmd, index) => {
            this.print(`${(index + 1).toString().padStart(4)}: ${cmd}`);
        });
    }

    showUptime() {
        const uptime = Date.now() - (window.desktopStartTime || Date.now());
        const seconds = Math.floor(uptime / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        
        this.print(`up ${hours}h ${minutes % 60}m ${seconds % 60}s`);
    }

    // Application launchers
    openTextEditor(args) {
        const fileName = args[0];
        if (fileName) {
            window.appManager.openApp('text-editor', { fileName });
        } else {
            window.appManager.openApp('text-editor');
        }
    }

    openCalculator() {
        window.appManager.openApp('calculator');
    }

    openFileManager() {
        window.appManager.openApp('file-manager', { path: this.currentPath });
    }

    changeTheme(args) {
        const themes = ['default', 'matrix', 'retro', 'ubuntu', 'terminal', 'blue'];
        const theme = args[0];
        
        if (!theme) {
            this.print(`Available themes: ${themes.join(', ')}`);
            this.print(`Current theme: ${window.desktop.currentTheme}`);
            return;
        }

        if (themes.includes(theme)) {
            window.desktop.changeTheme(theme);
            this.print(`Theme changed to: ${theme}`);
        } else {
            this.printError(`Unknown theme: ${theme}`);
        }
    }

    killProcess(args) {
        const processName = args[0];
        if (!processName) {
            this.printError('Usage: kill [process-name]');
            return;
        }

        // Simple process killing - close windows by app type
        const windows = window.windowManager.getAllWindows();
        const killed = windows.filter(w => w.appId === processName);
        
        killed.forEach(w => window.windowManager.closeWindow(w.id));
        
        if (killed.length > 0) {
            this.print(`Killed ${killed.length} ${processName} process(es)`);
        } else {
            this.printError(`No process found: ${processName}`);
        }
    }

    closeTerminal() {
        window.windowManager.closeWindow(this.windowId);
    }

    // Fun commands
    cowsay(args) {
        const text = args.join(' ') || 'Hello from ZeroS!';
        const cow = `
 ${'_'.repeat(text.length + 2)}
< ${text} >
 ${'-'.repeat(text.length + 2)}
        \\   ^__^
         \\  (oo)\\_______
            (__)\\       )\\/\\
                ||----w |
                ||     ||
`;
        this.print(cow);
    }

    fortune() {
        const fortunes = [
            "The best way to predict the future is to invent it.",
            "Code is poetry written in logic.",
            "In ZeroS, every file is a possibility.",
            "The terminal is your gateway to digital freedom.",
            "Debugging is like being a detective in a crime movie where you are also the murderer.",
            "There are only 10 types of people: those who understand binary and those who don't.",
            "ZeroS: Where your imagination becomes reality."
        ];
        
        const randomFortune = fortunes[Math.floor(Math.random() * fortunes.length)];
        this.print(`💫 ${randomFortune}`);
    }

    neofetch() {
        const info = `
<span style="color: #00ff41;">      ___           ___           ___           ___     </span>
<span style="color: #00ff41;">     /\\  \\         /\\  \\         /\\  \\         /\\  \\    </span>
<span style="color: #00ff41;">    /::\\  \\       /::\\  \\       /::\\  \\       /::\\  \\   </span>
<span style="color: #00ff41;">   /:/\\:\\  \\     /:/\\:\\  \\     /:/\\:\\  \\     /:/\\:\\  \\  </span>
<span style="color: #00ff41;">  /::\\~\\:\\  \\   /::\\~\\:\\  \\   /::\\~\\:\\  \\   /:/  \\:\\  \\ </span>
<span style="color: #00ff41;"> /:/\\:\\ \\:\\__\\ /:/\\:\\ \\:\\__\\ /:/\\:\\ \\:\\__\\ /:/__/ \\:\\__\\</span>
<span style="color: #00ff41;"> \\:\\~\\:\\ \\/__/ \\:\\~\\:\\ \\/__/ \\/_|::\\/:/  / \\:\\  \\ /:/  /</span>
<span style="color: #00ff41;">  \\:\\ \\:\\__\\    \\:\\ \\:\\__\\     |:|::/  /   \\:\\  /:/  / </span>
<span style="color: #00ff41;">   \\:\\ \\/__/     \\:\\ \\/__/     |:|\\/__/     \\:\\/:/  /  </span>
<span style="color: #00ff41;">    \\:\\__\\        \\:\\__\\       |:|  |        \\::/  /   </span>
<span style="color: #00ff41;">     \\/__/         \\/__/        \\|__|         \\/__/    </span>

<span style="color: #ffff00;">OS:</span> ZeroS v1.1.0 "Harmony"
<span style="color: #ffff00;">Kernel:</span> WebOS Browser Engine
<span style="color: #ffff00;">Shell:</span> ZeroS Terminal
<span style="color: #ffff00;">Storage:</span> IndexedDB
<span style="color: #ffff00;">Theme:</span> ${window.desktop.currentTheme}
<span style="color: #ffff00;">Uptime:</span> ${this.getUptimeString()}
<span style="color: #ffff00;">Terminal:</span> ${this.windowId}
`;
        this.print(info, false);
    }

    getUptimeString() {
        const uptime = Date.now() - (window.desktopStartTime || Date.now());
        const seconds = Math.floor(uptime / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    }

    // Utility methods
    print(text, addPrompt = true) {
        const line = document.createElement('div');
        line.className = 'terminal-line';
        line.innerHTML = text;
        this.output.appendChild(line);
        this.scrollToBottom();
        
        if (addPrompt) {
            // Add a small delay before adding the prompt to ensure text is selectable
            setTimeout(() => {
                this.addPromptLine();
            }, 10);
        }
    }

    printError(text, addPrompt = true) {
        this.print(`<span style="color: #ff6b6b;">${text}</span>`, addPrompt);
    }

    addPromptLine() {
        const promptLine = document.createElement('div');
        promptLine.className = 'terminal-prompt-line';
        promptLine.innerHTML = `<span class="terminal-prompt">${this.getPromptPrefix()}</span>`;
        this.output.appendChild(promptLine);
    }

    getPromptPrefix() {
        const user = 'user';
        const host = 'zeros';
        const path = this.currentPath === '/home/user' ? '~' : this.currentPath;
        return `<span style="color: #00ff41;">${user}@${host}</span>:<span style="color: #54a0ff;">${path}</span>$`;
    }

    updatePrompt() {
        if (this.promptText) {
            this.promptText.innerHTML = this.getPromptPrefix();
        }
    }

    scrollToBottom() {
        this.output.scrollTop = this.output.scrollHeight;
    }

    focusInput() {
        if (this.input) {
            this.input.focus();
        }
    }
}

// Register the app class globally
window.TerminalApp = TerminalApp;
