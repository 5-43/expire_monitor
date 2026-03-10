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

        // 为编辑按钮添加事件监听器（Thymeleaf 资源列表）
        const editButtons = document.querySelectorAll('.edit-btn');
        editButtons.forEach(button => {
            button.addEventListener('click', function () {
                const id = this.getAttribute('data-id');
                const name = this.getAttribute('data-name');
                const type = this.getAttribute('data-type');
                const vendor = this.getAttribute('data-vendor');
                const expireDate = this.getAttribute('data-expire-date');
                const remark = this.getAttribute('data-remark');

                if (typeof editResource === 'function') {
                    editResource(id, name, type, vendor, expireDate, remark);
                }
            });
        });
    } catch (error) {
        console.log('绑定表格事件失败:', error);
    }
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

// 批量删除资源
function batchDeleteResources() {
    const selectedCount = document.querySelectorAll('#resourceTable input[type="checkbox"]:checked').length;
    if (selectedCount === 0) {
        showAlert('请选择要删除的资源');
        return;
    }
    
    showConfirm('确定要删除选中的资源吗？', function() {
        const selectedIds = Array.from(document.querySelectorAll('#resourceTable input[type="checkbox"]:checked'))
            .map(cb => cb.value);
        
        fetch('/api/resources/batch-delete', {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ ids: selectedIds })
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                showAlert('删除成功', function() {
                    loadResources(currentPage);
                });
            } else {
                showAlert('删除失败: ' + (data.message || '未知错误'));
            }
        })
        .catch(error => {
            showAlert('删除失败，请重试');
        });
    });
}