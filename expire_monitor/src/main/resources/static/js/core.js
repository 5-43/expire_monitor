// 全局变量
let searchTimeout;
let allSelectedIds = [];
let isSelectAllMode = false;

// 定时刷新相关变量
let refreshTimer = null;
const REFRESH_INTERVAL = 1000 * 60 * 60; // 1小时，单位毫秒

// 防抖函数
function debounce(func, delay) {
    return function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            func.apply(this, arguments);
        }, delay);
    };
}

// 执行搜索
function performSearch(searchTerm) {
    console.log('执行搜索:', searchTerm);
    
    // 更新搜索框值
    const searchInput = document.querySelector('input[name="name"]');
    if (searchInput) {
        searchInput.value = searchTerm;
    }
    
    // 执行统一的筛选
    performFilter();
}

// 执行筛选
function performFilter(options = {}) {
    console.log('执行筛选');
    
    // 获取表单数据
    const form = document.getElementById('filterForm');
    if (!form) {
        console.error('筛选表单不存在');
        return;
    }
    
    // 构建筛选URL
    const formData = new FormData(form);
    const currentUrl = new URL(window.location.href);

    setLoading(true);
    
    // 保存当前参数
    const currentPage = currentUrl.searchParams.get('page') || '1';
    const currentSortByDays = currentUrl.searchParams.get('sortByDays') || 'true';
    const currentSize = currentUrl.searchParams.get('size');
    
    // 清除现有参数
    currentUrl.search = '';
    
    // 添加表单参数
    formData.forEach((value, key) => {
        currentUrl.searchParams.append(key, value);
    });
    
    // 页码策略：
    // - 默认（筛选条件变化/搜索）：重置到第 1 页
    // - 资源操作成功后的局部刷新/翻页：保持/指定页码
    const resetPage = options.resetPage !== undefined ? !!options.resetPage : true;
    const nextPage = Number.isFinite(options.page)
        ? options.page
        : (resetPage ? 1 : parseInt(currentPage, 10));
    currentUrl.searchParams.set('page', String(nextPage));
    currentUrl.searchParams.set('sortByDays', currentSortByDays);
    if (currentSize !== null && !currentUrl.searchParams.has('size')) {
        currentUrl.searchParams.set('size', currentSize);
    }
    
    // 发送筛选请求
    requestManager.fetchText(currentUrl.toString(), {
        method: 'GET',
        headers: { 'Accept': 'text/html' }
    }, { timeoutMs: 10_000, key: 'resources:filter' })
    .then(html => {
        // 更新页面内容
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        
        // 替换资源列表
        const newResourceList = doc.querySelector('.table-responsive');
        if (newResourceList) {
            const oldResourceList = document.querySelector('.table-responsive');
            if (oldResourceList) {
                oldResourceList.parentNode.replaceChild(newResourceList, oldResourceList);
            }
        }
        
        // 替换分页导航
        const newPagination = doc.querySelector('.pagination');
        if (newPagination) {
            const oldPagination = document.querySelector('.pagination');
            if (oldPagination) {
                oldPagination.parentNode.replaceChild(newPagination, oldPagination);
            }
        }
        
        // 更新记录统计信息
        const newRecordCount = doc.getElementById('recordCount');
        if (newRecordCount) {
            const oldRecordCount = document.getElementById('recordCount');
            if (oldRecordCount) {
                oldRecordCount.parentNode.replaceChild(newRecordCount, oldRecordCount);
            }
        }
        
        // 重新绑定事件监听器
        bindTableEvents();
        bindPaginationEvents();

        // 如果后端因越界调整了页码，同步为实际页码
        try {
            const activeLink = doc.querySelector('.pagination li.active a.page-link');
            if (activeLink) {
                const activePage = parseInt((activeLink.textContent || '').trim(), 10);
                if (Number.isFinite(activePage)) {
                    currentUrl.searchParams.set('page', String(activePage));
                }
            }
        } catch (e) {
            // ignore
        }

        // 同步地址栏（刷新页面/复制链接保持当前筛选与页码）
        try {
            window.history.replaceState({}, '', currentUrl.toString());
        } catch (e) {
            // ignore
        }
        console.log('筛选完成，页面已更新');
    })
    .catch(error => {
        console.error('筛选失败:', error);
        const msg = (error && error.name === 'AbortError')
            ? '加载超时（10秒），已终止请求。请稍后重试。'
            : '加载失败，请稍后重试。';
        if (typeof showAlert === 'function') showAlert(msg);
    })
    .finally(() => {
        setLoading(false);
    });
}

// 绑定分页点击事件：改为局部刷新，避免整页刷新导致偶发卡住
function bindPaginationEvents() {
    const links = document.querySelectorAll('.pagination a.page-link');
    links.forEach(link => {
        link.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (!href || href === '#') return;
            try {
                const targetUrl = new URL(href, window.location.origin);
                const p = parseInt(targetUrl.searchParams.get('page') || '1', 10);
                if (Number.isFinite(p)) {
                    e.preventDefault();
                    performFilter({ resetPage: false, page: p });
                }
            } catch (err) {
                console.warn('分页链接解析失败，回退到默认跳转', err);
            }
        });
    });
}

// 绑定表格事件
function bindTableEvents() {
    try {
        // 为普通复选框添加事件监听器
        const checkboxes = document.querySelectorAll('tbody input[type="checkbox"]');
        checkboxes.forEach(checkbox => {
            // 确保复选框不被禁用
            checkbox.disabled = false;
            checkbox.addEventListener('change', function() {
                // 如果用户手动修改了复选框状态，退出全选模式
                if (isSelectAllMode) {
                    isSelectAllMode = false;
                    const selectAllCheckbox = document.getElementById('selectAll');
                    const selectAllBtn = document.getElementById('selectAllBtn');
                    if (selectAllCheckbox) selectAllCheckbox.checked = false;
                    if (selectAllBtn) selectAllBtn.textContent = '全选所有';
                    allSelectedIds = [];
                }
                updateBatchDeleteButton();
            });
        });
        
        // 为全选复选框添加事件监听器
        const selectAllCheckbox = document.getElementById('selectAll');
        if (selectAllCheckbox) {
            selectAllCheckbox.addEventListener('change', function() {
                // 如果用户点击了表头的全选复选框，退出全局全选模式
                isSelectAllMode = false;
                allSelectedIds = [];
                
                const selectAllBtn = document.getElementById('selectAllBtn');
                if (selectAllBtn) selectAllBtn.textContent = '全选所有';
                
                const checkboxes = document.querySelectorAll('tbody input[type="checkbox"]');
                checkboxes.forEach(checkbox => {
                    checkbox.checked = this.checked;
                });
                updateBatchDeleteButton();
            });
        }
        
        // 为编辑按钮添加事件监听器
        document.querySelectorAll('.edit-btn').forEach(button => {
            button.addEventListener('click', function() {
                const id = this.getAttribute('data-id');
                const name = this.getAttribute('data-name');
                const type = this.getAttribute('data-type');
                const vendor = this.getAttribute('data-vendor');
                const expireDate = this.getAttribute('data-expire-date');
                const remark = this.getAttribute('data-remark');
                
                // 调用resource.js中的editResource函数
                if (typeof editResource === 'function') {
                    editResource(id, name, type, vendor, expireDate, remark);
                }
            });
        });
        
        // 为删除按钮添加事件监听器
        document.querySelectorAll('button.btn-danger').forEach(button => {
            // 排除批量删除按钮
            if (!button.id || button.id !== 'batchDeleteBtn') {
                button.addEventListener('click', function() {
                    // 从onclick属性中提取id
                    const onclickAttr = this.getAttribute('onclick');
                    if (onclickAttr) {
                        const match = onclickAttr.match(/deleteResource\((\d+)\)/);
                        if (match && match[1]) {
                            const id = match[1];
                            // 调用resource.js中的deleteResource函数
                            if (typeof deleteResource === 'function') {
                                deleteResource(id);
                            }
                        }
                    }
                });
            }
        });
        
        // 为搜索按钮添加事件监听器，阻止默认提交
        const searchButton = document.querySelector('#filterForm button[type="submit"]');
        if (searchButton) {
            searchButton.addEventListener('click', function(e) {
                e.preventDefault(); // 阻止表单默认提交
                performFilter(); // 执行筛选
            });
        }
    } catch (error) {
        console.log('绑定表格事件失败:', error);
    }
}

// 类型切换处理
function handleTypeChange(select) {
    try {
        // 获取选择的类型
        const selectedType = select.value;
        
        // 获取厂商选择框
        const vendorSelect = document.querySelector('select[name="vendor"]');
        if (vendorSelect) {
            // 清空厂商选择框（保留"全部厂商"选项）
            while (vendorSelect.options.length > 1) {
                vendorSelect.remove(1);
            }
            
            // 根据选择的类型添加对应的厂商选项
            if (selectedType === 'server') {
                // 服务器厂商：阿里云、天翼云、腾讯云
                addVendorOption(vendorSelect, '阿里云');
                addVendorOption(vendorSelect, '天翼云');
                addVendorOption(vendorSelect, '腾讯云');
            } else if (selectedType === 'domain') {
                // 域名厂商：新网、阿里云、腾讯云
                addVendorOption(vendorSelect, '新网');
                addVendorOption(vendorSelect, '阿里云');
                addVendorOption(vendorSelect, '腾讯云');
            } else if (selectedType === 'ssl') {
                // 证书厂商：只有天翼云
                addVendorOption(vendorSelect, '天翼云');
            } else if (selectedType === 'all') {
                // 全部类型：显示所有厂商
                addVendorOption(vendorSelect, '阿里云');
                addVendorOption(vendorSelect, '天翼云');
                addVendorOption(vendorSelect, '腾讯云');
                addVendorOption(vendorSelect, '新网');
            }
            
            // 重置厂商筛选为"全部厂商"
            vendorSelect.value = 'all';
        }
        
        // 执行筛选
        performFilter();
    } catch (error) {
        console.error('类型切换处理失败:', error);
    }
}

// 添加厂商选项
function addVendorOption(select, vendorName) {
    const option = document.createElement('option');
    option.value = vendorName;
    option.textContent = vendorName;
    select.appendChild(option);
}

// 防抖处理的搜索输入
const debouncedSearch = debounce(function(input) {
    const searchTerm = input.value.trim();
    performSearch(searchTerm);
}, 200);

// 搜索输入处理
function handleSearchInput(input) {
    debouncedSearch(input);
}

// 重置筛选
function resetFilters() {
    window.location.href = '/';
}

// 检查过期状态
function checkExpire() {
    // 显示确认模态框
    const checkExpireModal = new bootstrap.Modal(document.getElementById('checkExpireModal'));
    checkExpireModal.show();
}

// 确认检查过期状态
function confirmCheckExpire() {
    console.log('开始检查过期状态');
    requestManager.fetchJson('/api/resources/check-expire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    }, { timeoutMs: 10_000, key: 'resources:check-expire' })
    .then(data => {
        console.log('检查过期状态响应数据:', data);
        if (data.success) {
            // 只重新加载资源列表，而不是整个页面
            performFilter({ resetPage: false });
            showAlert('检查过期状态成功！');
        } else {
            showAlert('检查过期状态失败: ' + (data.message || '未知错误'));
        }
    })
    .catch(error => {
        console.error('检查过期状态请求失败:', error);
        const msg = (error && error.name === 'AbortError')
            ? '检查过期状态超时（10秒），已终止请求。'
            : ('检查过期状态请求失败: ' + (error?.message || '未知错误'));
        showAlert(msg);
    });
    
    // 关闭模态框
    const checkExpireModal = bootstrap.Modal.getInstance(document.getElementById('checkExpireModal'));
    checkExpireModal.hide();
}

// 全选/取消全选
function toggleSelectAll() {
    try {
        const selectAllCheckbox = document.getElementById('selectAll');
        const selectAllBtn = document.getElementById('selectAllBtn');
        if (!selectAllCheckbox || !selectAllBtn) {
            console.log('全选元素不存在');
            return;
        }
        
        // 切换全选状态
        isSelectAllMode = !isSelectAllMode;
        selectAllCheckbox.checked = isSelectAllMode;
        
        // 更新按钮文本
        selectAllBtn.textContent = isSelectAllMode ? '取消全选' : '全选所有';
        
        if (isSelectAllMode) {
            // 获取所有符合筛选条件的资源ID
            const form = document.getElementById('filterForm');
            if (!form) {
                console.error('筛选表单不存在');
                return;
            }
            
            // 构建筛选参数
            const formData = new FormData(form);
            const params = new URLSearchParams();
            formData.forEach((value, key) => {
                params.append(key, value);
            });
            
            // 发送请求获取所有ID
            requestManager.fetchJson(`/api/resources/all-ids?${params.toString()}`, {}, { timeoutMs: 10_000, key: 'resources:all-ids' })
                .then(data => {
                    if (data.success) {
                        allSelectedIds = data.ids || [];
                        console.log('获取到所有资源ID:', allSelectedIds);
                        
                        // 更新当前页面的复选框状态
                        const checkboxes = document.querySelectorAll('tbody input[type="checkbox"]');
                        checkboxes.forEach(checkbox => {
                            checkbox.checked = true;
                        });
                    }
                })
                .catch(error => {
                    console.error('获取资源ID失败:', error);
                    isSelectAllMode = false;
                    selectAllCheckbox.checked = false;
                    selectAllBtn.textContent = '全选所有';
                })
                .finally(() => {
                    // 更新批量删除按钮状态
                    updateBatchDeleteButton();
                });
        } else {
            // 取消全选
            allSelectedIds = [];
            
            // 更新当前页面的复选框状态
            const checkboxes = document.querySelectorAll('tbody input[type="checkbox"]');
            checkboxes.forEach(checkbox => {
                checkbox.checked = false;
            });
            
            // 更新批量删除按钮状态
            updateBatchDeleteButton();
        }
        
        console.log('全选状态已更新:', isSelectAllMode);
    } catch (error) {
        console.error('全选操作失败:', error);
    }
}

// 更新批量删除按钮状态
function updateBatchDeleteButton() {
    const batchDeleteBtn = document.getElementById('batchDeleteBtn');
    if (!batchDeleteBtn) return;
    
    if (isSelectAllMode && allSelectedIds.length > 0) {
        batchDeleteBtn.disabled = false;
    } else {
        const checkboxes = document.querySelectorAll('tbody input[type="checkbox"]:checked');
        batchDeleteBtn.disabled = checkboxes.length === 0;
    }
}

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

// 停止定时刷新
function stopAutoRefresh() {
    if (refreshTimer) {
        clearInterval(refreshTimer);
        refreshTimer = null;
        console.log('自动刷新已停止');
    }
}