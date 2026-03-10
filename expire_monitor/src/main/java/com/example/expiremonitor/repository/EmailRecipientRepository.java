package com.example.expiremonitor.repository;

import com.example.expiremonitor.entity.EmailRecipient;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EmailRecipientRepository extends JpaRepository<EmailRecipient, Long> {
    
    // 查找所有启用的收件人
    List<EmailRecipient> findByEnabledTrue();
    
    // 检查邮箱是否已存在
    boolean existsByEmail(String email);
    
    // 支持按邮箱和备注搜索
    Page<EmailRecipient> findByEmailContainingOrRemarkContaining(String email, String remark, Pageable pageable);
}