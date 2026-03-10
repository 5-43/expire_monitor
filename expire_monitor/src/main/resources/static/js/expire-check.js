// 检查过期状态
function checkExpire() {
    // 显示确认模态框
    const checkExpireModal = new bootstrap.Modal(document.getElementById('checkExpireModal'));
    checkExpireModal.show();
}

// 确认检查过期状态
function confirmCheckExpire() {
    requestManager.fetchJson('/api/resources/check-expire', { method: 'POST' }, { timeoutMs: 10_000, key: 'resources:check-expire' })
        .then(data => {
            const modal = bootstrap.Modal.getInstance(document.getElementById('checkExpireModal'));
            if (modal) modal.hide();

            if (data.success) {
                showAlert('检查过期状态成功！', function() {
                    // 只局部刷新资源列表，保留当前筛选与页码
                    if (typeof performFilter === 'function') performFilter({ resetPage: false });
                });
            } else {
                showAlert('检查过期状态失败: ' + (data.message || '未知错误'));
            }
        })
        .catch(error => {
            console.error('检查过期状态请求失败:', error);
            const modal = bootstrap.Modal.getInstance(document.getElementById('checkExpireModal'));
            if (modal) modal.hide();
            const msg = (error && error.name === 'AbortError')
                ? '检查过期状态超时（10秒），已终止请求。'
                : ('检查过期状态请求失败: ' + (error?.message || '未知错误'));
            showAlert(msg);
        });
}