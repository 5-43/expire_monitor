// 邮件收件人相关变量
let currentEmailPage = 1;
const emailPageSize = 10;

// 打开邮件收件人管理模态框
function openEmailRecipientModal() {
    const modal = new bootstrap.Modal(document.getElementById('emailRecipientModal'));
    modal.show();
    loadEmailRecipients(1);
}

// 加载邮件收件人（带分页）
// 加载邮件收件人
function loadEmailRecipients(page = 1) {
    currentEmailPage = page;
    const searchTerm = document.getElementById('recipientSearch').value;
    
    requestManager.fetchJson(`/api/email-recipients?page=${page}&size=${emailPageSize}&search=${encodeURIComponent(searchTerm)}`, {}, { timeoutMs: 10_000, key: 'email:list' })
        .then(data => {
            if (data.content) {
                const totalPages = data.totalPages || 1;
                // 检查页码是否超过总页数
                if (page > totalPages && totalPages > 0) {
                    // 跳转到最后一页
                    loadEmailRecipients(totalPages);
                    return;
                }
                // 新接口，带有分页信息
                renderEmailRecipients(data.content);
                renderEmailPagination(data);
                bindEmailRecipientEvents();
            } else {
                // 兼容旧接口，手动处理分页
                const startIndex = (page - 1) * emailPageSize;
                const endIndex = startIndex + emailPageSize;
                const paginatedData = data.slice(startIndex, endIndex);
                const totalPages = Math.ceil(data.length / emailPageSize);
                
                // 检查页码是否超过总页数
                if (page > totalPages && totalPages > 0) {
                    // 跳转到最后一页
                    loadEmailRecipients(totalPages);
                    return;
                }
                
                renderEmailRecipients(paginatedData);
                renderEmailPagination({totalElements: data.length, number: page - 1, totalPages: totalPages});
                bindEmailRecipientEvents();
            }
        })
        .catch(error => {
            console.error('加载邮件收件人失败:', error);
            const msg = (error && error.name === 'AbortError')
                ? '加载邮件收件人超时（10秒），已终止请求。'
                : '加载邮件收件人失败，请重试';
            showAlert(msg);
        });
}

// 渲染邮件收件人列表
function renderEmailRecipients(recipients) {
    const tableBody = document.getElementById('recipientTableBody');
    if (tableBody) {
        tableBody.innerHTML = '';
        
        recipients.forEach(recipient => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><input type="checkbox" class="email-checkbox" data-id="${recipient.id}"></td>
                <td>${recipient.email}</td>
                <td>${recipient.enabled ? '<span class="text-success">启用</span>' : '<span class="text-muted">禁用</span>'}</td>
                <td>${recipient.remark || ''}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editRecipient(${recipient.id})" title="编辑">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteRecipient(${recipient.id})" title="删除">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            `;
            tableBody.appendChild(row);
        });
    }
    updateBatchDeleteEmailButton();
}

// 渲染邮件收件人分页
function renderEmailPagination(pageInfo) {
    const pagination = document.getElementById('recipientPagination');
    if (pagination) {
        const totalPages = pageInfo.totalPages || 1;
        const currentPage = pageInfo.number + 1 || currentEmailPage;
        const totalElements = pageInfo.totalElements || 0;
        const currentElements = pageInfo.content ? pageInfo.content.length : 0;
        
        let paginationHTML = '';
        
        // 上一页
        paginationHTML += `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="loadEmailRecipients(${currentPage - 1})">上一页</a>
        </li>`;
        
        // 页码
        for (let i = 1; i <= totalPages; i++) {
            paginationHTML += `<li class="page-item ${i === currentPage ? 'active' : ''}">
                <a class="page-link" href="#" onclick="loadEmailRecipients(${i})">${i}</a>
            </li>`;
        }
        
        // 下一页
        paginationHTML += `<li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="loadEmailRecipients(${currentPage + 1})">下一页</a>
        </li>`;
        
        // 只更新ul内容，不重新创建ul元素
        const paginationList = pagination.querySelector('ul');
        if (paginationList) {
            paginationList.innerHTML = paginationHTML;
        }
        
        // 显示数据统计信息
        const statsContainer = document.getElementById('emailRecipientStats');
        if (statsContainer) {
            statsContainer.textContent = `当前页面有 ${currentElements} 条数据，共计 ${totalElements} 条记录`;
        }
    }
}

// 绑定邮件收件人事件
function bindEmailRecipientEvents() {
    const checkboxes = document.querySelectorAll('.email-checkbox');
    checkboxes.forEach(checkbox => {
        checkbox.addEventListener('change', updateBatchDeleteEmailButton);
    });
}

// 切换全选邮件收件人
function toggleSelectAllEmail() {
    const selectAll = document.getElementById('selectAllEmail');
    const checkboxes = document.querySelectorAll('.email-checkbox');
    checkboxes.forEach(checkbox => {
        checkbox.checked = selectAll.checked;
    });
    updateBatchDeleteEmailButton();
}

// 更新邮件批量删除按钮状态
function updateBatchDeleteEmailButton() {
    const checkboxes = document.querySelectorAll('.email-checkbox:checked');
    const batchDeleteBtn = document.getElementById('batchDeleteEmailBtn');
    if (batchDeleteBtn) {
        batchDeleteBtn.disabled = checkboxes.length === 0;
    }
}

// 批量删除邮件收件人
function batchDeleteEmailRecipients() {
    const checked = document.querySelectorAll('.email-checkbox:checked');
    if (checked.length === 0) {
        showAlert('请选择要删除的收件人');
        return;
    }
    
    const ids = Array.from(checked).map(cb => cb.getAttribute('data-id'));
    const totalRows = document.querySelectorAll('#recipientTableBody tr').length;
    const isDeleteAllInPage = totalRows === checked.length;
    
    showConfirm('确定要删除选中的收件人吗？', function() {
        requestManager.fetchJson('/api/email-recipients/batch-delete', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ids: ids})
        }, { timeoutMs: 10_000, key: 'email:batch-delete' })
        .then(data => {
            if (data.success) {
                // 重置全选复选框
                const selectAllCheckbox = document.getElementById('selectAllEmail');
                if (selectAllCheckbox) {
                    selectAllCheckbox.checked = false;
                }
                
                // 确定要加载的页码
                let pageToLoad = currentEmailPage;
                if (isDeleteAllInPage && currentEmailPage > 1) {
                    pageToLoad = 1;
                }
                
                showAlert('删除成功', function() {
                    loadEmailRecipients(pageToLoad);
                });
            } else {
                showAlert('删除失败: ' + data.message);
            }
        })
        .catch(error => {
            console.error('批量删除邮件收件人失败:', error);
            const msg = (error && error.name === 'AbortError')
                ? '删除超时（10秒），已终止请求。'
                : '删除失败，请重试';
            showAlert(msg);
        });
    });
}

// 搜索邮件收件人（带分页）
function searchRecipients() {
    loadEmailRecipients(1);
}

// 打开添加收件人模态框
function openAddRecipientModal() {
    try {
        const form = document.getElementById('recipientForm');
        if (form) {
            form.reset();
            document.getElementById('recipientId').value = '';
            document.getElementById('addRecipientModalLabel').textContent = '添加收件人';
            const modal = new bootstrap.Modal(document.getElementById('addRecipientModal'));
            modal.show();
        }
    } catch (error) {
        console.error('打开添加收件人模态框失败:', error);
        showAlert('打开失败，请重试');
    }
}

// 编辑收件人
function editRecipient(id) {
    // 使用新的接口获取单个收件人
    requestManager.fetchJson(`/api/email-recipients/${id}`, {}, { timeoutMs: 10_000, key: `email:get:${id}` })
        .then(data => {
            if (data.success && data.data) {
                const recipient = data.data;
                document.getElementById('recipientId').value = recipient.id;
                document.getElementById('recipientEmail').value = recipient.email;
                document.getElementById('recipientEnabled').value = recipient.enabled.toString();
                document.getElementById('recipientRemark').value = recipient.remark || '';
                document.getElementById('addRecipientModalLabel').textContent = '编辑收件人';
                const modal = new bootstrap.Modal(document.getElementById('addRecipientModal'));
                modal.show();
            } else {
                showAlert('获取收件人详情失败: ' + (data.message || '未知错误'));
            }
        })
        .catch(error => {
            console.error('获取收件人详情失败:', error);
            const msg = (error && error.name === 'AbortError')
                ? '获取收件人详情超时（10秒），已终止请求。'
                : '获取收件人详情失败，请重试';
            showAlert(msg);
        });
}

// 保存收件人
function saveRecipient() {
    try {
        const id = document.getElementById('recipientId').value;
        const email = document.getElementById('recipientEmail').value;
        const enabled = document.getElementById('recipientEnabled').value === 'true';
        const remark = document.getElementById('recipientRemark').value;
        
        // 验证必填字段
        if (!email) {
            showAlert('请填写邮箱');
            return;
        }
        
        // 邮箱格式验证
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            showAlert('邮箱格式不正确');
            return;
        }
        
        const recipient = {
            email,
            enabled,
            remark
        };
        
        const url = id ? `/api/email-recipients/${id}` : '/api/email-recipients';
        const method = id ? 'PUT' : 'POST';
        
        requestManager.fetchJson(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(recipient)
        }, { timeoutMs: 10_000, key: `email:save:${id || 'new'}` })
        .then(data => {
            if (data.success) {
                showAlert('保存成功', function() {
                    const modal = bootstrap.Modal.getInstance(document.getElementById('addRecipientModal'));
                    if (modal) {
                        modal.hide();
                    } else {
                        const newModal = new bootstrap.Modal(document.getElementById('addRecipientModal'));
                        newModal.hide();
                    }
                    loadEmailRecipients(currentEmailPage);
                });
            } else {
                showAlert('保存失败: ' + data.message);
            }
        })
        .catch(error => {
            console.error('保存收件人失败:', error);
            const msg = (error && error.name === 'AbortError')
                ? '保存超时（10秒），已终止请求。'
                : '保存失败，请重试';
            showAlert(msg);
        });
    } catch (error) {
        console.error('保存收件人失败:', error);
        showAlert('保存失败，请重试');
    }
}

// 删除收件人
function deleteRecipient(id) {
    showConfirm('确定要删除这个收件人吗？', function() {
        requestManager.fetchJson(`/api/email-recipients/${id}`, { method: 'DELETE' }, { timeoutMs: 10_000, key: `email:delete:${id}` })
        .then(data => {
            if (data.success) {
                showAlert('删除成功', function() {
                    loadEmailRecipients(currentEmailPage);
                });
            } else {
                showAlert('删除失败: ' + data.message);
            }
        })
        .catch(error => {
            console.error('删除收件人失败:', error);
            const msg = (error && error.name === 'AbortError')
                ? '删除超时（10秒），已终止请求。'
                : '删除失败，请重试';
            showAlert(msg);
        });
    });
}