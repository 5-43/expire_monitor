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
    setLoading(true);
    
    // 获取表单数据
    const form = document.getElementById('filterForm');
    if (!form) {
        console.error('筛选表单不存在');
        return;
    }
    
    // 构建筛选URL
    const formData = new FormData(form);
    const currentUrl = new URL(window.location.href);

    // 需要保留的非表单参数
    const currentSortByDays = currentUrl.searchParams.get('sortByDays');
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
    // 优先从当前页面的分页元素中获取当前页码
    let currentPage = 1;
    try {
        const activeLink = document.querySelector('.pagination li.active a.page-link');
        if (activeLink) {
            const pageText = activeLink.textContent || '';
            const parsedPage = parseInt(pageText.trim(), 10);
            if (Number.isFinite(parsedPage)) {
                currentPage = parsedPage;
            }
        }
    } catch (e) {
        // 如果获取失败，从URL中获取
        const urlPage = parseInt(new URL(window.location.href).searchParams.get('page') || '1', 10);
        if (Number.isFinite(urlPage)) {
            currentPage = urlPage;
        }
    }
    const nextPage = Number.isFinite(options.page) ? options.page : (resetPage ? 1 : currentPage);
    currentUrl.searchParams.set('page', String(nextPage));

    if (currentSortByDays !== null && !currentUrl.searchParams.has('sortByDays')) {
        currentUrl.searchParams.set('sortByDays', currentSortByDays);
    }
    if (currentSize !== null && !currentUrl.searchParams.has('size')) {
        currentUrl.searchParams.set('size', currentSize);
    }
    
    // 发送筛选请求
    requestManager.fetchText(currentUrl.toString(), {
        method: 'GET',
        headers: { 'Accept': 'text/html' }
    }, {
        timeoutMs: 10_000,
        key: 'resources:filter'
    })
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
                    // 同步地址栏（刷新页面/复制链接保持当前筛选与页码）
                    window.history.replaceState({}, '', currentUrl.toString());
                }
            }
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
                // 如果解析失败，允许浏览器默认跳转
                console.warn('分页链接解析失败，回退到默认跳转', err);
            }
        });
    });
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