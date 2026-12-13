/**
 * Lightweight synchronous event emitter used by {@link Dashboard}.
 */
export class EventEmitter {
  constructor() {
    /** @type {Record<string, Array<Function>>} */
    this._listeners = {};
  }

  /**
   * Register a listener for an event.
   * @param {string} event
   * @param {Function} cb
   * @returns {this}
   */
  on(event, cb) {
    if (!this._listeners[event]) this._listeners[event] = [];
    this._listeners[event].push(cb);
    return this; // chainable
  }

  /**
   * Remove a previously registered listener for an event.
   * @param {string} event
   * @param {Function} cb
   * @returns {this}
   */
  off(event, cb) {
    if (!this._listeners[event]) return this;
    this._listeners[event] = this._listeners[event].filter(fn => fn !== cb);
    return this;
  }

  /**
   * Register a one-time listener that is automatically removed after its first invocation.
   * @param {string} event
   * @param {Function} cb
   * @returns {this}
   */
  once(event, cb) {
    const wrapper = (...args) => { this.off(event, wrapper); cb(...args); };
    return this.on(event, wrapper);
  }

  /**
   * Emit an event synchronously to a snapshot of registered listeners.
   * @param {string} event
   * @param {...any} args
   */
  emit(event, ...args) {
    const listeners = this._listeners[event];
    if (!listeners || !listeners.length) return;
    for (const fn of [...listeners]) fn(...args);
  }
}
