// Browser Application
class BrowserApp {
    constructor(windowId, args = {}) {
        this.windowId = windowId;
        this.window = window.windowManager.getWindow(windowId);
        this.currentUrl = args.url || 'about:blank';
        this.history = [];
        this.historyIndex = -1;
        this.bookmarks = this.loadBookmarks();
        
        this.initializeElements();
        this.setupEventListeners();
        this.loadInitialPage();
    }

    initializeElements() {
        const content = this.window.element.querySelector('.window-content');
        this.backBtn = content.querySelector('#browser-back');
        this.forwardBtn = content.querySelector('#browser-forward');
        this.refreshBtn = content.querySelector('#browser-refresh');
        this.homeBtn = content.querySelector('#browser-home');
        this.urlBar = content.querySelector('#browser-url');
        this.goBtn = content.querySelector('#browser-go');
        this.loadingIndicator = content.querySelector('#browser-loading');
        this.iframe = content.querySelector('#browser-iframe');
    }

    setupEventListeners() {
        // Navigation buttons
        this.backBtn.addEventListener('click', () => this.goBack());
        this.forwardBtn.addEventListener('click', () => this.goForward());
        this.refreshBtn.addEventListener('click', () => this.refresh());
        this.homeBtn.addEventListener('click', () => this.goHome());
        this.goBtn.addEventListener('click', () => this.navigate());

        // URL bar
        this.urlBar.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.navigate();
            }
        });

        this.urlBar.addEventListener('focus', () => {
            this.urlBar.select();
        });

        // Iframe events
        this.iframe.addEventListener('load', () => {
            this.onPageLoad();
        });

        this.iframe.addEventListener('error', () => {
            this.onPageError();
        });

        // Keyboard shortcuts
        this.window.element.addEventListener('keydown', (e) => {
            if (e.ctrlKey) {
                switch (e.key.toLowerCase()) {
                    case 'r':
                        e.preventDefault();
                        this.refresh();
                        break;
                    case 'l':
                        e.preventDefault();
                        this.urlBar.focus();
                        this.urlBar.select();
                        break;
                    case 'd':
                        e.preventDefault();
                        this.addBookmark();
                        break;
                    case 'h':
                        e.preventDefault();
                        this.goHome();
                        break;
                }
            } else if (e.altKey) {
                switch (e.key) {
                    case 'ArrowLeft':
                        e.preventDefault();
                        this.goBack();
                        break;
                    case 'ArrowRight':
                        e.preventDefault();
                        this.goForward();
                        break;
                }
            }
        });
    }

    loadInitialPage() {
        if (this.currentUrl === 'about:blank') {
            this.showStartPage();
        } else {
            this.loadUrl(this.currentUrl);
        }
    }

    navigate() {
        const url = this.urlBar.value.trim();
        if (!url) return;

        this.loadUrl(url);
    }

    loadUrl(url) {
        // Handle special URLs
        if (url.startsWith('about:')) {
            this.handleSpecialUrl(url);
            return;
        }

        // Add protocol if missing
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
            // Check if it looks like a domain
            if (url.includes('.') && !url.includes(' ')) {
                url = 'https://' + url;
            } else {
                // Treat as search query
                url = `https://www.google.com/search?q=${encodeURIComponent(url)}`;
            }
        }

        this.showLoading();
        this.currentUrl = url;
        this.urlBar.value = url;
        
        try {
            this.iframe.src = url;
            this.addToHistory(url);
        } catch (error) {
            this.onPageError();
        }
    }

    handleSpecialUrl(url) {
        switch (url) {
            case 'about:blank':
                this.showBlankPage();
                break;
            case 'about:home':
            case 'about:start':
                this.showStartPage();
                break;
            case 'about:bookmarks':
                this.showBookmarks();
                break;
            case 'about:history':
                this.showHistory();
                break;
            case 'about:settings':
                this.showSettings();
                break;
            default:
                this.showErrorPage(`Unknown URL: ${url}`);
        }
    }

    showBlankPage() {
        this.iframe.srcdoc = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Blank Page</title>
                <style>
                    body { 
                        margin: 0; 
                        padding: 0; 
                        background: #1a1a1a; 
                        color: #ffffff;
                        font-family: 'Ubuntu', sans-serif;
                    }
                </style>
            </head>
            <body></body>
            </html>
        `;
        this.hideLoading();
    }

    showStartPage() {
        const bookmarksList = this.bookmarks.map(bookmark => 
            `<div class="bookmark-item" onclick="parent.loadBookmark('${bookmark.url}')">
                <div class="bookmark-icon">🔗</div>
                <div class="bookmark-title">${bookmark.title}</div>
            </div>`
        ).join('');

        this.iframe.srcdoc = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>MiniOS Browser - Start Page</title>
                <style>
                    body {
                        margin: 0;
                        padding: 40px;
                        background: linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%);
                        color: #ffffff;
                        font-family: 'Ubuntu', sans-serif;
                        min-height: 100vh;
                        box-sizing: border-box;
                    }
                    
                    .header {
                        text-align: center;
                        margin-bottom: 40px;
                    }
                    
                    .logo {
                        font-size: 3rem;
                        color: #00ff41;
                        margin-bottom: 10px;
                    }
                    
                    .title {
                        font-size: 2rem;
                        font-weight: 300;
                        margin-bottom: 10px;
                    }
                    
                    .subtitle {
                        color: rgba(255, 255, 255, 0.7);
                        font-size: 1.1rem;
                    }
                    
                    .search-container {
                        max-width: 600px;
                        margin: 0 auto 40px;
                        position: relative;
                    }
                    
                    .search-input {
                        width: 100%;
                        padding: 15px 20px;
                        font-size: 1.1rem;
                        background: rgba(255, 255, 255, 0.1);
                        border: 1px solid rgba(0, 255, 65, 0.3);
                        border-radius: 25px;
                        color: #ffffff;
                        outline: none;
                        box-sizing: border-box;
                    }
                    
                    .search-input:focus {
                        border-color: #00ff41;
                        box-shadow: 0 0 0 2px rgba(0, 255, 65, 0.2);
                    }
                    
                    .quick-links {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                        gap: 20px;
                        max-width: 800px;
                        margin: 0 auto 40px;
                    }
                    
                    .quick-link {
                        background: rgba(255, 255, 255, 0.05);
                        border: 1px solid rgba(0, 255, 65, 0.2);
                        border-radius: 10px;
                        padding: 20px;
                        text-align: center;
                        cursor: pointer;
                        transition: all 0.3s ease;
                        text-decoration: none;
                        color: #ffffff;
                    }
                    
                    .quick-link:hover {
                        background: rgba(0, 255, 65, 0.1);
                        border-color: #00ff41;
                        transform: translateY(-2px);
                    }
                    
                    .quick-link-icon {
                        font-size: 2rem;
                        margin-bottom: 10px;
                        color: #00ff41;
                    }
                    
                    .quick-link-title {
                        font-size: 1.1rem;
                        font-weight: 500;
                        margin-bottom: 5px;
                    }
                    
                    .quick-link-desc {
                        font-size: 0.9rem;
                        color: rgba(255, 255, 255, 0.7);
                    }
                    
                    .bookmarks-section {
                        max-width: 800px;
                        margin: 0 auto;
                    }
                    
                    .section-title {
                        font-size: 1.5rem;
                        margin-bottom: 20px;
                        color: #00ff41;
                        text-align: center;
                    }
                    
                    .bookmarks-grid {
                        display: grid;
                        grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
                        gap: 15px;
                    }
                    
                    .bookmark-item {
                        background: rgba(255, 255, 255, 0.05);
                        border: 1px solid rgba(255, 255, 255, 0.1);
                        border-radius: 8px;
                        padding: 15px;
                        text-align: center;
                        cursor: pointer;
                        transition: all 0.2s ease;
                    }
                    
                    .bookmark-item:hover {
                        background: rgba(0, 255, 65, 0.1);
                        border-color: rgba(0, 255, 65, 0.3);
                    }
                    
                    .bookmark-icon {
                        font-size: 1.5rem;
                        margin-bottom: 8px;
                    }
                    
                    .bookmark-title {
                        font-size: 0.9rem;
                        word-break: break-word;
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <div class="logo">🌐</div>
                    <div class="title">MiniOS Browser</div>
                    <div class="subtitle">Your gateway to the web</div>
                </div>
                
                <div class="search-container">
                    <input type="text" class="search-input" placeholder="Search the web or enter a URL..." 
                           onkeypress="if(event.key==='Enter') parent.searchWeb(this.value)">
                </div>
                
                <div class="quick-links">
                    <a href="#" class="quick-link" onclick="parent.loadBookmark('https://www.google.com')">
                        <div class="quick-link-icon">🔍</div>
                        <div class="quick-link-title">Google</div>
                        <div class="quick-link-desc">Search the web</div>
                    </a>
                    <a href="#" class="quick-link" onclick="parent.loadBookmark('https://www.github.com')">
                        <div class="quick-link-icon">💻</div>
                        <div class="quick-link-title">GitHub</div>
                        <div class="quick-link-desc">Code repository</div>
                    </a>
                    <a href="#" class="quick-link" onclick="parent.loadBookmark('https://www.wikipedia.org')">
                        <div class="quick-link-icon">📚</div>
                        <div class="quick-link-title">Wikipedia</div>
                        <div class="quick-link-desc">Free encyclopedia</div>
                    </a>
                    <a href="#" class="quick-link" onclick="parent.loadBookmark('https://www.youtube.com')">
                        <div class="quick-link-icon">🎥</div>
                        <div class="quick-link-title">YouTube</div>
                        <div class="quick-link-desc">Video platform</div>
                    </a>
                </div>
                
                ${bookmarksList ? `
                <div class="bookmarks-section">
                    <div class="section-title">Your Bookmarks</div>
                    <div class="bookmarks-grid">
                        ${bookmarksList}
                    </div>
                </div>
                ` : ''}
            </body>
            </html>
        `;
        
        this.currentUrl = 'about:start';
        this.urlBar.value = 'about:start';
        this.hideLoading();
    }

    showErrorPage(message) {
        this.iframe.srcdoc = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Error</title>
                <style>
                    body {
                        margin: 0;
                        padding: 40px;
                        background: #1a1a1a;
                        color: #ffffff;
                        font-family: 'Ubuntu', sans-serif;
                        text-align: center;
                    }
                    .error-icon { font-size: 4rem; color: #ff6b6b; margin-bottom: 20px; }
                    .error-title { font-size: 2rem; margin-bottom: 15px; }
                    .error-message { font-size: 1.1rem; color: rgba(255, 255, 255, 0.7); margin-bottom: 30px; }
                    .error-actions button {
                        padding: 10px 20px;
                        margin: 0 10px;
                        background: #00ff41;
                        color: #000;
                        border: none;
                        border-radius: 5px;
                        cursor: pointer;
                        font-size: 1rem;
                    }
                </style>
            </head>
            <body>
                <div class="error-icon">⚠️</div>
                <div class="error-title">Page Load Error</div>
                <div class="error-message">${message}</div>
                <div class="error-actions">
                    <button onclick="parent.refresh()">Try Again</button>
                    <button onclick="parent.goHome()">Go Home</button>
                </div>
            </body>
            </html>
        `;
        this.hideLoading();
    }

    showLoading() {
        this.loadingIndicator.classList.remove('hidden');
    }

    hideLoading() {
        this.loadingIndicator.classList.add('hidden');
    }

    onPageLoad() {
        this.hideLoading();
        this.updateNavigationButtons();
        
        // Try to get the page title
        try {
            const iframeDoc = this.iframe.contentDocument || this.iframe.contentWindow.document;
            const title = iframeDoc.title;
            if (title) {
                this.window.element.querySelector('.window-title span').textContent = `Browser - ${title}`;
            }
        } catch (error) {
            // Cross-origin restrictions prevent access to iframe content
        }
    }

    onPageError() {
        this.showErrorPage('Failed to load the requested page. Please check the URL and try again.');
    }

    addToHistory(url) {
        // Remove any forward history
        this.history = this.history.slice(0, this.historyIndex + 1);
        
        // Add new URL if it's different from current
        if (this.history[this.historyIndex] !== url) {
            this.history.push(url);
            this.historyIndex++;
        }
        
        this.updateNavigationButtons();
    }

    updateNavigationButtons() {
        this.backBtn.disabled = this.historyIndex <= 0;
        this.forwardBtn.disabled = this.historyIndex >= this.history.length - 1;
    }

    goBack() {
        if (this.historyIndex > 0) {
            this.historyIndex--;
            this.loadUrl(this.history[this.historyIndex]);
        }
    }

    goForward() {
        if (this.historyIndex < this.history.length - 1) {
            this.historyIndex++;
            this.loadUrl(this.history[this.historyIndex]);
        }
    }

    refresh() {
        this.showLoading();
        this.iframe.src = this.iframe.src;
    }

    goHome() {
        this.loadUrl('about:start');
    }

    // Methods called from iframe content
    searchWeb(query) {
        if (query.trim()) {
            this.loadUrl(`https://www.google.com/search?q=${encodeURIComponent(query)}`);
        }
    }

    loadBookmark(url) {
        this.loadUrl(url);
    }

    // Bookmark management
    async addBookmark() {
        if (this.currentUrl.startsWith('about:')) {
            window.desktop.showNotification('Cannot bookmark special pages', 'info');
            return;
        }

        try {
            const title = await window.Modal.prompt(
                'Add Bookmark',
                'Enter bookmark title:',
                this.getPageTitle()
            );
            
            const bookmark = {
                title: title,
                url: this.currentUrl,
                created: Date.now()
            };
            
            this.bookmarks.push(bookmark);
            this.saveBookmarks();
            window.desktop.showNotification('Bookmark added', 'success');
        } catch (error) {
            // User cancelled
        }
    }

    loadBookmarks() {
        try {
            return JSON.parse(localStorage.getItem('miniOS_browser_bookmarks') || '[]');
        } catch (error) {
            return [];
        }
    }

    saveBookmarks() {
        localStorage.setItem('miniOS_browser_bookmarks', JSON.stringify(this.bookmarks));
    }

    getPageTitle() {
        try {
            const iframeDoc = this.iframe.contentDocument || this.iframe.contentWindow.document;
            return iframeDoc.title || 'Untitled';
        } catch (error) {
            return 'Untitled';
        }
    }

    showBookmarks() {
        const bookmarksList = this.bookmarks.map(bookmark => 
            `<div class="bookmark-entry">
                <a href="#" onclick="parent.loadBookmark('${bookmark.url}')">${bookmark.title}</a>
                <span class="bookmark-url">${bookmark.url}</span>
                <button onclick="parent.removeBookmark('${bookmark.url}')">Remove</button>
            </div>`
        ).join('');

        this.iframe.srcdoc = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Bookmarks</title>
                <style>
                    body { padding: 20px; background: #1a1a1a; color: #ffffff; font-family: 'Ubuntu', sans-serif; }
                    .bookmark-entry { margin-bottom: 15px; padding: 10px; background: rgba(255,255,255,0.05); border-radius: 5px; }
                    .bookmark-url { display: block; font-size: 0.9rem; color: rgba(255,255,255,0.7); margin: 5px 0; }
                    a { color: #00ff41; text-decoration: none; }
                    button { background: #ff6b6b; color: white; border: none; padding: 5px 10px; border-radius: 3px; cursor: pointer; }
                </style>
            </head>
            <body>
                <h1>Bookmarks</h1>
                ${bookmarksList || '<p>No bookmarks yet.</p>'}
            </body>
            </html>
        `;
        
        this.currentUrl = 'about:bookmarks';
        this.urlBar.value = 'about:bookmarks';
        this.hideLoading();
    }

    removeBookmark(url) {
        this.bookmarks = this.bookmarks.filter(bookmark => bookmark.url !== url);
        this.saveBookmarks();
        this.showBookmarks(); // Refresh the bookmarks page
        window.desktop.showNotification('Bookmark removed', 'success');
    }

    showHistory() {
        const historyList = this.history.map((url, index) => 
            `<div class="history-entry">
                <a href="#" onclick="parent.loadBookmark('${url}')">${url}</a>
            </div>`
        ).join('');

        this.iframe.srcdoc = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>History</title>
                <style>
                    body { padding: 20px; background: #1a1a1a; color: #ffffff; font-family: 'Ubuntu', sans-serif; }
                    .history-entry { margin-bottom: 10px; padding: 8px; background: rgba(255,255,255,0.05); border-radius: 5px; }
                    a { color: #00ff41; text-decoration: none; }
                </style>
            </head>
            <body>
                <h1>Browsing History</h1>
                ${historyList || '<p>No history yet.</p>'}
            </body>
            </html>
        `;
        
        this.currentUrl = 'about:history';
        this.urlBar.value = 'about:history';
        this.hideLoading();
    }

    showSettings() {
        this.iframe.srcdoc = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Browser Settings</title>
                <style>
                    body { padding: 20px; background: #1a1a1a; color: #ffffff; font-family: 'Ubuntu', sans-serif; }
                    .setting { margin-bottom: 20px; }
                    button { background: #00ff41; color: #000; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; }
                </style>
            </head>
            <body>
                <h1>Browser Settings</h1>
                <div class="setting">
                    <h3>Privacy</h3>
                    <button onclick="parent.clearHistory()">Clear History</button>
                    <button onclick="parent.clearBookmarks()">Clear Bookmarks</button>
                </div>
                <div class="setting">
                    <h3>Home Page</h3>
                    <button onclick="parent.setHomePage()">Set Current Page as Home</button>
                </div>
            </body>
            </html>
        `;
        
        this.currentUrl = 'about:settings';
        this.urlBar.value = 'about:settings';
        this.hideLoading();
    }

    clearHistory() {
        this.history = [];
        this.historyIndex = -1;
        this.updateNavigationButtons();
        window.desktop.showNotification('History cleared', 'success');
    }

    clearBookmarks() {
        this.bookmarks = [];
        this.saveBookmarks();
        window.desktop.showNotification('Bookmarks cleared', 'success');
    }

    setHomePage() {
        localStorage.setItem('miniOS_browser_homepage', this.currentUrl);
        window.desktop.showNotification('Home page set', 'success');
    }
}

// Register the app class globally
window.BrowserApp = BrowserApp;
