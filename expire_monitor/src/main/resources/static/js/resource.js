// 批量删除资源
function batchDelete() {
    let ids = [];
    
    if (isSelectAllMode && allSelectedIds.length > 0) {
        // 使用全选的所有ID
        ids = allSelectedIds;
    } else {
        // 使用当前页面选中的ID
        const checkboxes = document.querySelectorAll('tbody input[type="checkbox"]:checked');
        ids = Array.from(checkboxes).map(checkbox => parseInt(checkbox.value));
    }
    
    if (ids.length === 0) {
        showAlert('请选择要删除的资源');
        return;
    }
    
    showConfirm('确定要删除选中的资源吗？', function () {
        console.log('批量删除请求数据:', ids);
        requestManager.fetchJson('/api/resources', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(ids) // 直接发送ID数组
        }, { timeoutMs: 10_000, key: 'resources:batch-delete' })
        .then(data => {
            console.log('批量删除响应数据:', data);
            if (data.success) {
                showAlert('删除成功', function () {
                    // 只更新资源列表，不刷新整个页面
                    performFilter({ resetPage: false });
                });
            } else {
                showAlert('删除失败: ' + (data.message || '未知错误'));
            }
        })
        .catch(error => {
            console.error('批量删除失败:', error);
            showAlert('删除失败，请重试');
        });
    });
}

// 删除重复的DOMContentLoaded事件监听器，避免与core.js中的bindTableEvents()冲突

// 编辑资源
function editResource(id, name, type, vendor, expireDate, remark) {
    try {
        document.getElementById('editId').value = id;
        document.getElementById('editName').value = name;
        document.getElementById('editType').value = type;
        updateEditVendors(type);
        document.getElementById('editVendor').value = vendor;
        document.getElementById('editExpireDate').value = expireDate;
        document.getElementById('editRemark').value = remark || '';
        
        const modal = new bootstrap.Modal(document.getElementById('editModal'));
        modal.show();
    } catch (error) {
        console.error('编辑资源失败:', error);
        showAlert('编辑资源失败，请重试');
    }
}

// 删除资源
function deleteResource(id) {
    showConfirm('确定要删除这个资源吗？', function () {
        requestManager.fetchJson(`/api/resources/${id}`, { method: 'DELETE' }, { timeoutMs: 10_000, key: `resources:delete:${id}` })
            .then(data => {
                if (data.success) {
                    showAlert('删除成功', function () {
                        // 只更新资源列表，不刷新整个页面
                        performFilter({ resetPage: false });
                    });
                } else {
                    showAlert('删除失败: ' + (data.message || '未知错误'));
                }
            })
            .catch(error => {
                console.error('删除资源失败:', error);
                showAlert('删除失败，请重试');
            });
    });
}

// 保存资源
function saveResource() {
    try {
        const form = document.getElementById('addForm');
        if (!form) {
            showAlert('表单元素不存在');
            return;
        }
        
        // 获取保存按钮并禁用，防止重复提交
        const saveButton = form.querySelector('button.btn-primary');
        if (saveButton) {
            saveButton.disabled = true;
            saveButton.textContent = '保存中...';
        }
        
        // 获取表单数据
        const name = document.getElementById('name').value.trim();
        const type = document.getElementById('type').value;
        const vendor = document.getElementById('vendor').value;
        const expireDate = document.getElementById('expireDate').value;
        const remark = document.getElementById('remark').value;
        
        // 验证必填字段
        if (!name || !type || !vendor || !expireDate) {
            if (saveButton) {
                saveButton.disabled = false;
                saveButton.textContent = '保存';
            }
            showAlert('请填写所有必填字段');
            return;
        }
        
        // 验证名称长度
        if (name.length > 20) {
            if (saveButton) {
                saveButton.disabled = false;
                saveButton.textContent = '保存';
            }
            showAlert('名称长度不能超过20个字符');
            return;
        }
        
        // 验证备注长度
        if (remark.length > 50) {
            if (saveButton) {
                saveButton.disabled = false;
                saveButton.textContent = '保存';
            }
            showAlert('备注长度不能超过50个字符');
            return;
        }
        
        const resourceData = {
            name: name,
            type: type,
            vendor: vendor,
            expireDate: expireDate,
            note: remark // 后端期望的字段名是note
        };
        
        console.log('保存资源请求数据:', resourceData);
        
        requestManager.fetchJson('/api/resources', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(resourceData)
        }, { timeoutMs: 10_000, key: 'resources:save' })
        .then(data => {
            console.log('保存资源响应数据:', data);
            if (data.success) {
                // 关闭模态框
                const modal = bootstrap.Modal.getInstance(document.getElementById('addModal'));
                modal.hide();
                
                // 重置表单
                form.reset();
                
                // 恢复按钮状态
                if (saveButton) {
                    saveButton.disabled = false;
                    saveButton.textContent = '保存';
                }
                
                // 显示成功提示並刷新列表
                showAlert('保存成功', function () {
                    performFilter({ resetPage: false });
                });
            } else {
                if (saveButton) {
                    saveButton.disabled = false;
                    saveButton.textContent = '保存';
                }
                console.log('保存失败原因:', data.message);
                showAlert(data.message || '保存失败');
            }
        })
        .catch(error => {
            console.error('保存资源失败:', error);
            if (saveButton) {
                saveButton.disabled = false;
                saveButton.textContent = '保存';
            }
            showAlert('保存失败，请重试');
        });
    } catch (error) {
        console.error('保存资源失败:', error);
        // 恢复按钮状态
        const saveButton = document.querySelector('#addForm button.btn-primary');
        if (saveButton) {
            saveButton.disabled = false;
            saveButton.textContent = '保存';
        }
        showAlert('保存失败，请重试');
    }
}

// 更新资源
function updateResource() {
    try {
        // 获取保存按钮并禁用，防止重复提交
        const saveButton = document.querySelector('#editForm button.btn-primary');
        if (saveButton) {
            saveButton.disabled = true;
            saveButton.textContent = '保存中...';
        }
        
        const id = document.getElementById('editId').value;
        const name = document.getElementById('editName').value.trim();
        const type = document.getElementById('editType').value;
        const vendor = document.getElementById('editVendor').value;
        const expireDate = document.getElementById('editExpireDate').value;
        const remark = document.getElementById('editRemark').value;
        
        // 验证必填字段
        if (!name || !vendor || !expireDate) {
            if (saveButton) {
                saveButton.disabled = false;
                saveButton.textContent = '保存';
            }
            showAlert('请填写所有必填字段');
            return;
        }
        
        // 验证名称长度
        if (name.length > 20) {
            if (saveButton) {
                saveButton.disabled = false;
                saveButton.textContent = '保存';
            }
            showAlert('名称长度不能超过20个字符');
            return;
        }
        
        // 验证备注长度
        if (remark.length > 50) {
            if (saveButton) {
                saveButton.disabled = false;
                saveButton.textContent = '保存';
            }
            showAlert('备注长度不能超过50个字符');
            return;
        }
        
        const resourceData = {
            name: name,
            type: type,
            vendor: vendor,
            expireDate: expireDate,
            note: remark // 后端期望的字段名是note
        };
        
        requestManager.fetchJson(`/api/resources/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(resourceData)
        }, { timeoutMs: 10_000, key: `resources:update:${id}` })
        .then(data => {
            console.log('更新资源响应数据:', data);
            if (data.success) {
                // 关闭模态框
                const modal = bootstrap.Modal.getInstance(document.getElementById('editModal'));
                modal.hide();
                
                // 恢复按钮状态
                if (saveButton) {
                    saveButton.disabled = false;
                    saveButton.textContent = '保存';
                }
                
                // 显示成功提示並刷新列表
                showAlert('更新成功', function () {
                    performFilter({ resetPage: false });
                });
            } else {
                if (saveButton) {
                    saveButton.disabled = false;
                    saveButton.textContent = '保存';
                }
                console.log('更新失败原因:', data.message);
                showAlert(data.message || '更新失败');
            }
        })
        .catch(error => {
            console.error('更新资源失败:', error);
            if (saveButton) {
                saveButton.disabled = false;
                saveButton.textContent = '保存';
            }
            showAlert('更新失败，请重试');
        });
    } catch (error) {
        console.error('更新资源失败:', error);
        // 恢复按钮状态
        const saveButton = document.querySelector('#editForm button.btn-primary');
        if (saveButton) {
            saveButton.disabled = false;
            saveButton.textContent = '保存';
        }
        showAlert('更新失败，请重试');
    }
}

// 删除重复的函数定义，如batchDeleteResources()等
// 删除DOMContentLoaded事件监听器，因为core.js中的bindTableEvents会处理事件绑定
// 更新厂商选项
function updateVendors(type) {
    const vendorSelect = document.getElementById('vendor');
    if (!vendorSelect) return;
    
    // 清空现有选项，不再添加"全部厂商"选项
    vendorSelect.innerHTML = '';
    
    if (type === 'server') {
        vendorSelect.innerHTML += `
            <option value="阿里云">阿里云</option>
            <option value="天翼云">天翼云</option>
            <option value="腾讯云">腾讯云</option>
        `;
    } else if (type === 'domain') {
        vendorSelect.innerHTML += `
            <option value="新网">新网</option>
            <option value="阿里云">阿里云</option>
            <option value="腾讯云">腾讯云</option>
        `;
    } else if (type === 'ssl') {
        vendorSelect.innerHTML += `
            <option value="天翼云">天翼云</option>
        `;
    }
    
    // 默认选中第一个厂商
    if (vendorSelect.options.length > 0) {
        vendorSelect.selectedIndex = 0;
    }
}

// 更新编辑表单中的厂商选项
function updateEditVendors(type) {
    const vendorSelect = document.getElementById('editVendor');
    if (!vendorSelect) return;
    
    vendorSelect.innerHTML = '';
    
    if (type === 'server') {
        vendorSelect.innerHTML += `
            <option value="阿里云">阿里云</option>
            <option value="天翼云">天翼云</option>
            <option value="腾讯云">腾讯云</option>
        `;
    } else if (type === 'domain') {
        vendorSelect.innerHTML += `
            <option value="新网">新网</option>
            <option value="阿里云">阿里云</option>
            <option value="腾讯云">腾讯云</option>
        `;
    } else if (type === 'ssl') {
        vendorSelect.innerHTML += `
            <option value="天翼云">天翼云</option>
        `;
    }
}

// 添加资源模态框事件监听器，在每次显示前重置厂商选项
document.addEventListener('DOMContentLoaded', function() {
    const addModal = document.getElementById('addModal');
    if (addModal) {
        addModal.addEventListener('show.bs.modal', function() {
            // 获取当前选中的类型（默认是服务器）
            const typeSelect = document.getElementById('type');
            if (typeSelect) {
                const currentType = typeSelect.value;
                // 重置厂商选项为当前类型对应的厂商列表
                updateVendors(currentType);
            }
        });
    }
});