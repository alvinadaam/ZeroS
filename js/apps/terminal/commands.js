// Terminal Commands - v1.1.0 IndexedDB Integration
class TerminalCommands {
    constructor(terminal) {
        this.terminal = terminal;
        this.fs = window.fileSystem;
    }

    // List directory contents
    async ls(args) {
        try {
            const showHidden = args.includes('-a') || args.includes('--all');
            const longFormat = args.includes('-l') || args.includes('--long');
            const path = args.find(arg => !arg.startsWith('-')) || this.terminal.currentPath;
            
            const normalizedPath = this.fs.normalizePath(path);
            const items = await this.fs.listDirectory(normalizedPath);
            
            if (items.length === 0) {
                this.terminal.print('Directory is empty');
                return;
            }

            // Sort items: directories first, then files
            items.sort((a, b) => {
                if (a.type !== b.type) {
                    return a.type === 'directory' ? -1 : 1;
                }
                return a.name.localeCompare(b.name);
            });

            if (longFormat) {
                this.terminal.print('total ' + items.length);
                items.forEach(item => {
                    const permissions = item.type === 'directory' ? 'drwxr-xr-x' : '-rw-r--r--';
                    const size = item.size || 0;
                    const date = new Date(item.modified).toLocaleDateString();
                    const name = item.type === 'directory' 
                        ? `<span style="color: #00ff41;">${item.name}</span>`
                        : item.name;
                    
                    this.terminal.print(`${permissions} 1 user user ${size.toString().padStart(8)} ${date} ${name}`, false);
                });
            } else {
                const output = items.map(item => {
                    if (item.type === 'directory') {
                        return `<span style="color: #00ff41;">${item.name}/</span>`;
                    } else {
                        const ext = item.name.split('.').pop().toLowerCase();
                        const color = this.getFileColor(ext);
                        return `<span style="color: ${color};">${item.name}</span>`;
                    }
                }).join('  ');
                
                this.terminal.print(output, false);
            }
        } catch (error) {
            this.terminal.printError(`ls: cannot access '${path}': ${error.message}`);
        }
    }

    // Change directory
    async cd(args) {
        try {
            let targetPath = args[0] || '/home/user';
            
            // Handle special cases
            if (targetPath === '~') {
                targetPath = '/home/user';
            } else if (targetPath === '..') {
                const parts = this.terminal.currentPath.split('/').filter(p => p);
                if (parts.length > 0) {
                    parts.pop();
                    targetPath = '/' + parts.join('/');
                } else {
                    targetPath = '/';
                }
            } else if (targetPath === '.') {
                return; // Stay in current directory
            } else if (!targetPath.startsWith('/')) {
                // Relative path
                targetPath = this.fs.joinPath(this.terminal.currentPath, targetPath);
            }

            const normalizedPath = this.fs.normalizePath(targetPath);
            
            // Check if path exists and is a directory
            if (await this.fs.exists(normalizedPath)) {
                const item = await this.fs.getItem(normalizedPath);
                if (item.type === 'directory') {
                    this.terminal.currentPath = normalizedPath;
                    this.terminal.updatePrompt();
                    this.terminal.events.emit('directory:changed', { path: normalizedPath });
                } else {
                    this.terminal.printError(`cd: not a directory: ${targetPath}`);
                }
            } else {
                this.terminal.printError(`cd: no such file or directory: ${targetPath}`);
            }
        } catch (error) {
            this.terminal.printError(`cd: ${error.message}`);
        }
    }

    // Print working directory
    pwd(args) {
        this.terminal.print(this.terminal.currentPath);
    }

    // Create directory
    async mkdir(args) {
        if (args.length === 0) {
            this.terminal.printError('mkdir: missing operand');
            return;
        }

        try {
            for (const dirName of args) {
                const fullPath = this.fs.joinPath(this.terminal.currentPath, dirName);
                await this.fs.createDirectory(this.terminal.currentPath, dirName);
                this.terminal.print(`Directory created: ${dirName}`);
            }
        } catch (error) {
            this.terminal.printError(`mkdir: ${error.message}`);
        }
    }

    // Remove directory
    async rmdir(args) {
        if (args.length === 0) {
            this.terminal.printError('rmdir: missing operand');
            return;
        }

        try {
            for (const dirName of args) {
                const fullPath = this.fs.joinPath(this.terminal.currentPath, dirName);
                await this.fs.deleteItem(fullPath);
                this.terminal.print(`Directory removed: ${dirName}`);
            }
        } catch (error) {
            this.terminal.printError(`rmdir: ${error.message}`);
        }
    }

    // Create file
    async touch(args) {
        if (args.length === 0) {
            this.terminal.printError('touch: missing file operand');
            return;
        }

        try {
            for (const fileName of args) {
                if (await this.fs.exists(this.fs.joinPath(this.terminal.currentPath, fileName))) {
                    // File exists, update timestamp (simulated)
                    this.terminal.print(`Updated timestamp: ${fileName}`);
                } else {
                    // Create new file
                    await this.fs.createFile(this.terminal.currentPath, fileName, '');
                    this.terminal.print(`File created: ${fileName}`);
                }
            }
        } catch (error) {
            this.terminal.printError(`touch: ${error.message}`);
        }
    }

    // Remove files
    async rm(args) {
        if (args.length === 0) {
            this.terminal.printError('rm: missing operand');
            return;
        }

        const recursive = args.includes('-r') || args.includes('-rf');
        const force = args.includes('-f') || args.includes('-rf');
        const files = args.filter(arg => !arg.startsWith('-'));

        try {
            for (const fileName of files) {
                const fullPath = this.fs.joinPath(this.terminal.currentPath, fileName);
                
                if (await this.fs.exists(fullPath)) {
                    const item = await this.fs.getItem(fullPath);
                    
                    if (item.type === 'directory' && !recursive) {
                        this.terminal.printError(`rm: cannot remove '${fileName}': Is a directory`);
                        continue;
                    }
                    
                    await this.fs.deleteItem(fullPath);
                    this.terminal.print(`Removed: ${fileName}`);
                } else if (!force) {
                    this.terminal.printError(`rm: cannot remove '${fileName}': No such file or directory`);
                }
            }
        } catch (error) {
            this.terminal.printError(`rm: ${error.message}`);
        }
    }

    // Display file contents
    async cat(args) {
        if (args.length === 0) {
            this.terminal.printError('cat: missing file operand');
            return;
        }

        try {
            for (const fileName of args) {
                const fullPath = this.fs.joinPath(this.terminal.currentPath, fileName);
                
                if (await this.fs.exists(fullPath)) {
                    const item = await this.fs.getItem(fullPath);
                    
                    if (item.type === 'directory') {
                        this.terminal.printError(`cat: ${fileName}: Is a directory`);
                        continue;
                    }
                    
                    const content = await this.fs.readFile(fullPath);
                    
                    if (content instanceof Blob) {
                        this.terminal.printError(`cat: ${fileName}: Binary file (use 'file' command to check type)`);
                    } else {
                        this.terminal.print(content || '(empty file)');
                    }
                } else {
                    this.terminal.printError(`cat: ${fileName}: No such file or directory`);
                }
            }
        } catch (error) {
            this.terminal.printError(`cat: ${error.message}`);
        }
    }

    // Display file information
    async file(args) {
        if (args.length === 0) {
            this.terminal.printError('file: missing file operand');
            return;
        }

        try {
            for (const fileName of args) {
                const fullPath = this.fs.joinPath(this.terminal.currentPath, fileName);
                
                if (await this.fs.exists(fullPath)) {
                    const item = await this.fs.getItem(fullPath);
                    
                    if (item.type === 'directory') {
                        this.terminal.print(`${fileName}: directory`);
                    } else {
                        const mimeType = item.metadata?.mimeType || 'unknown';
                        const size = this.fs.formatFileSize(item.size || 0);
                        this.terminal.print(`${fileName}: ${mimeType}, ${size}`);
                    }
                } else {
                    this.terminal.printError(`file: cannot open '${fileName}': No such file or directory`);
                }
            }
        } catch (error) {
            this.terminal.printError(`file: ${error.message}`);
        }
    }

    // Copy files
    async cp(args) {
        if (args.length < 2) {
            this.terminal.printError('cp: missing destination file operand');
            return;
        }

        try {
            const source = args[0];
            const dest = args[1];
            const sourcePath = this.fs.joinPath(this.terminal.currentPath, source);
            const destPath = this.fs.joinPath(this.terminal.currentPath, dest);

            if (await this.fs.exists(sourcePath)) {
                const sourceItem = await this.fs.getItem(sourcePath);
                
                if (sourceItem.type === 'directory') {
                    this.terminal.printError(`cp: omitting directory '${source}' (use -r for recursive)`);
                    return;
                }

                const content = await this.fs.readFile(sourcePath);
                const destDir = destPath.substring(0, destPath.lastIndexOf('/')) || '/';
                const destName = destPath.substring(destPath.lastIndexOf('/') + 1);
                
                await this.fs.createFile(destDir, destName, content);
                this.terminal.print(`Copied: ${source} -> ${dest}`);
            } else {
                this.terminal.printError(`cp: cannot stat '${source}': No such file or directory`);
            }
        } catch (error) {
            this.terminal.printError(`cp: ${error.message}`);
        }
    }

    // Move/rename files
    async mv(args) {
        if (args.length < 2) {
            this.terminal.printError('mv: missing destination file operand');
            return;
        }

        try {
            const source = args[0];
            const dest = args[1];
            const sourcePath = this.fs.joinPath(this.terminal.currentPath, source);
            const destPath = this.fs.joinPath(this.terminal.currentPath, dest);

            if (await this.fs.exists(sourcePath)) {
                await this.fs.moveItem(sourcePath, destPath);
                this.terminal.print(`Moved: ${source} -> ${dest}`);
            } else {
                this.terminal.printError(`mv: cannot stat '${source}': No such file or directory`);
            }
        } catch (error) {
            this.terminal.printError(`mv: ${error.message}`);
        }
    }

    // Find files
    async find(args) {
        try {
            const searchPath = args[0] || this.terminal.currentPath;
            const pattern = args[1] || '*';
            
            const items = await this.fs.listDirectory(searchPath);
            const matches = items.filter(item => {
                if (pattern === '*') return true;
                return item.name.toLowerCase().includes(pattern.toLowerCase());
            });

            if (matches.length === 0) {
                this.terminal.print('No files found');
            } else {
                matches.forEach(item => {
                    const fullPath = this.fs.joinPath(searchPath, item.name);
                    const color = item.type === 'directory' ? '#00ff41' : this.getFileColor(item.name.split('.').pop());
                    this.terminal.print(`<span style="color: ${color};">${fullPath}</span>`, false);
                });
            }
        } catch (error) {
            this.terminal.printError(`find: ${error.message}`);
        }
    }

    // Display disk usage
    async df(args) {
        try {
            const stats = await this.getStorageStats();
            this.terminal.print('Filesystem     Size  Used Avail Use%');
            this.terminal.print(`IndexedDB    ${stats.total}  ${stats.used}  ${stats.free}  ${stats.usage}%`);
        } catch (error) {
            this.terminal.printError(`df: ${error.message}`);
        }
    }

    // System information
    uname(args) {
        const info = {
            '-a': 'ZeroS 1.1.0 Harmony WebOS x86_64 Browser',
            '-s': 'ZeroS',
            '-r': '1.1.0',
            '-v': 'Harmony',
            '-m': 'x86_64'
        };

        const flag = args[0] || '-s';
        this.terminal.print(info[flag] || info['-s']);
    }

    // Process list
    ps(args) {
        const processes = [
            { pid: 1, name: 'init', cpu: '0.0', mem: '0.1' },
            { pid: 2, name: 'desktop', cpu: '1.2', mem: '2.3' },
            { pid: 3, name: 'file-manager', cpu: '0.5', mem: '1.8' },
            { pid: 4, name: 'terminal', cpu: '0.8', mem: '1.2' }
        ];

        this.terminal.print('  PID COMMAND         %CPU %MEM');
        processes.forEach(proc => {
            this.terminal.print(`${proc.pid.toString().padStart(5)} ${proc.name.padEnd(15)} ${proc.cpu.padStart(4)} ${proc.mem.padStart(4)}`);
        });
    }

    // Get file color based on extension
    getFileColor(ext) {
        const colors = {
            'txt': '#ffffff',
            'md': '#00ff41',
            'js': '#ffff00',
            'html': '#ff6b35',
            'css': '#35a7ff',
            'json': '#ff9500',
            'mp3': '#ff69b4',
            'wav': '#ff69b4',
            'jpg': '#ff6b6b',
            'png': '#ff6b6b',
            'gif': '#ff6b6b'
        };
        return colors[ext] || '#ffffff';
    }

    // Get storage statistics
    async getStorageStats() {
        try {
            if ('storage' in navigator && 'estimate' in navigator.storage) {
                const estimate = await navigator.storage.estimate();
                const used = estimate.usage || 0;
                const total = estimate.quota || 1024 * 1024 * 1024; // 1GB default
                const free = total - used;
                const usage = Math.round((used / total) * 100);

                return {
                    used: this.formatBytes(used),
                    total: this.formatBytes(total),
                    free: this.formatBytes(free),
                    usage: usage
                };
            }
        } catch (error) {
            console.error('Storage estimate error:', error);
        }

        return {
            used: '5MB',
            total: '1GB',
            free: '995MB',
            usage: 1
        };
    }

    formatBytes(bytes) {
        if (bytes === 0) return '0B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + sizes[i];
    }
}

// Export for use in terminal
window.TerminalCommands = TerminalCommands;
