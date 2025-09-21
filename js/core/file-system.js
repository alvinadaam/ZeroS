// Virtual File System - v1.1.0 with IndexedDB
class FileSystem {
    constructor() {
        this.db = null;
        this.currentPath = '/';
        this.dbName = 'MiniOS_FileSystem';
        this.dbVersion = 1;
        this.isReady = false;
        this.initPromise = this.initializeFileSystem();
    }

    async initializeFileSystem() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);
            
            request.onerror = () => {
                console.error('Failed to open IndexedDB:', request.error);
                reject(request.error);
            };
            
            request.onsuccess = async () => {
                this.db = request.result;
                this.isReady = true;
                
                // Check if we need to create default structure
                const hasData = await this.checkExistingData();
                if (!hasData) {
                    await this.createDefaultStructure();
                }
                
                resolve();
            };
            
            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                
                // Create object stores
                if (!db.objectStoreNames.contains('files')) {
                    const fileStore = db.createObjectStore('files', { keyPath: 'path' });
                    fileStore.createIndex('parentPath', 'parentPath', { unique: false });
                    fileStore.createIndex('type', 'type', { unique: false });
                    fileStore.createIndex('name', 'name', { unique: false });
                }
                
                if (!db.objectStoreNames.contains('system')) {
                    db.createObjectStore('system', { keyPath: 'key' });
                }
            };
        });
    }
    
    async checkExistingData() {
        await this.ensureReady();
        
        return new Promise((resolve) => {
            const transaction = this.db.transaction(['files'], 'readonly');
            const store = transaction.objectStore('files');
            const request = store.get('/');
            
            request.onsuccess = () => {
                resolve(!!request.result);
            };
            
            request.onerror = () => {
                resolve(false);
            };
        });
    }

    async createDefaultStructure() {
        await this.ensureReady();
        
        const defaultFiles = [
            // Root directory
            {
                path: '/',
                name: '',
                type: 'directory',
                parentPath: null,
                content: null,
                size: 0,
                created: Date.now(),
                modified: Date.now(),
                metadata: {}
            },
            // Home directory
            {
                path: '/home',
                name: 'home',
                type: 'directory',
                parentPath: '/',
                content: null,
                size: 0,
                created: Date.now(),
                modified: Date.now(),
                metadata: {}
            },
            // User directory
            {
                path: '/home/user',
                name: 'user',
                type: 'directory',
                parentPath: '/home',
                content: null,
                size: 0,
                created: Date.now(),
                modified: Date.now(),
                metadata: {}
            },
            // Desktop directory
            {
                path: '/home/user/Desktop',
                name: 'Desktop',
                type: 'directory',
                parentPath: '/home/user',
                content: null,
                size: 0,
                created: Date.now(),
                modified: Date.now(),
                metadata: {}
            },
            // Desktop Application Shortcuts
            {
                path: '/home/user/Desktop/File Manager.app',
                name: 'File Manager.app',
                type: 'application',
                parentPath: '/home/user/Desktop',
                content: null,
                size: 0,
                created: Date.now(),
                modified: Date.now(),
                metadata: {
                    appId: 'file-manager',
                    icon: 'fas fa-folder',
                    executable: true
                }
            },
            {
                path: '/home/user/Desktop/Text Editor.app',
                name: 'Text Editor.app',
                type: 'application',
                parentPath: '/home/user/Desktop',
                content: null,
                size: 0,
                created: Date.now(),
                modified: Date.now(),
                metadata: {
                    appId: 'text-editor',
                    icon: 'fas fa-file-text',
                    executable: true
                }
            },
            {
                path: '/home/user/Desktop/Calculator.app',
                name: 'Calculator.app',
                type: 'application',
                parentPath: '/home/user/Desktop',
                content: null,
                size: 0,
                created: Date.now(),
                modified: Date.now(),
                metadata: {
                    appId: 'calculator',
                    icon: 'fas fa-calculator',
                    executable: true
                }
            },
            {
                path: '/home/user/Desktop/Terminal.app',
                name: 'Terminal.app',
                type: 'application',
                parentPath: '/home/user/Desktop',
                content: null,
                size: 0,
                created: Date.now(),
                modified: Date.now(),
                metadata: {
                    appId: 'terminal',
                    icon: 'fas fa-terminal',
                    executable: true
                }
            },
            {
                path: '/home/user/Desktop/Browser.app',
                name: 'Browser.app',
                type: 'application',
                parentPath: '/home/user/Desktop',
                content: null,
                size: 0,
                created: Date.now(),
                modified: Date.now(),
                metadata: {
                    appId: 'browser',
                    icon: 'fas fa-globe',
                    executable: true
                }
            },
            {
                path: '/home/user/Desktop/Music Player.app',
                name: 'Music Player.app',
                type: 'application',
                parentPath: '/home/user/Desktop',
                content: null,
                size: 0,
                created: Date.now(),
                modified: Date.now(),
                metadata: {
                    appId: 'music-player',
                    icon: 'fas fa-music',
                    executable: true
                }
            },
            // Documents directory
            {
                path: '/home/user/Documents',
                name: 'Documents',
                type: 'directory',
                parentPath: '/home/user',
                content: null,
                size: 0,
                created: Date.now(),
                modified: Date.now(),
                metadata: {}
            },
            // Music directory
            {
                path: '/home/user/Music',
                name: 'Music',
                type: 'directory',
                parentPath: '/home/user',
                content: null,
                size: 0,
                created: Date.now(),
                modified: Date.now(),
                metadata: {}
            },
            // Downloads directory
            {
                path: '/home/user/Downloads',
                name: 'Downloads',
                type: 'directory',
                parentPath: '/home/user',
                content: null,
                size: 0,
                created: Date.now(),
                modified: Date.now(),
                metadata: {}
            },
            // Pictures directory
            {
                path: '/home/user/Pictures',
                name: 'Pictures',
                type: 'directory',
                parentPath: '/home/user',
                content: null,
                size: 0,
                created: Date.now(),
                modified: Date.now(),
                metadata: {}
            },
            // Videos directory
            {
                path: '/home/user/Videos',
                name: 'Videos',
                type: 'directory',
                parentPath: '/home/user',
                content: null,
                size: 0,
                created: Date.now(),
                modified: Date.now(),
                metadata: {}
            },
            // Sample files
            {
                path: '/home/user/Documents/welcome.txt',
                name: 'welcome.txt',
                type: 'file',
                parentPath: '/home/user/Documents',
                content: 'Welcome to ZeroS v1.1.0!\n\nThis is your new IndexedDB-powered file system.\nEnjoy the enhanced performance and storage capacity!',
                size: 125,
                created: Date.now(),
                modified: Date.now(),
                metadata: { mimeType: 'text/plain' }
            },
            {
                path: '/home/user/Documents/readme.md',
                name: 'readme.md',
                type: 'file',
                parentPath: '/home/user/Documents',
                content: '# ZeroS File System\n\n## Features\n- IndexedDB storage\n- Blob support for binary files\n- Enhanced performance\n- Larger storage capacity',
                size: 142,
                created: Date.now(),
                modified: Date.now(),
                metadata: { mimeType: 'text/markdown' }
            },
            // Sample files in other directories
            {
                path: '/home/user/Pictures/sample-image.jpg',
                name: 'sample-image.jpg',
                type: 'file',
                parentPath: '/home/user/Pictures',
                content: 'Sample image placeholder',
                size: 1024,
                created: Date.now(),
                modified: Date.now(),
                metadata: { mimeType: 'image/jpeg' }
            },
            {
                path: '/home/user/Downloads/download-info.txt',
                name: 'download-info.txt',
                type: 'file',
                parentPath: '/home/user/Downloads',
                content: 'This is your Downloads folder.\nFiles downloaded from the browser will appear here.',
                size: 89,
                created: Date.now(),
                modified: Date.now(),
                metadata: { mimeType: 'text/plain' }
            },
            {
                path: '/home/user/Videos/video-info.txt',
                name: 'video-info.txt',
                type: 'file',
                parentPath: '/home/user/Videos',
                content: 'This is your Videos folder.\nStore your video files here.',
                size: 67,
                created: Date.now(),
                modified: Date.now(),
                metadata: { mimeType: 'text/plain' }
            }
        ];

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['files'], 'readwrite');
            const store = transaction.objectStore('files');
            
            transaction.oncomplete = () => {
                console.log('Default file structure created successfully');
                resolve();
            };
            
            transaction.onerror = () => {
                console.error('Failed to create default structure:', transaction.error);
                reject(transaction.error);
            };
            
            defaultFiles.forEach(file => {
                store.add(file);
            });
        });
    }

    async ensureReady() {
        if (!this.isReady) {
            await this.initPromise;
        }
    }

    // Core file operations
    async exists(path) {
        await this.ensureReady();
        
        return new Promise((resolve) => {
            const transaction = this.db.transaction(['files'], 'readonly');
            const store = transaction.objectStore('files');
            const request = store.get(this.normalizePath(path));
            
            request.onsuccess = () => {
                resolve(!!request.result);
            };
            
            request.onerror = () => {
                resolve(false);
            };
        });
    }

    async getItem(path) {
        await this.ensureReady();
        
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['files'], 'readonly');
            const store = transaction.objectStore('files');
            const request = store.get(this.normalizePath(path));
            
            request.onsuccess = () => {
                if (request.result) {
                    resolve(request.result);
                } else {
                    reject(new Error(`File not found: ${path}`));
                }
            };
            
            request.onerror = () => {
                reject(new Error(`Failed to get file: ${path}`));
            };
        });
    }

    async listDirectory(path) {
        await this.ensureReady();
        
        return new Promise((resolve, reject) => {
            const normalizedPath = this.normalizePath(path);
            const transaction = this.db.transaction(['files'], 'readonly');
            const store = transaction.objectStore('files');
            const index = store.index('parentPath');
            const request = index.getAll(normalizedPath);
            
            request.onsuccess = () => {
                const items = request.result.map(item => ({
                    name: item.name,
                    type: item.type,
                    path: item.path,
                    size: item.size || 0,
                    created: item.created,
                    modified: item.modified,
                    metadata: item.metadata || {}
                }));
                resolve(items);
            };
            
            request.onerror = () => {
                reject(new Error(`Failed to list directory: ${path}`));
            };
        });
    }

    async createDirectory(parentPath, name) {
        await this.ensureReady();
        
        const normalizedParentPath = this.normalizePath(parentPath);
        const fullPath = this.joinPath(normalizedParentPath, name);
        
        // Check if already exists
        if (await this.exists(fullPath)) {
            throw new Error(`Directory already exists: ${name}`);
        }
        
        const directory = {
            path: fullPath,
            name: name,
            type: 'directory',
            parentPath: normalizedParentPath,
            content: null,
            size: 0,
            created: Date.now(),
            modified: Date.now(),
            metadata: {}
        };
        
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['files'], 'readwrite');
            const store = transaction.objectStore('files');
            const request = store.add(directory);
            
            request.onsuccess = () => {
                resolve(directory);
            };
            
            request.onerror = () => {
                reject(new Error(`Failed to create directory: ${name}`));
            };
        });
    }

    async createFile(parentPath, name, content) {
        await this.ensureReady();
        
        const normalizedParentPath = this.normalizePath(parentPath);
        const fullPath = this.joinPath(normalizedParentPath, name);
        
        // Check if already exists
        if (await this.exists(fullPath)) {
            throw new Error(`File already exists: ${name}`);
        }
        
        // Handle different content types
        let fileContent = content;
        let size = 0;
        let mimeType = 'text/plain';
        
        if (content instanceof Blob) {
            fileContent = content;
            size = content.size;
            mimeType = content.type || 'application/octet-stream';
        } else if (typeof content === 'string') {
            size = new Blob([content]).size;
            mimeType = this.getMimeTypeFromExtension(name);
        }
        
        const file = {
            path: fullPath,
            name: name,
            type: 'file',
            parentPath: normalizedParentPath,
            content: fileContent,
            size: size,
            created: Date.now(),
            modified: Date.now(),
            metadata: { mimeType }
        };
        
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['files'], 'readwrite');
            const store = transaction.objectStore('files');
            const request = store.add(file);
            
            request.onsuccess = () => {
                resolve(file);
            };
            
            request.onerror = () => {
                reject(new Error(`Failed to create file: ${name}`));
            };
        });
    }

    async readFile(path) {
        await this.ensureReady();
        
        const item = await this.getItem(path);
        
        if (item.type !== 'file') {
            throw new Error(`Not a file: ${path}`);
        }
        
        if (item.content instanceof Blob) {
            // For binary files, return the Blob
            return item.content;
        } else {
            // For text files, return the string content
            return item.content || '';
        }
    }

    async writeFile(path, content) {
        await this.ensureReady();
        
        const item = await this.getItem(path);
        
        if (item.type !== 'file') {
            throw new Error(`Not a file: ${path}`);
        }
        
        // Handle different content types
        let fileContent = content;
        let size = 0;
        
        if (content instanceof Blob) {
            fileContent = content;
            size = content.size;
        } else if (typeof content === 'string') {
            size = new Blob([content]).size;
        }
        
        const updatedFile = {
            ...item,
            content: fileContent,
            size: size,
            modified: Date.now()
        };
        
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['files'], 'readwrite');
            const store = transaction.objectStore('files');
            const request = store.put(updatedFile);
            
            request.onsuccess = () => {
                resolve(updatedFile);
            };
            
            request.onerror = () => {
                reject(new Error(`Failed to write file: ${path}`));
            };
        });
    }

    async deleteItem(path) {
        await this.ensureReady();
        
        const normalizedPath = this.normalizePath(path);
        const item = await this.getItem(normalizedPath);
        
        if (item.type === 'directory') {
            // Check if directory is empty
            const children = await this.listDirectory(normalizedPath);
            if (children.length > 0) {
                throw new Error('Directory not empty');
            }
        }
        
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['files'], 'readwrite');
            const store = transaction.objectStore('files');
            const request = store.delete(normalizedPath);
            
            request.onsuccess = () => {
                resolve();
            };
            
            request.onerror = () => {
                reject(new Error(`Failed to delete: ${path}`));
            };
        });
    }

    async moveItem(sourcePath, targetPath) {
        await this.ensureReady();
        
        const sourceItem = await this.getItem(sourcePath);
        const normalizedTargetPath = this.normalizePath(targetPath);
        
        // Check if target already exists
        if (await this.exists(normalizedTargetPath)) {
            throw new Error(`Target already exists: ${targetPath}`);
        }
        
        const targetParentPath = normalizedTargetPath.substring(0, normalizedTargetPath.lastIndexOf('/')) || '/';
        const targetName = normalizedTargetPath.substring(normalizedTargetPath.lastIndexOf('/') + 1);
        
        const updatedItem = {
            ...sourceItem,
            path: normalizedTargetPath,
            name: targetName,
            parentPath: targetParentPath,
            modified: Date.now()
        };
        
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['files'], 'readwrite');
            const store = transaction.objectStore('files');
            
            // Delete old item and add new one
            const deleteRequest = store.delete(this.normalizePath(sourcePath));
            
            deleteRequest.onsuccess = () => {
                const addRequest = store.add(updatedItem);
                
                addRequest.onsuccess = () => {
                    resolve(updatedItem);
                };
                
                addRequest.onerror = () => {
                    reject(new Error(`Failed to move item: ${sourcePath} -> ${targetPath}`));
                };
            };
            
            deleteRequest.onerror = () => {
                reject(new Error(`Failed to move item: ${sourcePath} -> ${targetPath}`));
            };
        });
    }

    // Utility methods
    normalizePath(path) {
        if (!path || path === '') return '/';
        
        // Handle relative paths
        if (!path.startsWith('/')) {
            path = this.joinPath(this.currentPath, path);
        }
        
        // Clean up the path
        const parts = path.split('/').filter(part => part !== '' && part !== '.');
        const normalizedParts = [];
        
        for (const part of parts) {
            if (part === '..') {
                if (normalizedParts.length > 0) {
                    normalizedParts.pop();
                }
            } else {
                normalizedParts.push(part);
            }
        }
        
        return '/' + normalizedParts.join('/');
    }

    joinPath(...parts) {
        return parts
            .filter(part => part && part !== '')
            .join('/')
            .replace(/\/+/g, '/')
            .replace(/\/$/, '') || '/';
    }

    getCurrentPath() {
        return this.currentPath;
    }

    setCurrentPath(path) {
        this.currentPath = this.normalizePath(path);
    }

    getMimeTypeFromExtension(filename) {
        const ext = filename.split('.').pop().toLowerCase();
        const mimeTypes = {
            'txt': 'text/plain',
            'md': 'text/markdown',
            'html': 'text/html',
            'css': 'text/css',
            'js': 'application/javascript',
            'json': 'application/json',
            'mp3': 'audio/mpeg',
            'wav': 'audio/wav',
            'ogg': 'audio/ogg',
            'jpg': 'image/jpeg',
            'jpeg': 'image/jpeg',
            'png': 'image/png',
            'gif': 'image/gif',
            'pdf': 'application/pdf'
        };
        return mimeTypes[ext] || 'application/octet-stream';
    }

    getFileIcon(item) {
        if (item.type === 'directory') {
            return 'fas fa-folder';
        }
        
        if (item.type === 'application') {
            // Use the icon from metadata if available
            return item.metadata?.icon || 'fas fa-cog';
        }
        
        const ext = item.name.split('.').pop().toLowerCase();
        const iconMap = {
            'txt': 'fas fa-file-alt',
            'md': 'fab fa-markdown',
            'html': 'fab fa-html5',
            'css': 'fab fa-css3-alt',
            'js': 'fab fa-js-square',
            'json': 'fas fa-code',
            'mp3': 'fas fa-music',
            'wav': 'fas fa-music',
            'ogg': 'fas fa-music',
            'jpg': 'fas fa-image',
            'jpeg': 'fas fa-image',
            'png': 'fas fa-image',
            'gif': 'fas fa-image',
            'pdf': 'fas fa-file-pdf'
        };
        
        return iconMap[ext] || 'fas fa-file';
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 B';
        
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    formatDate(timestamp) {
        return new Date(timestamp).toLocaleString();
    }
}

// Global file system instance
window.fileSystem = new FileSystem();
