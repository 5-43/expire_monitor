// 页面加载完成后执行
window.onload = function() {
    // 为表格中的复选框添加事件监听器
    setTimeout(() => {
        try {
            const checkboxes = document.querySelectorAll('tbody input[type="checkbox"]');
            checkboxes.forEach(checkbox => {
                checkbox.addEventListener('change', updateBatchDeleteButton);
            });
        } catch (error) {
            console.log('表格复选框尚未加载:', error);
        }
    }, 100);
    
    // 为全选复选框添加事件监听器
    try {
        const selectAllCheckbox = document.getElementById('selectAll');
        if (selectAllCheckbox) {
            selectAllCheckbox.addEventListener('change', function() {
                const checkboxes = document.querySelectorAll('tbody input[type="checkbox"]');
                checkboxes.forEach(checkbox => {
                    checkbox.checked = this.checked;
                });
                updateBatchDeleteButton();
            });
        }
    } catch (error) {
        console.log('全选复选框不存在:', error);
    }
    
    // 为批量删除按钮添加事件监听器
    try {
        const batchDeleteBtn = document.getElementById('batchDeleteBtn');
        if (batchDeleteBtn) {
            batchDeleteBtn.addEventListener('click', batchDelete);
        }
    } catch (error) {
        console.log('批量删除按钮不存在:', error);
    }
    
    // 为全选按钮添加事件监听器
    try {
        const selectAllBtn = document.getElementById('selectAllBtn');
        if (selectAllBtn) {
            selectAllBtn.addEventListener('click', toggleSelectAll);
        }
    } catch (error) {
        console.log('全选按钮不存在:', error);
    }
    
    // 为邮件收件人批量删除按钮添加事件监听器
    try {
        const batchDeleteEmailBtn = document.getElementById('batchDeleteEmailBtn');
        if (batchDeleteEmailBtn) {
            batchDeleteEmailBtn.addEventListener('click', batchDeleteEmailRecipients);
        }
    } catch (error) {
        console.log('邮件批量删除按钮不存在:', error);
    }
    
    // 为短信接收人批量删除按钮添加事件监听器
    try {
        const batchDeleteSmsBtn = document.getElementById('batchDeleteSmsBtn');
        if (batchDeleteSmsBtn) {
            batchDeleteSmsBtn.addEventListener('click', batchDeleteSmsRecipients);
        }
    } catch (error) {
        console.log('短信批量删除按钮不存在:', error);
    }
    
    // 为添加表单的类型选择添加事件监听器
    try {
        const typeSelect = document.getElementById('type');
        if (typeSelect) {
            typeSelect.addEventListener('change', function() {
                updateVendors(this.value);
            });
            // 初始化厂商选项
            updateVendors(typeSelect.value);
        }
    } catch (error) {
        console.log('添加表单类型选择器不存在:', error);
    }
    
    // 为编辑表单的类型选择添加事件监听器
    try {
        const editTypeSelect = document.getElementById('editType');
        if (editTypeSelect) {
            editTypeSelect.addEventListener('change', function() {
                updateEditVendors(this.value);
            });
        }
    } catch (error) {
        console.log('编辑表单类型选择器不存在:', error);
    }
    
    // 启动定时刷新
    startAutoRefresh();
    
    // 为模态框添加显示/隐藏事件监听器
    try {
        // 添加资源模态框
        const addModal = document.getElementById('addModal');
        if (addModal) {
            addModal.addEventListener('shown.bs.modal', function() {
                stopAutoRefresh();
                // 打开模态框时更新厂商选项并默认选中第一个
                const typeSelect = document.getElementById('type');
                if (typeSelect) {
                    updateVendors(typeSelect.value);
                    // 默认选中第一个厂商
                    const vendorSelect = document.getElementById('vendor');
                    if (vendorSelect && vendorSelect.options.length > 0) {
                        vendorSelect.selectedIndex = 0;
                    }
                }
            });
            addModal.addEventListener('hidden.bs.modal', startAutoRefresh);
        }
        
        // 编辑资源模态框
        const editModal = document.getElementById('editModal');
        if (editModal) {
            editModal.addEventListener('shown.bs.modal', stopAutoRefresh);
            editModal.addEventListener('hidden.bs.modal', startAutoRefresh);
        }
        
        // 邮件收件人管理模态框
        const emailRecipientModal = document.getElementById('emailRecipientModal');
        if (emailRecipientModal) {
            emailRecipientModal.addEventListener('shown.bs.modal', stopAutoRefresh);
            emailRecipientModal.addEventListener('hidden.bs.modal', startAutoRefresh);
        }
        
        // 短信接收人管理模态框
        const smsRecipientModal = document.getElementById('smsRecipientModal');
        if (smsRecipientModal) {
            smsRecipientModal.addEventListener('shown.bs.modal', stopAutoRefresh);
            smsRecipientModal.addEventListener('hidden.bs.modal', startAutoRefresh);
        }
    } catch (error) {
        console.log('添加模态框事件监听器失败:', error);
    }
    
    // 页面卸载时清除定时器
    window.addEventListener('beforeunload', function() {
        stopAutoRefresh();
    });
};