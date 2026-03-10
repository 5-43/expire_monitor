package com.example.expiremonitor.service;

import com.example.expiremonitor.entity.Resource;
import com.example.expiremonitor.repository.ResourceRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;

@Service
public class ExpireCheckService {
    
    @Autowired
    private ResourceRepository resourceRepository;
    
    @Autowired
    private EmailNotificationService emailNotificationService;
    
    @Autowired
    private SmsNotificationService smsNotificationService;
    
    // 默认提醒天数，可通过配置文件覆盖
    @Value("${reminder.days:7}")
    private int reminderDays;
    
    // 每天早上9点半执行过期状态检查
    @Scheduled(cron = "0 30 9 * * ?")
    public void checkExpireStatus() {
        List<Resource> resources = resourceRepository.findAll();
        List<Resource> updatedResources = new ArrayList<>();
        
        for (Resource resource : resources) {
            int oldDaysUntilExpire = resource.getDaysUntilExpire();
            boolean oldExpired = resource.getExpired();
            
            resource.updateExpireStatus();
            
            // 只保存状态发生变化的资源
            if (resource.getDaysUntilExpire() != oldDaysUntilExpire || resource.getExpired() != oldExpired) {
                updatedResources.add(resource);
            }
        }
        
        // 批量保存更新的资源
        if (!updatedResources.isEmpty()) {
            resourceRepository.saveAll(updatedResources);
        }
        
        // 异步发送邮件，避免阻塞主线程
        CompletableFuture.runAsync(() -> {
            try {
                List<Resource> expiringResources = resourceRepository.findByDaysUntilExpireBetween(0, reminderDays);
                List<Resource> expiredResources = resourceRepository.findByExpiredTrue();
                emailNotificationService.sendExpireNotification(expiringResources, expiredResources);
            } catch (Exception e) {
                System.err.println("邮件发送失败: " + e.getMessage());
                e.printStackTrace();
            }
        });
        
        // 异步发送短信，避免阻塞主线程
        CompletableFuture.runAsync(() -> {
            try {
                List<Resource> expiringResources = resourceRepository.findByDaysUntilExpireBetween(0, reminderDays);
                List<Resource> expiredResources = resourceRepository.findByExpiredTrue();
                smsNotificationService.sendExpireNotification(expiringResources, expiredResources);
            } catch (Exception e) {
                System.err.println("短信发送失败: " + e.getMessage());
                e.printStackTrace();
            }
        });
    }
    
    public void manualCheck() {
        checkExpireStatus();
    }
}