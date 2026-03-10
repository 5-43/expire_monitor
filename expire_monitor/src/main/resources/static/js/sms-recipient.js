// 短信接收人相关变量
let currentSmsPage = 1;
const smsPageSize = 10;

// 打开短信接收人管理模态框
function openSmsRecipientModal() {
    const modal = new bootstrap.Modal(document.getElementById('smsRecipientModal'));
    modal.show();
    loadSmsRecipients(1);
}

// 加载短信接收人（带分页）
function loadSmsRecipients(page = 1) {
    currentSmsPage = page;
    const searchTerm = document.getElementById('smsRecipientSearch').value;
    
    requestManager.fetchJson(`/api/sms-recipients?page=${page}&size=${smsPageSize}&search=${encodeURIComponent(searchTerm)}`, {}, { timeoutMs: 10_000, key: 'sms:list' })
        .then(data => {
            if (data.content) {
                const totalPages = data.totalPages || 1;
                // 检查页码是否超过总页数
                if (page > totalPages && totalPages > 0) {
                    // 跳转到最后一页
                    loadSmsRecipients(totalPages);
                    return;
                }
                // 新接口，带有分页信息
                renderSmsRecipients(data.content);
                renderSmsPagination(data);
                bindSmsRecipientEvents();
            } else {
                // 兼容旧接口，手动处理分页
                const startIndex = (page - 1) * smsPageSize;
                const endIndex = startIndex + smsPageSize;
                const paginatedData = data.slice(startIndex, endIndex);
                const totalPages = Math.ceil(data.length / smsPageSize);
                
                // 检查页码是否超过总页数
                if (page > totalPages && totalPages > 0) {
                    // 跳转到最后一页
                    loadSmsRecipients(totalPages);
                    return;
                }
                
                renderSmsRecipients(paginatedData);
                renderSmsPagination({totalElements: data.length, number: page - 1, totalPages: totalPages});
                bindSmsRecipientEvents();
            }
        })
        .catch(error => {
            console.error('加载短信接收人失败:', error);
            const msg = (error && error.name === 'AbortError')
                ? '加载短信接收人超时（10秒），已终止请求。'
                : '加载短信接收人失败，请重试';
            showAlert(msg);
        });
}

// 渲染短信接收人列表
function renderSmsRecipients(recipients) {
    const tableBody = document.getElementById('smsRecipientTableBody');
    if (tableBody) {
        tableBody.innerHTML = '';
        
        recipients.forEach(recipient => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><input type="checkbox" class="sms-checkbox" data-id="${recipient.id}"></td>
                <td>${recipient.phone}</td>
                <td>${recipient.enabled ? '<span class="text-success">启用</span>' : '<span class="text-muted">禁用</span>'}</td>
                <td>${recipient.remark || ''}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editSmsRecipient(${recipient.id})" title="编辑">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteSmsRecipient(${recipient.id})" title="删除">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            `;
            tableBody.appendChild(row);
        });
    }
    updateBatchDeleteSmsButton();
}

// 渲染短信接收人分页
function renderSmsPagination(pageInfo) {
    const pagination = document.getElementById('smsRecipientPagination');
    if (pagination) {
        const totalPages = pageInfo.totalPages || 1;
        const currentPage = pageInfo.number + 1 || currentSmsPage;
        const totalElements = pageInfo.totalElements || 0;
        const currentElements = pageInfo.content ? pageInfo.content.length : 0;
        
        let paginationHTML = '';
        
        // 上一页
        paginationHTML += `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="loadSmsRecipients(${currentPage - 1})">上一页</a>
        </li>`;
        
        // 页码
        for (let i = 1; i <= totalPages; i++) {
            paginationHTML += `<li class="page-item ${i === currentPage ? 'active' : ''}">
                <a class="page-link" href="#" onclick="loadSmsRecipients(${i})">${i}</a>
            </li>`;
        }
        
        // 下一页
        paginationHTML += `<li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="loadSmsRecipients(${currentPage + 1})">下一页</a>
        </li>`;
        
        // 只更新ul内容，不重新创建ul元素
        const paginationList = pagination.querySelector('ul');
        if (paginationList) {
            paginationList.innerHTML = paginationHTML;
        }
        
        // 显示数据统计信息
        const statsContainer = document.getElementById('smsRecipientStats');
        if (statsContainer) {
            statsContainer.textContent = `当前页面有 ${currentElements} 条数据，共计 ${totalElements} 条记录`;
        }
    }
}

// 绑定短信接收人事件
function bindSmsRecipientEvents() {
    const checkboxes = document.querySelectorAll('.sms-checkbox');
    checkboxes.forEach(checkbox => {
        checkbox.addEventListener('change', updateBatchDeleteSmsButton);
    });
}

// 切换全选短信接收人
function toggleSelectAllSms() {
    const selectAll = document.getElementById('selectAllSms');
    const checkboxes = document.querySelectorAll('.sms-checkbox');
    checkboxes.forEach(checkbox => {
        checkbox.checked = selectAll.checked;
    });
    updateBatchDeleteSmsButton();
}

// 更新短信批量删除按钮状态
function updateBatchDeleteSmsButton() {
    const checkboxes = document.querySelectorAll('.sms-checkbox:checked');
    const batchDeleteBtn = document.getElementById('batchDeleteSmsBtn');
    if (batchDeleteBtn) {
        batchDeleteBtn.disabled = checkboxes.length === 0;
    }
}

// 加载短信接收人
function loadSmsRecipients(page = 1) {
    currentSmsPage = page;
    const searchTerm = document.getElementById('smsRecipientSearch').value;
    
    requestManager.fetchJson(`/api/sms-recipients?page=${page}&size=${smsPageSize}&search=${encodeURIComponent(searchTerm)}`, {}, { timeoutMs: 10_000, key: 'sms:list' })
        .then(data => {
            if (data.content) {
                const totalPages = data.totalPages || 1;
                // 检查页码是否超过总页数
                if (page > totalPages && totalPages > 0) {
                    // 跳转到最后一页
                    loadSmsRecipients(totalPages);
                    return;
                }
                // 新接口，带有分页信息
                renderSmsRecipients(data.content);
                renderSmsPagination(data);
                bindSmsRecipientEvents();
            } else {
                // 兼容旧接口，手动处理分页
                const startIndex = (page - 1) * smsPageSize;
                const endIndex = startIndex + smsPageSize;
                const paginatedData = data.slice(startIndex, endIndex);
                const totalPages = Math.ceil(data.length / smsPageSize);
                
                // 检查页码是否超过总页数
                if (page > totalPages && totalPages > 0) {
                    // 跳转到最后一页
                    loadSmsRecipients(totalPages);
                    return;
                }
                
                renderSmsRecipients(paginatedData);
                renderSmsPagination({totalElements: data.length, number: page - 1, totalPages: totalPages});
                bindSmsRecipientEvents();
            }
        })
        .catch(error => {
            console.error('加载短信接收人失败:', error);
            const msg = (error && error.name === 'AbortError')
                ? '加载短信接收人超时（10秒），已终止请求。'
                : '加载短信接收人失败，请重试';
            showAlert(msg);
        });
}

// 加载短信接收人（重复定义的函数，同样修改）
function loadSmsRecipients(page) {
    currentSmsPage = page;
    const searchTerm = document.getElementById('smsRecipientSearch').value;
    
    requestManager.fetchJson(`/api/sms-recipients?page=${page}&size=${smsPageSize}&search=${encodeURIComponent(searchTerm)}`, {}, { timeoutMs: 10_000, key: 'sms:list' })
        .then(data => {
            if (data.content) {
                const totalPages = data.totalPages || 1;
                // 检查页码是否超过总页数
                if (page > totalPages && totalPages > 0) {
                    // 跳转到最后一页
                    loadSmsRecipients(totalPages);
                    return;
                }
                // 新接口，带有分页信息
                renderSmsRecipients(data.content);
                renderSmsPagination(data);
                bindSmsRecipientEvents();
            } else {
                // 兼容旧接口，手动处理分页
                const startIndex = (page - 1) * smsPageSize;
                const endIndex = startIndex + smsPageSize;
                const paginatedData = data.slice(startIndex, endIndex);
                const totalPages = Math.ceil(data.length / smsPageSize);
                
                // 检查页码是否超过总页数
                if (page > totalPages && totalPages > 0) {
                    // 跳转到最后一页
                    loadSmsRecipients(totalPages);
                    return;
                }
                
                renderSmsRecipients(paginatedData);
                renderSmsPagination({totalElements: data.length, number: page - 1, totalPages: totalPages});
                bindSmsRecipientEvents();
            }
        })
        .catch(error => {
            console.error('加载短信接收人失败:', error);
            const msg = (error && error.name === 'AbortError')
                ? '加载短信接收人超时（10秒），已终止请求。'
                : '加载短信接收人失败，请重试';
            showAlert(msg);
        });
}

// 渲染短信接收人列表
function renderSmsRecipients(recipients) {
    const tableBody = document.getElementById('smsRecipientTableBody');
    if (tableBody) {
        tableBody.innerHTML = '';
        
        recipients.forEach(recipient => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><input type="checkbox" class="sms-checkbox" data-id="${recipient.id}"></td>
                <td>${recipient.phone}</td>
                <td>${recipient.enabled ? '<span class="text-success">启用</span>' : '<span class="text-muted">禁用</span>'}</td>
                <td>${recipient.remark || ''}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editSmsRecipient(${recipient.id})" title="编辑">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteSmsRecipient(${recipient.id})" title="删除">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            `;
            tableBody.appendChild(row);
        });
    }
    updateBatchDeleteSmsButton();
}

// 渲染短信接收人分页
function renderSmsPagination(pageInfo) {
    const pagination = document.getElementById('smsRecipientPagination');
    if (pagination) {
        const totalPages = pageInfo.totalPages || 1;
        const currentPage = pageInfo.number + 1 || currentSmsPage;
        const totalElements = pageInfo.totalElements || 0;
        const currentElements = pageInfo.content ? pageInfo.content.length : 0;
        
        let paginationHTML = '';
        
        // 上一页
        paginationHTML += `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="loadSmsRecipients(${currentPage - 1})">上一页</a>
        </li>`;
        
        // 页码
        for (let i = 1; i <= totalPages; i++) {
            paginationHTML += `<li class="page-item ${i === currentPage ? 'active' : ''}">
                <a class="page-link" href="#" onclick="loadSmsRecipients(${i})">${i}</a>
            </li>`;
        }
        
        // 下一页
        paginationHTML += `<li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="loadSmsRecipients(${currentPage + 1})">下一页</a>
        </li>`;
        
        // 只更新ul内容，不重新创建ul元素
        const paginationList = pagination.querySelector('ul');
        if (paginationList) {
            paginationList.innerHTML = paginationHTML;
        }
        
        // 显示数据统计信息
        const statsContainer = document.getElementById('smsRecipientStats');
        if (statsContainer) {
            statsContainer.textContent = `当前页面有 ${currentElements} 条数据，共计 ${totalElements} 条记录`;
        }
    }
}

// 绑定短信接收人事件
function bindSmsRecipientEvents() {
    const checkboxes = document.querySelectorAll('.sms-checkbox');
    checkboxes.forEach(checkbox => {
        checkbox.addEventListener('change', updateBatchDeleteSmsButton);
    });
}

// 切换全选短信接收人
function toggleSelectAllSms() {
    const selectAll = document.getElementById('selectAllSms');
    const checkboxes = document.querySelectorAll('.sms-checkbox');
    checkboxes.forEach(checkbox => {
        checkbox.checked = selectAll.checked;
    });
    updateBatchDeleteSmsButton();
}

// 更新短信批量删除按钮状态
function updateBatchDeleteSmsButton() {
    const checkboxes = document.querySelectorAll('.sms-checkbox:checked');
    const batchDeleteBtn = document.getElementById('batchDeleteSmsBtn');
    if (batchDeleteBtn) {
        batchDeleteBtn.disabled = checkboxes.length === 0;
    }
}

// 批量删除短信接收人
function batchDeleteSmsRecipients() {
    const checked = document.querySelectorAll('.sms-checkbox:checked');
    if (checked.length === 0) {
        showAlert('请选择要删除的接收人');
        return;
    }
    
    const ids = Array.from(checked).map(cb => cb.getAttribute('data-id'));
    const totalRows = document.querySelectorAll('#smsRecipientTableBody tr').length;
    const isDeleteAllInPage = totalRows === checked.length;
    
    showConfirm('确定要删除选中的接收人吗？', function() {
        requestManager.fetchJson('/api/sms-recipients/batch-delete', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ids: ids})
        }, { timeoutMs: 10_000, key: 'sms:batch-delete' })
        .then(data => {
            if (data.success) {
                // 重置全选复选框
                const selectAllCheckbox = document.getElementById('selectAllSms');
                if (selectAllCheckbox) {
                    selectAllCheckbox.checked = false;
                }
                
                // 确定要加载的页码
                let pageToLoad = currentSmsPage;
                if (isDeleteAllInPage && currentSmsPage > 1) {
                    pageToLoad = 1;
                }
                
                showAlert('删除成功', function() {
                    loadSmsRecipients(pageToLoad);
                });
            } else {
                showAlert('删除失败: ' + data.message);
            }
        })
        .catch(error => {
            console.error('批量删除短信接收人失败:', error);
            const msg = (error && error.name === 'AbortError')
                ? '删除超时（10秒），已终止请求。'
                : '删除失败，请重试';
            showAlert(msg);
        });
    });
}

// 编辑短信接收人
function editSmsRecipient(id) {
    // 使用新的接口获取单个接收人
    requestManager.fetchJson(`/api/sms-recipients/${id}`, {}, { timeoutMs: 10_000, key: `sms:get:${id}` })
        .then(data => {
            if (data.success && data.data) {
                const recipient = data.data;
                document.getElementById('smsRecipientId').value = recipient.id;
                document.getElementById('smsRecipientPhone').value = recipient.phone;
                document.getElementById('smsRecipientEnabled').value = recipient.enabled.toString();
                document.getElementById('smsRecipientRemark').value = recipient.remark || '';
                document.getElementById('addSmsRecipientModalLabel').textContent = '编辑接收人';
                const modal = new bootstrap.Modal(document.getElementById('addSmsRecipientModal'));
                modal.show();
            } else {
                showAlert('获取接收人详情失败: ' + (data.message || '未知错误'));
            }
        })
        .catch(error => {
            console.error('获取接收人详情失败:', error);
            const msg = (error && error.name === 'AbortError')
                ? '获取接收人详情超时（10秒），已终止请求。'
                : '获取接收人详情失败，请重试';
            showAlert(msg);
        });
}

// 保存短信接收人
function saveSmsRecipient() {
    try {
        const id = document.getElementById('smsRecipientId').value;
        const phone = document.getElementById('smsRecipientPhone').value;
        const enabled = document.getElementById('smsRecipientEnabled').value === 'true';
        const remark = document.getElementById('smsRecipientRemark').value;
        
        // 验证必填字段
        if (!phone) {
            showAlert('请填写手机号');
            return;
        }
        
        // 手机号格式验证（11位数字）
        const phoneRegex = /^\d{11}$/;
        if (!phoneRegex.test(phone)) {
            showAlert('手机号格式不正确');
            return;
        }
        
        const recipient = {
            phone,
            enabled,
            remark
        };
        
        const url = id ? `/api/sms-recipients/${id}` : '/api/sms-recipients';
        const method = id ? 'PUT' : 'POST';
        
        requestManager.fetchJson(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(recipient)
        }, { timeoutMs: 10_000, key: `sms:save:${id || 'new'}` })
        .then(data => {
            if (data.success) {
                showAlert('保存成功', function() {
                    const modal = bootstrap.Modal.getInstance(document.getElementById('addSmsRecipientModal'));
                    if (modal) {
                        modal.hide();
                    } else {
                        const newModal = new bootstrap.Modal(document.getElementById('addSmsRecipientModal'));
                        newModal.hide();
                    }
                    loadSmsRecipients(currentSmsPage);
                });
            } else {
                showAlert('保存失败: ' + data.message);
            }
        })
        .catch(error => {
            console.error('保存短信接收人失败:', error);
            const msg = (error && error.name === 'AbortError')
                ? '保存超时（10秒），已终止请求。'
                : '保存失败，请重试';
            showAlert(msg);
        });
    } catch (error) {
        console.error('保存短信接收人失败:', error);
        showAlert('保存失败，请重试');
    }
}

// 删除短信接收人
function deleteSmsRecipient(id) {
    showConfirm('确定要删除这个接收人吗？', function() {
        requestManager.fetchJson(`/api/sms-recipients/${id}`, { method: 'DELETE' }, { timeoutMs: 10_000, key: `sms:delete:${id}` })
        .then(data => {
            if (data.success) {
                showAlert('删除成功', function() {
                    loadSmsRecipients(currentSmsPage);
                });
            } else {
                showAlert('删除失败: ' + data.message);
            }
        })
        .catch(error => {
            console.error('删除短信接收人失败:', error);
            const msg = (error && error.name === 'AbortError')
                ? '删除超时（10秒），已终止请求。'
                : '删除失败，请重试';
            showAlert(msg);
        });
    });
}
// 搜索短信接收人（带分页）
function searchSmsRecipients() {
    loadSmsRecipients(1);
}

// 打开添加短信接收人模态框
function openAddSmsRecipientModal() {
    try {
        const form = document.getElementById('smsRecipientForm');
        if (form) {
            form.reset();
            document.getElementById('smsRecipientId').value = '';
            document.getElementById('addSmsRecipientModalLabel').textContent = '添加接收人';
            const modal = new bootstrap.Modal(document.getElementById('addSmsRecipientModal'));
            modal.show();
        }
    } catch (error) {
        console.error('打开添加短信接收人模态框失败:', error);
        showAlert('打开失败，请重试');
    }
}
