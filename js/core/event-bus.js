// Event Bus System - v1.1.0 Performance Enhancement
class EventBus {
    constructor() {
        this.events = new Map();
        this.onceEvents = new Map();
        this.debugMode = false;
        this.eventHistory = [];
        this.maxHistorySize = 100;
        
        // Performance monitoring
        this.performanceMetrics = {
            totalEvents: 0,
            averageProcessingTime: 0,
            slowEvents: []
        };
    }

    // Subscribe to an event
    on(eventName, callback, context = null) {
        if (typeof callback !== 'function') {
            throw new Error('Callback must be a function');
        }

        if (!this.events.has(eventName)) {
            this.events.set(eventName, []);
        }

        const listener = {
            callback,
            context,
            id: this.generateListenerId(),
            created: Date.now()
        };

        this.events.get(eventName).push(listener);

        if (this.debugMode) {
            console.log(`[EventBus] Registered listener for '${eventName}'`, listener.id);
        }

        // Return unsubscribe function
        return () => this.off(eventName, listener.id);
    }

    // Subscribe to an event only once
    once(eventName, callback, context = null) {
        if (!this.onceEvents.has(eventName)) {
            this.onceEvents.set(eventName, []);
        }

        const listener = {
            callback,
            context,
            id: this.generateListenerId(),
            created: Date.now()
        };

        this.onceEvents.get(eventName).push(listener);

        if (this.debugMode) {
            console.log(`[EventBus] Registered one-time listener for '${eventName}'`, listener.id);
        }

        return () => this.offOnce(eventName, listener.id);
    }

    // Emit an event
    emit(eventName, data = null, options = {}) {
        const startTime = performance.now();
        
        try {
            const {
                async = false,
                priority = 'normal',
                debounce = 0,
                throttle = 0
            } = options;

            // Handle debouncing
            if (debounce > 0) {
                return this.debounceEmit(eventName, data, debounce, options);
            }

            // Handle throttling
            if (throttle > 0) {
                return this.throttleEmit(eventName, data, throttle, options);
            }

            const event = {
                name: eventName,
                data,
                timestamp: Date.now(),
                id: this.generateEventId(),
                options
            };

            if (this.debugMode) {
                console.log(`[EventBus] Emitting '${eventName}'`, event);
            }

            // Add to history
            this.addToHistory(event);

            // Process regular listeners
            const listeners = this.events.get(eventName) || [];
            const onceListeners = this.onceEvents.get(eventName) || [];

            if (async) {
                this.processListenersAsync([...listeners, ...onceListeners], event);
            } else {
                this.processListenersSync([...listeners, ...onceListeners], event);
            }

            // Clear once listeners
            if (onceListeners.length > 0) {
                this.onceEvents.delete(eventName);
            }

            // Update performance metrics
            const processingTime = performance.now() - startTime;
            this.updatePerformanceMetrics(eventName, processingTime);

            return true;

        } catch (error) {
            console.error(`[EventBus] Error emitting '${eventName}':`, error);
            return false;
        }
    }

    // Remove event listener
    off(eventName, listenerId = null) {
        if (!listenerId) {
            // Remove all listeners for this event
            this.events.delete(eventName);
            if (this.debugMode) {
                console.log(`[EventBus] Removed all listeners for '${eventName}'`);
            }
            return true;
        }

        const listeners = this.events.get(eventName);
        if (listeners) {
            const index = listeners.findIndex(l => l.id === listenerId);
            if (index !== -1) {
                listeners.splice(index, 1);
                if (listeners.length === 0) {
                    this.events.delete(eventName);
                }
                if (this.debugMode) {
                    console.log(`[EventBus] Removed listener ${listenerId} for '${eventName}'`);
                }
                return true;
            }
        }
        return false;
    }

    // Remove once listener
    offOnce(eventName, listenerId) {
        const listeners = this.onceEvents.get(eventName);
        if (listeners) {
            const index = listeners.findIndex(l => l.id === listenerId);
            if (index !== -1) {
                listeners.splice(index, 1);
                if (listeners.length === 0) {
                    this.onceEvents.delete(eventName);
                }
                return true;
            }
        }
        return false;
    }

    // Process listeners synchronously
    processListenersSync(listeners, event) {
        for (const listener of listeners) {
            try {
                if (listener.context) {
                    listener.callback.call(listener.context, event.data, event);
                } else {
                    listener.callback(event.data, event);
                }
            } catch (error) {
                console.error(`[EventBus] Error in listener for '${event.name}':`, error);
            }
        }
    }

    // Process listeners asynchronously
    async processListenersAsync(listeners, event) {
        const promises = listeners.map(listener => {
            return new Promise(resolve => {
                try {
                    const result = listener.context 
                        ? listener.callback.call(listener.context, event.data, event)
                        : listener.callback(event.data, event);
                    
                    // Handle async callbacks
                    if (result instanceof Promise) {
                        result.then(resolve).catch(error => {
                            console.error(`[EventBus] Async error in listener for '${event.name}':`, error);
                            resolve();
                        });
                    } else {
                        resolve();
                    }
                } catch (error) {
                    console.error(`[EventBus] Error in async listener for '${event.name}':`, error);
                    resolve();
                }
            });
        });

        await Promise.all(promises);
    }

    // Debounced emit
    debounceEmit(eventName, data, delay, options) {
        const key = `${eventName}_debounce`;
        
        if (this.debounceTimers && this.debounceTimers[key]) {
            clearTimeout(this.debounceTimers[key]);
        }

        if (!this.debounceTimers) {
            this.debounceTimers = {};
        }

        this.debounceTimers[key] = setTimeout(() => {
            delete this.debounceTimers[key];
            this.emit(eventName, data, { ...options, debounce: 0 });
        }, delay);

        return true;
    }

    // Throttled emit
    throttleEmit(eventName, data, delay, options) {
        const key = `${eventName}_throttle`;
        
        if (!this.throttleTimers) {
            this.throttleTimers = {};
        }

        if (this.throttleTimers[key]) {
            return false; // Throttled
        }

        this.throttleTimers[key] = true;
        
        setTimeout(() => {
            delete this.throttleTimers[key];
        }, delay);

        return this.emit(eventName, data, { ...options, throttle: 0 });
    }

    // Utility methods
    generateListenerId() {
        return `listener_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    generateEventId() {
        return `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    addToHistory(event) {
        this.eventHistory.unshift(event);
        if (this.eventHistory.length > this.maxHistorySize) {
            this.eventHistory = this.eventHistory.slice(0, this.maxHistorySize);
        }
    }

    updatePerformanceMetrics(eventName, processingTime) {
        this.performanceMetrics.totalEvents++;
        
        // Update average processing time
        const currentAvg = this.performanceMetrics.averageProcessingTime;
        const totalEvents = this.performanceMetrics.totalEvents;
        this.performanceMetrics.averageProcessingTime = 
            (currentAvg * (totalEvents - 1) + processingTime) / totalEvents;

        // Track slow events (> 10ms)
        if (processingTime > 10) {
            this.performanceMetrics.slowEvents.push({
                eventName,
                processingTime,
                timestamp: Date.now()
            });

            // Keep only last 20 slow events
            if (this.performanceMetrics.slowEvents.length > 20) {
                this.performanceMetrics.slowEvents.shift();
            }
        }
    }

    // Debug and monitoring methods
    enableDebug() {
        this.debugMode = true;
        console.log('[EventBus] Debug mode enabled');
    }

    disableDebug() {
        this.debugMode = false;
        console.log('[EventBus] Debug mode disabled');
    }

    getEventHistory() {
        return [...this.eventHistory];
    }

    getPerformanceMetrics() {
        return { ...this.performanceMetrics };
    }

    getActiveListeners() {
        const result = {};
        for (const [eventName, listeners] of this.events.entries()) {
            result[eventName] = listeners.length;
        }
        return result;
    }

    // Clear all listeners and reset
    clear() {
        this.events.clear();
        this.onceEvents.clear();
        this.eventHistory = [];
        this.performanceMetrics = {
            totalEvents: 0,
            averageProcessingTime: 0,
            slowEvents: []
        };
        
        if (this.debounceTimers) {
            Object.values(this.debounceTimers).forEach(timer => clearTimeout(timer));
            this.debounceTimers = {};
        }
        
        if (this.throttleTimers) {
            this.throttleTimers = {};
        }

        if (this.debugMode) {
            console.log('[EventBus] Cleared all listeners and reset');
        }
    }

    // Namespace support for better organization
    namespace(name) {
        return {
            on: (event, callback, context) => this.on(`${name}:${event}`, callback, context),
            once: (event, callback, context) => this.once(`${name}:${event}`, callback, context),
            emit: (event, data, options) => this.emit(`${name}:${event}`, data, options),
            off: (event, listenerId) => this.off(`${name}:${event}`, listenerId)
        };
    }
}

// Create global event bus instance
window.EventBus = new EventBus();

// Enable debug mode in development
if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    window.EventBus.enableDebug();
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EventBus;
}
