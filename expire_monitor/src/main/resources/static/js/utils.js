let searchTimeout;

// 添加全局变量存储全选的所有ID
let allSelectedIds = [];
let isSelectAllMode = false;

// 全局加载狀態控制：在列表載入/翻頁時給使用者明確反饋
function setLoading(isLoading) {
    try {
        const body = document.body;
        if (body) {
            body.style.cursor = isLoading ? 'wait' : '';
        }

        const elements = document.querySelectorAll('button, .pagination .page-link');
        elements.forEach(el => {
            if (isLoading) {
                if (el.tagName === 'BUTTON') {
                    if (el.dataset.loadingPrevDisabled === undefined) {
                        el.dataset.loadingPrevDisabled = el.disabled ? '1' : '0';
                        el.disabled = true;
                    }
                } else {
                    if (el.dataset.loadingApplied === undefined) {
                        el.dataset.loadingApplied = '1';
                        el.dataset.loadingPrevPointer = el.style.pointerEvents || '';
                        el.dataset.loadingPrevOpacity = el.style.opacity || '';
                        el.style.pointerEvents = 'none';
                        el.style.opacity = '0.6';
                    }
                }
            } else {
                if (el.tagName === 'BUTTON') {
                    if (el.dataset.loadingPrevDisabled !== undefined) {
                        el.disabled = el.dataset.loadingPrevDisabled === '1';
                        delete el.dataset.loadingPrevDisabled;
                    }
                } else if (el.dataset.loadingApplied !== undefined) {
                    el.style.pointerEvents = el.dataset.loadingPrevPointer || '';
                    el.style.opacity = el.dataset.loadingPrevOpacity || '';
                    delete el.dataset.loadingApplied;
                    delete el.dataset.loadingPrevPointer;
                    delete el.dataset.loadingPrevOpacity;
                }
            }
        });
    } catch (e) {
        // 忽略加載狀態錯誤，避免影響主流程
        console.warn('setLoading 失敗:', e);
    }
}

// 统一的请求管理：超时、可中止、去重/锁、日志
// 约定：
// - 相同 key + 相同 signature 的请求会复用同一 Promise（避免重复请求）
// - 相同 key + 不同 signature 的请求会中止旧请求，执行新请求（避免堆积造成“卡住”）
const requestManager = (() => {
    const pending = new Map(); // key -> { signature, controller, promise, startedAt }

    function makeSignature(url, options) {
        const method = (options?.method || 'GET').toUpperCase();
        const body = typeof options?.body === 'string' ? options.body : (options?.body ? JSON.stringify(options.body) : '');
        return `${method} ${url} ${body}`;
    }

    function isAbortError(err) {
        return err && (err.name === 'AbortError' || err.code === 20);
    }

    async function fetchWithTimeout(url, options = {}, cfg = {}) {
        const timeoutMs = Number.isFinite(cfg.timeoutMs) ? cfg.timeoutMs : 10_000;
        const key = cfg.key || null;

        const signature = makeSignature(url, options);
        if (key) {
            const existing = pending.get(key);
            if (existing) {
                if (existing.signature === signature) {
                    return existing.promise;
                }
                try {
                    existing.controller.abort();
                } catch (e) {
                    // ignore
                }
                pending.delete(key);
            }
        }

        const controller = new AbortController();
        const startedAt = Date.now();
        const timeoutId = setTimeout(() => {
            try {
                controller.abort(new Error(`timeout after ${timeoutMs}ms`));
            } catch (e) {
                controller.abort();
            }
        }, timeoutMs);

        const mergedOptions = { ...options, signal: controller.signal };

        const p = fetch(url, mergedOptions)
            .catch(err => {
                const elapsed = Date.now() - startedAt;
                const meta = { key, url, method: mergedOptions.method || 'GET', elapsedMs: elapsed };
                if (isAbortError(err)) {
                    console.warn('请求被中止/超时', meta);
                } else {
                    console.error('请求失败', meta, err);
                }
                throw err;
            })
            .finally(() => {
                clearTimeout(timeoutId);
                if (key) {
                    const cur = pending.get(key);
                    if (cur && cur.promise === p) pending.delete(key);
                }
            });

        if (key) pending.set(key, { signature, controller, promise: p, startedAt });
        return p;
    }

    async function fetchText(url, options = {}, cfg = {}) {
        const res = await fetchWithTimeout(url, options, cfg);
        if (!res.ok) {
            const err = new Error(`HTTP ${res.status}`);
            err.status = res.status;
            throw err;
        }
        return await res.text();
    }

    async function fetchJson(url, options = {}, cfg = {}) {
        const res = await fetchWithTimeout(url, options, cfg);
        // 无论状态码如何，都尝试解析响应体
        const data = await res.json();
        // 直接返回解析后的数据，不抛出错误
        // 由调用方根据 data.success 来判断处理
        return data;
    }

    return { fetchWithTimeout, fetchText, fetchJson };
})();

// 防抖函数
function debounce(func, delay) {
    return function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            func.apply(this, arguments);
        }, delay);
    };
}

// 显示提示模态框
function showAlert(message, callback) {
    const modalEl = document.getElementById('alertModal');
    const bodyEl = document.getElementById('alertModalBody');
    if (!modalEl || !bodyEl || typeof bootstrap === 'undefined') {
        window.alert(message);
        if (callback) callback();
        return;
    }

    const modal = new bootstrap.Modal(modalEl);
    bodyEl.textContent = message;
    
    // 移除之前的事件监听器
    const okButton = document.querySelector('#alertModal .btn-primary');
    okButton.removeEventListener('click', okButton._alertCallback);
    
    // 添加新的事件监听器
    if (callback) {
        okButton._alertCallback = function() {
            callback();
        };
        okButton.addEventListener('click', okButton._alertCallback);
    }
    
    modal.show();
}

// 显示确认模态框
function showConfirm(message, confirmCallback, cancelCallback) {
    const modalEl = document.getElementById('confirmModal');
    const bodyEl = document.getElementById('confirmModalBody');
    if (!modalEl || !bodyEl || typeof bootstrap === 'undefined') {
        const ok = window.confirm(message);
        if (ok) {
            if (confirmCallback) confirmCallback();
        } else {
            if (cancelCallback) cancelCallback();
        }
        return;
    }

    const modal = new bootstrap.Modal(modalEl);
    bodyEl.textContent = message;
    
    // 移除之前的事件监听器
    const okButton = document.getElementById('confirmModalOk');
    const cancelButton = document.querySelector('#confirmModal .btn-secondary');
    
    okButton.removeEventListener('click', okButton._confirmCallback);
    cancelButton.removeEventListener('click', cancelButton._cancelCallback);
    
    // 添加新的事件监听器
    if (confirmCallback) {
        okButton._confirmCallback = function() {
            modal.hide();
            confirmCallback();
        };
        okButton.addEventListener('click', okButton._confirmCallback);
    }
    
    if (cancelCallback) {
        cancelButton._cancelCallback = function() {
            modal.hide();
            cancelCallback();
        };
        cancelButton.addEventListener('click', cancelButton._cancelCallback);
    }
    
    modal.show();
}