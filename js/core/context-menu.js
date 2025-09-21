// ContextMenu System - Unified for Desktop & Apps
// Usage: ContextMenu.show({x, y, items, onSelect, context})

class ContextMenu {
    static currentMenu = null;
    static removeListener = null;

    static show({ x, y, items, onSelect, context }) {
        // Remove any existing menu first
        ContextMenu.remove();
        
        const menu = document.createElement('div');
        menu.className = 'context-menu';
        menu.style.position = 'fixed';
        menu.style.left = x + 'px';
        menu.style.top = y + 'px';
        menu.style.zIndex = '10000';
        menu.tabIndex = 0;

        // Build menu items
        for (const item of items) {
            if (item === 'separator') {
                const sep = document.createElement('hr');
                sep.className = 'context-menu-separator';
                menu.appendChild(sep);
                continue;
            }
            
            const el = document.createElement('div');
            el.className = 'context-menu-item';
            if (item.disabled) el.classList.add('disabled');
            
            if (item.icon) {
                const icon = document.createElement('i');
                icon.className = `fas fa-${item.icon}`;
                el.appendChild(icon);
            }
            
            const label = document.createElement('span');
            label.textContent = item.label;
            el.appendChild(label);
            
            if (item.shortcut) {
                const shortcut = document.createElement('span');
                shortcut.className = 'context-menu-shortcut';
                shortcut.textContent = item.shortcut;
                el.appendChild(shortcut);
            }
            
            if (!item.disabled) {
                el.addEventListener('click', (e) => {
                    e.stopPropagation();
                    ContextMenu.remove();
                    if (onSelect) onSelect(item.action, context);
                });
            }
            
            menu.appendChild(el);
        }

        document.body.appendChild(menu);
        ContextMenu.currentMenu = menu;
        ContextMenu._position(menu, x, y);
        
        // Add fade-in animation
        setTimeout(() => menu.classList.add('fade-in'), 10);

        // Set up removal listeners
        ContextMenu.removeListener = (e) => {
            if (ContextMenu.currentMenu && !ContextMenu.currentMenu.contains(e.target)) {
                ContextMenu.remove();
            }
        };
        
        // Add listeners with a small delay to prevent immediate removal
        setTimeout(() => {
            if (ContextMenu.currentMenu) {
                document.addEventListener('mousedown', ContextMenu.removeListener);
                document.addEventListener('touchstart', ContextMenu.removeListener);
                document.addEventListener('contextmenu', ContextMenu.remove);
            }
        }, 100);

        // Keyboard support
        menu.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                ContextMenu.remove();
            }
        });

        // Focus the menu for keyboard support
        menu.focus();
    }

    static remove() {
        if (ContextMenu.currentMenu && ContextMenu.currentMenu.parentNode) {
            try {
                ContextMenu.currentMenu.parentNode.removeChild(ContextMenu.currentMenu);
            } catch (e) {
                // Menu already removed, ignore error
            }
        }
        
        ContextMenu.currentMenu = null;
        
        // Clean up event listeners
        if (ContextMenu.removeListener) {
            document.removeEventListener('mousedown', ContextMenu.removeListener);
            document.removeEventListener('touchstart', ContextMenu.removeListener);
            document.removeEventListener('contextmenu', ContextMenu.remove);
            ContextMenu.removeListener = null;
        }
    }

    static _position(menu, x, y) {
        // Wait for menu to be rendered to get accurate dimensions
        requestAnimationFrame(() => {
            if (!menu || !menu.parentNode) return; // Safety check
            
            const rect = menu.getBoundingClientRect();
            const windowWidth = window.innerWidth;
            const windowHeight = window.innerHeight;
            let left = x;
            let top = y;
            
            // Adjust if menu goes off right edge
            if (left + rect.width > windowWidth - 10) {
                left = Math.max(10, x - rect.width);
            }
            
            // Adjust if menu goes off bottom edge  
            if (top + rect.height > windowHeight - 10) {
                top = Math.max(10, y - rect.height);
            }
            
            // Final safety bounds check
            left = Math.max(10, Math.min(left, windowWidth - rect.width - 10));
            top = Math.max(10, Math.min(top, windowHeight - rect.height - 10));
            
            menu.style.left = left + 'px';
            menu.style.top = top + 'px';
        });
    }
}

window.ContextMenu = ContextMenu;
