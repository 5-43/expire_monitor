// 定时刷新相关变量
let refreshTimer = null;
const REFRESH_INTERVAL = 1000 * 60 * 60; // 1小时，单位毫秒

// 启动定时刷新
function startAutoRefresh() {
    // 清除可能存在的旧定时器
    if (refreshTimer) {
        clearInterval(refreshTimer);
    }
    
    // 设置新的定时器
    refreshTimer = setInterval(() => {
        console.log('自动刷新资源列表');
        performFilter({ resetPage: false }); // 保持当前筛选与页码
    }, REFRESH_INTERVAL);
    
    console.log('自动刷新已启动，间隔：1小时');
}