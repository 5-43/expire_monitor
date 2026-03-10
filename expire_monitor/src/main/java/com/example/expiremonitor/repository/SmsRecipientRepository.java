package com.example.expiremonitor.repository;

import com.example.expiremonitor.entity.SmsRecipient;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SmsRecipientRepository extends JpaRepository<SmsRecipient, Long> {
    
    // 查找所有启用的接收人
    List<SmsRecipient> findByEnabledTrue();
    
    // 检查手机号是否已存在
    boolean existsByPhone(String phone);
    
    // 支持按手机号和备注搜索
    Page<SmsRecipient> findByPhoneContainingOrRemarkContaining(String phone, String remark, Pageable pageable);
}