# ZeroS v1.1.0 "Harmony" - Web-Based Operating System

A fully functional web-based operating system built with vanilla HTML, CSS, and JavaScript. Experience the power of a modern desktop environment with enhanced performance and real functionality!

## 🚀 Features

### 🖥️ Desktop Environment
- **Linux-inspired UI** with authentic desktop experience
- **Advanced Window Management** - Drag, resize, minimize, maximize windows
- **Enhanced Taskbar** with start menu and system tray
- **Desktop Icons** and context menus with improved interactions
- **6 Beautiful Themes** - Matrix, Retro, Ubuntu, Terminal, Blue, and Default
- **Event-Driven Architecture** with professional Event Bus system

### 📁 Enhanced File System (v1.1.0)
- **IndexedDB Storage** - 50MB to 1GB+ capacity (upgraded from 5-10MB localStorage)
- **Binary File Support** - Store images, audio, and any file type as Blobs
- **Async Operations** - Non-blocking file operations for better performance
- **Standard Directories** - Home, Desktop, Documents, Downloads, Pictures, Music, Videos
- **Auto-Directory Creation** - Missing directories are created automatically
- **Enhanced File Manager** with breadcrumb navigation and improved UI

### 🎵 Applications

#### **File Manager** (Enhanced)
- **Breadcrumb Navigation** - Click any path segment to navigate
- **Standard Directories** - Downloads, Pictures, Videos, Music folders
- **Enhanced File Grid** - Modern layout with hover effects and animations
- **Improved Sidebar** - Quick access to common directories
- **Smart Icons** - Color-coded file type icons
- **Drag & Drop Support** - Enhanced visual feedback
### Applications

#### 📁 File Manager
- Browse directories and files
- Create, delete, rename files and folders
- File operations (cut, copy, paste)
- Sidebar with quick access locations
- File properties and information

#### 📝 Text Editor
- Syntax highlighting and line numbers
- Find and replace functionality
- Undo/redo operations
- Auto-completion for brackets and quotes
- File operations (new, open, save)

#### 🧮 Calculator
- Basic arithmetic operations
- Keyboard input support
- Memory functions
- Calculation history
- Scientific functions (extensible)

#### 💻 Terminal
- Full command-line interface
- 25+ built-in commands (ls, cd, mkdir, cat, etc.)
- Command history and auto-completion
- File system integration
- Process management

#### 🌐 Browser
- Web browsing capabilities
- Bookmark management
- Navigation history
- Custom start page
- Settings and privacy controls

#### 🎵 Music Player
- Playlist management
- Playback controls
- Volume control
- Track information display
- Simulated audio playback

## 🎨 Themes

MiniOS includes 6 beautiful themes:
- **Dark** - Default dark theme with green accents
- **Matrix** - Classic matrix-style green on black
- **Retro** - Purple and pink synthwave aesthetic
- **Ubuntu** - Orange and purple Ubuntu-inspired colors
- **Terminal** - Classic green terminal colors
- **Blue** - Modern blue color scheme

## ⌨️ Keyboard Shortcuts

### Global Shortcuts
- `Ctrl + Alt + T` - Open Terminal
- `Ctrl + Alt + F` - Open File Manager
- `Ctrl + Alt + E` - Open Text Editor
- `Alt + F4` - Close active window
- `Windows Key` - Toggle start menu

### Application-Specific Shortcuts
- **Text Editor**: `Ctrl + S` (Save), `Ctrl + Z` (Undo), `Ctrl + F` (Find)
- **Terminal**: `Tab` (Auto-complete), `↑/↓` (Command history)
- **Browser**: `Ctrl + L` (Focus URL bar), `Ctrl + R` (Refresh)
- **Calculator**: Number keys, operators, `Enter` (Calculate)

## 🏗️ Project Structure

```
mini-web-os/
├── index.html              # Main entry point
├── css/
│   ├── desktop.css         # Desktop environment styles
│   ├── window-manager.css  # Window styling
│   ├── applications.css    # App-specific styles
│   └── themes.css          # Theme system
├── js/
│   ├── core/
│   │   ├── desktop.js      # Desktop environment
│   │   ├── window-manager.js # Window management
│   │   ├── file-system.js  # Virtual file system
│   │   └── app-manager.js  # Application launcher
│   └── apps/
│       ├── file-manager.js
│       ├── text-editor.js
│       ├── calculator.js
│       ├── terminal.js
│       ├── browser.js
│       └── music-player.js
└── README.md
```

## 🚀 Getting Started

1. **Clone or download** the project files
2. **Open `index.html`** in a modern web browser
3. **Wait for the boot sequence** to complete
4. **Explore the desktop** and applications!

### System Requirements
- Modern web browser (Chrome, Firefox, Safari, Edge)
- JavaScript enabled
- Local storage support
- Minimum 1024x768 screen resolution

## 🎯 Usage Guide

### First Boot
1. The system will show a boot screen with loading animation
2. After loading, you'll see the desktop with icons and taskbar
3. Double-click desktop icons or use the start menu to launch apps

### File System
- Default user directory: `/home/user`
- Sample files are created automatically
- All changes are saved to localStorage

### Customization
- Click the theme button (top-right) to change themes
- Right-click desktop for context menu options
- Use terminal commands to manage files and system

## 🔧 Technical Details

### Architecture
- **Modular design** with separate core systems and applications
- **Event-driven architecture** for inter-component communication
- **Object-oriented JavaScript** with class-based components
- **CSS Grid and Flexbox** for responsive layouts

### Storage
- **localStorage** for file system and user data
- **JSON serialization** for complex data structures
- **Automatic persistence** across browser sessions

### Performance
- **Efficient DOM manipulation** with minimal reflows
- **Event delegation** for better performance
- **Lazy loading** of application content
- **Memory management** with cleanup on window close

## 🛠️ Extending MiniOS

### Adding New Applications
1. Create a new JavaScript file in `js/apps/`
2. Implement the application class with required methods
3. Register the app in `app-manager.js`
4. Add CSS styles in `applications.css`

### Adding New Themes
1. Define CSS custom properties in `themes.css`
2. Create theme-specific styles
3. Add theme option to the theme selector

### Adding Terminal Commands
1. Add command definition to `terminal.js`
2. Implement the command function
3. Update help text and auto-completion

## 🐛 Known Limitations

- **Audio playback** is simulated (no actual audio files)
- **Browser iframe** has CORS limitations
- **File uploads** are not implemented
- **Network operations** are limited to localStorage
- **Mobile responsiveness** is basic

## 🤝 Contributing

This project is designed for learning and experimentation. Feel free to:
- Add new features and applications
- Improve existing functionality
- Create new themes
- Optimize performance
- Fix bugs and issues

## 📄 License

This project is open source and available under the MIT License.

## 🎉 Acknowledgments

- Inspired by classic Linux desktop environments
- Uses Font Awesome icons
- Ubuntu and Ubuntu Mono fonts from Google Fonts
- Built with modern web standards

---

**Enjoy exploring ZeroS v1.1.0 "Harmony"!** 🖥️✨

For questions, suggestions, or contributions, feel free to reach out or create issues in the project repository.
