// DOM Caching System - v1.1.0 Performance Enhancement
class DOMCache {
    constructor() {
        this.cache = new Map();
        this.observers = new Map();
        this.batchUpdates = new Map();
        this.batchTimeout = null;
        this.batchDelay = 16; // ~60fps
        
        // Performance monitoring
        this.stats = {
            cacheHits: 0,
            cacheMisses: 0,
            batchedUpdates: 0,
            totalQueries: 0
        };

        // Initialize mutation observer for cache invalidation
        this.initializeMutationObserver();
    }

    // Get element with caching
    get(selector, context = document) {
        const cacheKey = this.generateCacheKey(selector, context);
        this.stats.totalQueries++;

        if (this.cache.has(cacheKey)) {
            const cached = this.cache.get(cacheKey);
            
            // Verify element is still in DOM
            if (this.isElementValid(cached.element)) {
                this.stats.cacheHits++;
                cached.lastAccessed = Date.now();
                return cached.element;
            } else {
                // Remove invalid cache entry
                this.cache.delete(cacheKey);
            }
        }

        // Cache miss - query DOM
        this.stats.cacheMisses++;
        const element = context.querySelector(selector);
        
        if (element) {
            this.cache.set(cacheKey, {
                element,
                selector,
                context,
                created: Date.now(),
                lastAccessed: Date.now()
            });
        }

        return element;
    }

    // Get multiple elements with caching
    getAll(selector, context = document) {
        const cacheKey = this.generateCacheKey(selector + '_all', context);
        this.stats.totalQueries++;

        if (this.cache.has(cacheKey)) {
            const cached = this.cache.get(cacheKey);
            
            // Verify all elements are still valid
            if (cached.elements.every(el => this.isElementValid(el))) {
                this.stats.cacheHits++;
                cached.lastAccessed = Date.now();
                return cached.elements;
            } else {
                this.cache.delete(cacheKey);
            }
        }

        // Cache miss - query DOM
        this.stats.cacheMisses++;
        const elements = Array.from(context.querySelectorAll(selector));
        
        if (elements.length > 0) {
            this.cache.set(cacheKey, {
                elements,
                selector,
                context,
                created: Date.now(),
                lastAccessed: Date.now()
            });
        }

        return elements;
    }

    // Batch DOM updates for better performance
    batchUpdate(element, updates) {
        if (!element) return;

        const elementId = this.getElementId(element);
        
        if (!this.batchUpdates.has(elementId)) {
            this.batchUpdates.set(elementId, {
                element,
                updates: {}
            });
        }

        const batch = this.batchUpdates.get(elementId);
        Object.assign(batch.updates, updates);

        // Schedule batch processing
        this.scheduleBatchProcessing();
    }

    // Schedule batch processing
    scheduleBatchProcessing() {
        if (this.batchTimeout) return;

        this.batchTimeout = setTimeout(() => {
            this.processBatchUpdates();
            this.batchTimeout = null;
        }, this.batchDelay);
    }

    // Process all batched updates
    processBatchUpdates() {
        for (const [elementId, batch] of this.batchUpdates.entries()) {
            try {
                this.applyUpdates(batch.element, batch.updates);
                this.stats.batchedUpdates++;
            } catch (error) {
                console.error('[DOMCache] Error applying batched updates:', error);
            }
        }

        this.batchUpdates.clear();
    }

    // Apply updates to element
    applyUpdates(element, updates) {
        // Handle style updates
        if (updates.style) {
            Object.assign(element.style, updates.style);
        }

        // Handle attribute updates
        if (updates.attributes) {
            for (const [attr, value] of Object.entries(updates.attributes)) {
                if (value === null || value === undefined) {
                    element.removeAttribute(attr);
                } else {
                    element.setAttribute(attr, value);
                }
            }
        }

        // Handle class updates
        if (updates.classes) {
            const { add = [], remove = [], toggle = [] } = updates.classes;
            
            if (remove.length > 0) {
                element.classList.remove(...remove);
            }
            if (add.length > 0) {
                element.classList.add(...add);
            }
            toggle.forEach(className => {
                element.classList.toggle(className);
            });
        }

        // Handle content updates
        if (updates.textContent !== undefined) {
            element.textContent = updates.textContent;
        }
        if (updates.innerHTML !== undefined) {
            element.innerHTML = updates.innerHTML;
        }

        // Handle property updates
        if (updates.properties) {
            Object.assign(element, updates.properties);
        }
    }

    // Invalidate cache for specific selector or element
    invalidate(selector, context = document) {
        if (typeof selector === 'string') {
            const cacheKey = this.generateCacheKey(selector, context);
            this.cache.delete(cacheKey);
            this.cache.delete(this.generateCacheKey(selector + '_all', context));
        } else if (selector instanceof Element) {
            // Invalidate all cache entries containing this element
            for (const [key, cached] of this.cache.entries()) {
                if (cached.element === selector || 
                    (cached.elements && cached.elements.includes(selector))) {
                    this.cache.delete(key);
                }
            }
        }
    }

    // Clear entire cache
    clear() {
        this.cache.clear();
        this.batchUpdates.clear();
        
        if (this.batchTimeout) {
            clearTimeout(this.batchTimeout);
            this.batchTimeout = null;
        }
    }

    // Utility methods
    generateCacheKey(selector, context) {
        const contextId = context === document ? 'document' : this.getElementId(context);
        return `${contextId}::${selector}`;
    }

    getElementId(element) {
        if (!element._domCacheId) {
            element._domCacheId = `element_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }
        return element._domCacheId;
    }

    isElementValid(element) {
        return element && element.parentNode && document.contains(element);
    }

    // Initialize mutation observer for automatic cache invalidation
    initializeMutationObserver() {
        if (typeof MutationObserver === 'undefined') return;

        this.mutationObserver = new MutationObserver((mutations) => {
            const invalidatedSelectors = new Set();

            mutations.forEach(mutation => {
                if (mutation.type === 'childList') {
                    // Invalidate cache when DOM structure changes
                    mutation.addedNodes.forEach(node => {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            this.invalidateAffectedCache(node);
                        }
                    });

                    mutation.removedNodes.forEach(node => {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            this.invalidateAffectedCache(node);
                        }
                    });
                } else if (mutation.type === 'attributes') {
                    // Invalidate cache for attribute-based selectors
                    this.invalidateAttributeCache(mutation.target, mutation.attributeName);
                }
            });
        });

        // Start observing
        this.mutationObserver.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['id', 'class']
        });
    }

    invalidateAffectedCache(element) {
        // This is a simplified invalidation - in a real implementation,
        // you might want to be more selective about which cache entries to invalidate
        const keysToDelete = [];
        
        for (const [key, cached] of this.cache.entries()) {
            if (cached.context.contains && !cached.context.contains(element)) {
                keysToDelete.push(key);
            }
        }

        keysToDelete.forEach(key => this.cache.delete(key));
    }

    invalidateAttributeCache(element, attributeName) {
        if (attributeName === 'id' || attributeName === 'class') {
            // Invalidate selectors that might be affected by id/class changes
            const keysToDelete = [];
            
            for (const [key, cached] of this.cache.entries()) {
                if (cached.selector.includes('#') || cached.selector.includes('.')) {
                    keysToDelete.push(key);
                }
            }

            keysToDelete.forEach(key => this.cache.delete(key));
        }
    }

    // Performance and debugging methods
    getStats() {
        const hitRate = this.stats.totalQueries > 0 
            ? (this.stats.cacheHits / this.stats.totalQueries * 100).toFixed(2)
            : 0;

        return {
            ...this.stats,
            hitRate: `${hitRate}%`,
            cacheSize: this.cache.size,
            pendingBatches: this.batchUpdates.size
        };
    }

    getCacheContents() {
        const contents = {};
        for (const [key, cached] of this.cache.entries()) {
            contents[key] = {
                selector: cached.selector,
                created: new Date(cached.created).toISOString(),
                lastAccessed: new Date(cached.lastAccessed).toISOString(),
                hasElement: !!cached.element,
                elementCount: cached.elements ? cached.elements.length : (cached.element ? 1 : 0)
            };
        }
        return contents;
    }

    // Cleanup old cache entries
    cleanup(maxAge = 300000) { // 5 minutes default
        const now = Date.now();
        const keysToDelete = [];

        for (const [key, cached] of this.cache.entries()) {
            if (now - cached.lastAccessed > maxAge) {
                keysToDelete.push(key);
            }
        }

        keysToDelete.forEach(key => this.cache.delete(key));
        
        return keysToDelete.length;
    }

    // Destroy and cleanup
    destroy() {
        this.clear();
        
        if (this.mutationObserver) {
            this.mutationObserver.disconnect();
            this.mutationObserver = null;
        }
    }
}

// Create global DOM cache instance
window.DOMCache = new DOMCache();

// Convenience methods
window.$ = (selector, context) => window.DOMCache.get(selector, context);
window.$$ = (selector, context) => window.DOMCache.getAll(selector, context);

// Auto-cleanup every 5 minutes
setInterval(() => {
    const cleaned = window.DOMCache.cleanup();
    if (cleaned > 0) {
        console.log(`[DOMCache] Cleaned up ${cleaned} old cache entries`);
    }
}, 300000);

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DOMCache;
}
