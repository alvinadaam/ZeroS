// File Manager Application
class FileManagerApp {
    constructor(windowId, args = {}) {
        this.windowId = windowId;
        this.window = window.windowManager.getWindow(windowId);
        this.currentPath = args.path || '/home/user';
        this.history = [this.currentPath];
        this.historyIndex = 0;
        this.selectedItems = new Set();
        
        this.initializeElements();
        this.setupEventListeners();
        this.initialize();
    }

    async initialize() {
        // Wait for file system to be ready
        await window.fileSystem.ensureReady();
        
        // Ensure all standard directories exist
        await this.ensureStandardDirectories();
        
        this.currentPath = window.fileSystem.getCurrentPath();
        this.history = [this.currentPath];
        await this.loadDirectory(this.currentPath);
    }

    async ensureStandardDirectories() {
        const standardDirs = [
            '/home/user/Desktop',
            '/home/user/Documents', 
            '/home/user/Downloads',
            '/home/user/Pictures',
            '/home/user/Music',
            '/home/user/Videos'
        ];

        for (const dirPath of standardDirs) {
            try {
                const exists = await window.fileSystem.exists(dirPath);
                if (!exists) {
                    const pathParts = dirPath.split('/').filter(part => part !== '');
                    let currentPath = '';
                    
                    // Create each part of the path if it doesn't exist
                    for (const part of pathParts) {
                        const parentPath = currentPath || '/';
                        currentPath = currentPath ? `${currentPath}/${part}` : `/${part}`;
                        
                        const partExists = await window.fileSystem.exists(currentPath);
                        if (!partExists) {
                            await window.fileSystem.createDirectory(parentPath, part);
                        }
                    }
                    
                    // Add sample files for new directories
                    await this.addSampleFiles(dirPath);
                }
            } catch (error) {
                console.warn(`Failed to create directory ${dirPath}:`, error);
            }
        }
    }

    async addSampleFiles(dirPath) {
        try {
            const dirName = dirPath.split('/').pop();
            let sampleContent = '';
            let fileName = '';

            switch (dirName) {
                case 'Downloads':
                    fileName = 'download-info.txt';
                    sampleContent = 'This is your Downloads folder.\nFiles downloaded from the browser will appear here.';
                    break;
                case 'Pictures':
                    fileName = 'pictures-info.txt';
                    sampleContent = 'This is your Pictures folder.\nStore your images and photos here.';
                    break;
                case 'Videos':
                    fileName = 'videos-info.txt';
                    sampleContent = 'This is your Videos folder.\nStore your video files here.';
                    break;
                default:
                    return; // Don't add sample files for other directories
            }

            const sampleFilePath = `${dirPath}/${fileName}`;
            const fileExists = await window.fileSystem.exists(sampleFilePath);
            
            if (!fileName || fileExists) return;

            await window.fileSystem.createFile(dirPath, fileName, sampleContent);
        } catch (error) {
            console.warn(`Failed to add sample file to ${dirPath}:`, error);
        }
    }

    initializeElements() {
        const content = this.window.element.querySelector('.window-content');
        this.backBtn = content.querySelector('#fm-back');
        this.forwardBtn = content.querySelector('#fm-forward');
        this.upBtn = content.querySelector('#fm-up');
        this.homeBtn = content.querySelector('#fm-home');
        this.addressBar = content.querySelector('#fm-address');
        this.refreshBtn = content.querySelector('#fm-refresh');
        this.fileGrid = content.querySelector('#fm-file-grid');
        this.sidebarItems = content.querySelectorAll('.sidebar-item');
        this.breadcrumb = content.querySelector('#fm-breadcrumb');
    }

    setupEventListeners() {
        // Navigation buttons
        this.backBtn.addEventListener('click', () => this.goBack());
        this.forwardBtn.addEventListener('click', () => this.goForward());
        this.upBtn.addEventListener('click', () => this.goUp());
        this.homeBtn.addEventListener('click', () => this.goHome());
        this.refreshBtn.addEventListener('click', () => this.refresh());

        // Address bar
        this.addressBar.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.navigateToPath(this.addressBar.value);
            }
        });

        // Sidebar navigation
        this.sidebarItems.forEach(item => {
            item.addEventListener('click', () => {
                const path = item.dataset.path;
                if (path) {
                    this.navigateToPath(path);
                }
            });
        });

        // File grid context menu
        this.fileGrid.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const fileItem = e.target.closest('.file-item');
            this.showContextMenu(e.clientX, e.clientY, fileItem);
        });

        // File selection
        this.fileGrid.addEventListener('click', (e) => {
            const fileItem = e.target.closest('.file-item');
            if (fileItem) {
                this.selectFile(fileItem, e.ctrlKey);
            } else {
                this.clearSelection();
            }
        });

        // File double-click
        this.fileGrid.addEventListener('dblclick', (e) => {
            const fileItem = e.target.closest('.file-item');
            if (fileItem) {
                this.openFile(fileItem);
            }
        });

        // Keyboard shortcuts
        this.window.element.addEventListener('keydown', (e) => {
            if (e.ctrlKey) {
                switch (e.key.toLowerCase()) {
                    case 'a':
                        e.preventDefault();
                        this.selectAll();
                        break;
                    case 'c':
                        e.preventDefault();
                        this.copySelected();
                        break;
                    case 'v':
                        e.preventDefault();
                        this.pasteFiles();
                        break;
                    case 'x':
                        e.preventDefault();
                        this.cutSelected();
                        break;
                }
            } else {
                switch (e.key) {
                    case 'Delete':
                        e.preventDefault();
                        this.deleteSelected();
                        break;
                    case 'F2':
                        e.preventDefault();
                        this.renameSelected();
                        break;
                    case 'F5':
                        e.preventDefault();
                        this.refresh();
                        break;
                }
            }
        });
    }

    async loadDirectory(path) {
        try {
            const items = await window.fileSystem.listDirectory(path);
            this.renderFiles(items);
            this.currentPath = path;
            this.addressBar.value = path;
            this.updateNavigationButtons();
            this.updateSidebarSelection();
            this.updateBreadcrumb();
            window.fileSystem.setCurrentPath(path);
        } catch (error) {
            this.showError('Failed to load directory: ' + error.message);
        }
    }

    renderFiles(items) {
        this.fileGrid.innerHTML = '';
        
        // Sort items: directories first, then files
        items.sort((a, b) => {
            if (a.type !== b.type) {
                return a.type === 'directory' ? -1 : 1;
            }
            return a.name.localeCompare(b.name);
        });

        items.forEach(item => {
            const fileElement = document.createElement('div');
            fileElement.className = 'file-item';
            fileElement.dataset.path = item.path;
            fileElement.dataset.type = item.type;
            fileElement.dataset.name = item.name;

            const iconClass = window.fileSystem.getFileIcon(item);
            const iconColor = this.getIconColor(item);

            fileElement.innerHTML = `
                <div class="file-icon ${iconColor}">
                    <i class="${iconClass}"></i>
                </div>
                <div class="file-name" title="${item.name}">${item.name}</div>
            `;

            this.fileGrid.appendChild(fileElement);
        });
    }

    getIconColor(item) {
        if (item.type === 'directory') return 'folder';
        
        const extension = item.name.split('.').pop().toLowerCase();
        switch (extension) {
            case 'jpg':
            case 'jpeg':
            case 'png':
            case 'gif':
            case 'bmp':
            case 'svg':
                return 'image';
            case 'txt':
            case 'md':
            case 'doc':
            case 'docx':
                return 'document';
            case 'mp3':
            case 'wav':
            case 'ogg':
            case 'flac':
                return 'audio';
            case 'mp4':
            case 'avi':
            case 'mkv':
            case 'webm':
                return 'video';
            default:
                return '';
        }
    }

    async navigateToPath(path) {
        try {
            const normalizedPath = window.fileSystem.normalizePath(path);
            if (await window.fileSystem.exists(normalizedPath)) {
                const item = await window.fileSystem.getItem(normalizedPath);
                if (item.type === 'directory') {
                    this.addToHistory(normalizedPath);
                    await this.loadDirectory(normalizedPath);
                } else {
                    this.showError('Not a directory: ' + normalizedPath);
                }
            } else {
                this.showError(`Path not found: ${normalizedPath}`);
                // Try to create the directory if it's a standard one
                await this.tryCreateStandardDirectory(normalizedPath);
            }
        } catch (error) {
            this.showError('Navigation failed: ' + error.message);
        }
    }

    async tryCreateStandardDirectory(path) {
        const standardDirs = [
            '/home/user/Desktop',
            '/home/user/Documents', 
            '/home/user/Downloads',
            '/home/user/Pictures',
            '/home/user/Music',
            '/home/user/Videos'
        ];

        if (standardDirs.includes(path)) {
            try {
                await this.ensureStandardDirectories();
                // Try navigation again
                if (await window.fileSystem.exists(path)) {
                    this.addToHistory(path);
                    await this.loadDirectory(path);
                    this.showSuccess('Directory created and opened');
                }
            } catch (error) {
                console.error('Failed to create standard directory:', error);
            }
        }
    }

    addToHistory(path) {
        // Remove any forward history
        this.history = this.history.slice(0, this.historyIndex + 1);
        
        // Add new path if it's different from current
        if (this.history[this.historyIndex] !== path) {
            this.history.push(path);
            this.historyIndex++;
        }
    }

    async goBack() {
        if (this.historyIndex > 0) {
            this.historyIndex--;
            await this.loadDirectory(this.history[this.historyIndex]);
        }
    }

    async goForward() {
        if (this.historyIndex < this.history.length - 1) {
            this.historyIndex++;
            await this.loadDirectory(this.history[this.historyIndex]);
        }
    }

    async goUp() {
        const parentPath = this.currentPath.substring(0, this.currentPath.lastIndexOf('/')) || '/';
        await this.navigateToPath(parentPath);
    }

    async goHome() {
        await this.navigateToPath('/home/user');
    }

    async refresh() {
        await this.loadDirectory(this.currentPath);
    }

    updateNavigationButtons() {
        this.backBtn.disabled = this.historyIndex <= 0;
        this.forwardBtn.disabled = this.historyIndex >= this.history.length - 1;
        this.upBtn.disabled = this.currentPath === '/';
    }

    updateSidebarSelection() {
        this.sidebarItems.forEach(item => {
            item.classList.toggle('active', item.dataset.path === this.currentPath);
        });
    }

    updateBreadcrumb() {
        const pathParts = this.currentPath.split('/').filter(part => part !== '');
        let breadcrumbHTML = '';
        let currentPath = '';

        // Add root
        breadcrumbHTML += `<span class="breadcrumb-item" data-path="/">
            <i class="fas fa-hdd"></i> Root
        </span>`;

        if (pathParts.length > 0) {
            breadcrumbHTML += '<span class="breadcrumb-separator">/</span>';
        }

        // Add path parts
        pathParts.forEach((part, index) => {
            currentPath += '/' + part;
            const isLast = index === pathParts.length - 1;
            
            // Friendly names for common directories
            const friendlyNames = {
                'home': 'Home',
                'user': 'User',
                'Desktop': 'Desktop',
                'Documents': 'Documents',
                'Downloads': 'Downloads',
                'Pictures': 'Pictures',
                'Music': 'Music',
                'Videos': 'Videos'
            };
            
            const displayName = friendlyNames[part] || part;
            
            breadcrumbHTML += `<span class="breadcrumb-item ${isLast ? 'active' : ''}" data-path="${currentPath}">
                ${displayName}
            </span>`;
            
            if (!isLast) {
                breadcrumbHTML += '<span class="breadcrumb-separator">/</span>';
            }
        });

        this.breadcrumb.innerHTML = breadcrumbHTML;

        // Add click listeners to breadcrumb items
        this.breadcrumb.querySelectorAll('.breadcrumb-item').forEach(item => {
            if (!item.classList.contains('active')) {
                item.addEventListener('click', () => {
                    this.navigateToPath(item.dataset.path);
                });
            }
        });
    }

    selectFile(fileElement, multiSelect = false) {
        if (!multiSelect) {
            this.clearSelection();
        }

        fileElement.classList.add('selected');
        this.selectedItems.add(fileElement.dataset.path);
    }

    clearSelection() {
        this.fileGrid.querySelectorAll('.file-item.selected').forEach(item => {
            item.classList.remove('selected');
        });
        this.selectedItems.clear();
    }

    selectAll() {
        this.fileGrid.querySelectorAll('.file-item').forEach(item => {
            item.classList.add('selected');
            this.selectedItems.add(item.dataset.path);
        });
    }

    async openFile(fileElement) {
        const path = fileElement.dataset.path;
        const type = fileElement.dataset.type;
        const name = fileElement.dataset.name;

        if (type === 'directory') {
            await this.navigateToPath(path);
        } else if (type === 'application') {
            // Launch application
            try {
                const item = await window.fileSystem.getItem(path);
                const appId = item.metadata?.appId;
                if (appId) {
                    window.appManager.openApp(appId);
                    this.showSuccess(`Launched ${name}`);
                } else {
                    this.showError('Invalid application file');
                }
            } catch (error) {
                this.showError('Failed to launch application: ' + error.message);
            }
        } else {
            // Open file with appropriate application
            const extension = name.split('.').pop().toLowerCase();
            
            switch (extension) {
                case 'txt':
                case 'md':
                case 'log':
                case 'conf':
                case 'js':
                case 'html':
                case 'css':
                case 'json':
                    try {
                        const content = await window.fileSystem.readFile(path);
                        window.appManager.openApp('text-editor', {
                            fileName: name,
                            content: content,
                            filePath: path
                        });
                    } catch (error) {
                        this.showError('Failed to open file: ' + error.message);
                    }
                    break;
                case 'mp3':
                case 'wav':
                case 'ogg':
                case 'flac':
                    window.appManager.openApp('music-player', { filePath: path });
                    break;
                default:
                    this.showError('No application associated with this file type');
            }
        }
    }

    showContextMenu(x, y, fileItem) {
        let items;
        
        if (fileItem) {
            // File/folder context menu with context-aware items
            const isFolder = fileItem.type === 'directory';
            items = [
                { 
                    label: isFolder ? 'Open' : 'Open', 
                    icon: isFolder ? 'folder-open' : 'file', 
                    action: 'open' 
                },
                'separator',
                { label: 'Cut', icon: 'cut', action: 'cut', shortcut: 'Ctrl+X' },
                { label: 'Copy', icon: 'copy', action: 'copy', shortcut: 'Ctrl+C' },
                { label: 'Rename', icon: 'edit', action: 'rename', shortcut: 'F2' },
                { label: 'Delete', icon: 'trash', action: 'delete', shortcut: 'Del' },
                'separator',
                { label: 'Properties', icon: 'info-circle', action: 'properties' }
            ];
        } else {
            // Empty space context menu
            const hasClipboard = localStorage.getItem('miniOS_clipboard');
            items = [
                { label: 'New Folder', icon: 'folder-plus', action: 'new-folder' },
                { label: 'New File', icon: 'file-plus', action: 'new-file' },
                'separator',
                { 
                    label: 'Paste', 
                    icon: 'paste', 
                    action: 'paste', 
                    shortcut: 'Ctrl+V',
                    disabled: !hasClipboard 
                },
                'separator',
                { label: 'Refresh', icon: 'sync', action: 'refresh', shortcut: 'F5' }
            ];
        }

        ContextMenu.show({
            x, y,
            items,
            onSelect: (action) => this.handleContextAction(action, fileItem),
            context: fileItem ? 'file' : 'empty'
        });
    }

    handleContextAction(action, fileItem) {
        console.log('[FileManager] Context action triggered:', action, 'fileItem:', fileItem);
        console.log('[FileManager] Selected items before action:', this.selectedItems);
        
        switch (action) {
            case 'open':
                if (fileItem) this.openFile(fileItem);
                break;
            case 'new-folder':
                this.createNewFolder();
                break;
            case 'new-file':
                this.createNewFile();
                break;
            case 'cut':
                console.log('[FileManager] Cut action triggered');
                this.cutSelected();
                break;
            case 'copy':
                console.log('[FileManager] Copy action triggered');
                this.copySelected();
                break;
            case 'paste':
                console.log('[FileManager] Paste action triggered');
                this.pasteFiles();
                break;
            case 'delete':
                this.deleteSelected();
                break;
            case 'rename':
                this.renameSelected();
                break;
            case 'refresh':
                this.refresh();
                break;
            case 'properties':
                if (fileItem) this.showProperties(fileItem);
                break;
        }
    }

    async createNewFolder() {
        try {
            const name = await window.Modal.prompt(
                'Create New Folder',
                'Enter folder name:',
                'New Folder'
            );
            
            try {
                await window.fileSystem.createDirectory(this.currentPath, name);
                await this.refresh();
                this.showSuccess('Folder created successfully');
            } catch (error) {
                this.showError('Failed to create folder: ' + error.message);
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
                await window.fileSystem.createFile(this.currentPath, name, '');
                await this.refresh();
                this.showSuccess('File created successfully');
            } catch (error) {
                this.showError('Failed to create file: ' + error.message);
            }
        } catch (error) {
            // User cancelled
        }
    }

    copySelected() {
        console.log('[FileManager] copySelected called, selectedItems:', this.selectedItems);
        
        if (this.selectedItems.size === 0) {
            console.log('[FileManager] No items selected for copy');
            this.showError('No files selected. Click on a file to select it first.');
            return;
        }

        // Get the full paths of selected items (same as cut operation)
        const selectedPaths = Array.from(this.selectedItems);
        console.log('[FileManager] Copying paths:', selectedPaths);
        
        const clipboardData = {
            action: 'copy',
            items: selectedPaths
        };
        
        localStorage.setItem('miniOS_clipboard', JSON.stringify(clipboardData));
        console.log('[FileManager] Clipboard set to:', clipboardData);
        console.log('[FileManager] Clipboard verification:', localStorage.getItem('miniOS_clipboard'));
        
        this.showSuccess(`${this.selectedItems.size} item(s) copied to clipboard`);
    }

    cutSelected() {
        if (this.selectedItems.size === 0) {
            this.showError('No files selected. Click on a file to select it first.');
            return;
        }

        // Get the full paths of selected items  
        const selectedPaths = Array.from(this.selectedItems);
        
        localStorage.setItem('miniOS_clipboard', JSON.stringify({
            action: 'cut',
            items: selectedPaths
        }));
        
        this.showSuccess(`${this.selectedItems.size} item(s) cut to clipboard`);
    }

    async pasteFiles() {
        console.log('[FileManager] pasteFiles called');
        const clipboard = localStorage.getItem('miniOS_clipboard');
        console.log('[FileManager] Clipboard content:', clipboard);
        
        if (!clipboard) {
            this.showError('Nothing to paste');
            return;
        }

        try {
            const data = JSON.parse(clipboard);
            const { action, items } = data;
            console.log('[FileManager] Paste data:', { action, items });
            
            if (!items || items.length === 0) {
                this.showError('Nothing to paste');
                return;
            }

            // Validate clipboard data
            if (!action || !Array.isArray(items)) {
                this.showError('Invalid clipboard data');
                localStorage.removeItem('miniOS_clipboard');
                return;
            }

            let successCount = 0;
            let errorCount = 0;

            for (const itemPath of items) {
                try {
                    // Check if file exists first
                    const exists = await window.fileSystem.exists(itemPath);
                    if (!exists) {
                        console.warn(`[FileManager] File not found during paste: ${itemPath}`);
                        errorCount++;
                        continue;
                    }

                    const item = await window.fileSystem.getItem(itemPath);
                    if (!item) {
                        console.warn(`[FileManager] Could not get item: ${itemPath}`);
                        errorCount++;
                        continue;
                    }

                    // Generate new name in current directory
                    const fileName = itemPath.split('/').pop();
                    const newPath = window.fileSystem.joinPath(this.currentPath, fileName);
                    
                    // Check if file already exists and generate unique name
                    let finalPath = newPath;
                    let counter = 1;
                    while (await window.fileSystem.exists(finalPath)) {
                        const ext = fileName.includes('.') ? '.' + fileName.split('.').pop() : '';
                        const baseName = fileName.includes('.') ? fileName.substring(0, fileName.lastIndexOf('.')) : fileName;
                        finalPath = window.fileSystem.joinPath(this.currentPath, `${baseName}_copy${counter}${ext}`);
                        counter++;
                    }

                    if (action === 'copy') {
                        // Copy the item
                        if (item.type === 'directory') {
                            await window.fileSystem.createDirectory(finalPath);
                            // Note: This is a simple copy, doesn't handle nested directories
                        } else {
                            await window.fileSystem.createFile(finalPath, item.content || '');
                        }
                    } else if (action === 'cut') {
                        // Move the item
                        await window.fileSystem.moveItem(itemPath, finalPath);
                    }
                    
                    successCount++;
                } catch (error) {
                    console.error('Paste error for item:', itemPath, error);
                    errorCount++;
                }
            }

            // Clear clipboard if it was a cut operation
            if (action === 'cut') {
                localStorage.removeItem('miniOS_clipboard');
            }

            // Show results
            if (successCount > 0 && errorCount === 0) {
                this.showSuccess(`${successCount} item(s) ${action === 'copy' ? 'copied' : 'moved'} successfully`);
            } else if (successCount > 0 && errorCount > 0) {
                this.showSuccess(`${successCount} item(s) ${action === 'copy' ? 'copied' : 'moved'} successfully`);
                this.showError(`${errorCount} item(s) failed (files may have been deleted or moved)`);
            } else if (errorCount > 0) {
                this.showError(`Failed to ${action === 'copy' ? 'copy' : 'move'} items (files may have been deleted or moved)`);
                // Clear invalid clipboard
                localStorage.removeItem('miniOS_clipboard');
            }

            this.refresh();
        } catch (error) {
            this.showError('Paste failed: ' + error.message);
        }
    }

    async deleteSelected() {
        if (this.selectedItems.size > 0) {
            try {
                await window.Modal.confirm(
                    'Delete Items',
                    `Are you sure you want to delete ${this.selectedItems.size} item(s)?`,
                    { danger: true, okText: 'Delete' }
                );
                
                let deleted = 0;
                for (const path of this.selectedItems) {
                    try {
                        await window.fileSystem.deleteItem(path);
                        deleted++;
                    } catch (error) {
                        console.error('Failed to delete:', path, error);
                    }
                }
                await this.refresh();
                this.showSuccess(`${deleted} item(s) deleted`);
            } catch (error) {
                // User cancelled
            }
        }
    }

    async renameSelected() {
        if (this.selectedItems.size === 1) {
            const path = Array.from(this.selectedItems)[0];
            const item = await window.fileSystem.getItem(path);
            
            try {
                const newName = await window.Modal.prompt(
                    'Rename Item',
                    'Enter new name:',
                    item.name
                );
                
                if (newName && newName !== item.name) {
                    try {
                        const newPath = path.substring(0, path.lastIndexOf('/') + 1) + newName;
                        await window.fileSystem.moveItem(path, newPath);
                        await this.refresh();
                        this.showSuccess('Item renamed successfully');
                    } catch (error) {
                        this.showError('Rename failed: ' + error.message);
                    }
                }
            } catch (error) {
                // User cancelled
            }
        }
    }

    async showProperties(fileItem) {
        const path = fileItem.dataset.path;
        const item = await window.fileSystem.getItem(path);
        
        const properties = {
            'Name': item.name,
            'Type': item.type === 'directory' ? 'Folder' : 'File',
            'Size': item.type === 'file' ? window.fileSystem.formatFileSize(item.size) : 'N/A',
            'Created': window.fileSystem.formatDate(item.created),
            'Modified': window.fileSystem.formatDate(item.modified),
            'Path': path
        };

        let content = `Properties for: ${item.name}\n\n`;
        for (const [key, value] of Object.entries(properties)) {
            content += `${key}: ${value}\n`;
        }

        window.appManager.openApp('text-editor', {
            fileName: `Properties - ${item.name}`,
            content: content
        });
    }

    showError(message) {
        window.desktop.showNotification(message, 'error');
    }

    showSuccess(message) {
        window.desktop.showNotification(message, 'success');
    }
}

// Register the app class globally
window.FileManagerApp = FileManagerApp;
