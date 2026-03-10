package com.example.expiremonitor.controller;

import com.example.expiremonitor.entity.EmailRecipient;
import com.example.expiremonitor.repository.EmailRecipientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/email-recipients")
public class EmailRecipientController {

    @Autowired
    private EmailRecipientRepository emailRecipientRepository;

    // 获取所有收件人（支持分页和搜索）
    @GetMapping
    public ResponseEntity<Page<EmailRecipient>> getAllRecipients(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search) {
        Pageable pageable = PageRequest.of(page - 1, size);
        Page<EmailRecipient> recipients;
        
        if (search != null && !search.isEmpty()) {
            // 执行搜索
            recipients = emailRecipientRepository.findByEmailContainingOrRemarkContaining(search, search, pageable);
        } else {
            // 不搜索，获取所有
            recipients = emailRecipientRepository.findAll(pageable);
        }
        
        return ResponseEntity.ok(recipients);
    }

    // 获取启用的收件人
    @GetMapping("/enabled")
    public ResponseEntity<List<EmailRecipient>> getEnabledRecipients() {
        List<EmailRecipient> recipients = emailRecipientRepository.findByEnabledTrue();
        return ResponseEntity.ok(recipients);
    }

    // 添加收件人
    @PostMapping
    public ResponseEntity<Map<String, Object>> addRecipient(@RequestBody EmailRecipient recipient) {
        // 邮箱格式验证
        String email = recipient.getEmail();
        if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "邮箱格式不正确"));
        }
        
        // 检查邮箱是否已存在
        if (emailRecipientRepository.existsByEmail(recipient.getEmail())) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "邮箱已存在"));
        }
        
        EmailRecipient savedRecipient = emailRecipientRepository.save(recipient);
        return ResponseEntity.ok(Map.of("success", true, "message", "添加成功", "data", savedRecipient));
    }

    // 更新收件人
    @PutMapping("/{id}")
    public ResponseEntity<Map<String, Object>> updateRecipient(@PathVariable Long id, @RequestBody EmailRecipient recipient) {
        EmailRecipient existingRecipient = emailRecipientRepository.findById(id).orElse(null);
        if (existingRecipient == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "收件人不存在"));
        }
        
        // 邮箱格式验证
        String email = recipient.getEmail();
        if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "邮箱格式不正确"));
        }
        
        // 检查邮箱是否与其他收件人重复
        if (!existingRecipient.getEmail().equals(recipient.getEmail()) && 
            emailRecipientRepository.existsByEmail(recipient.getEmail())) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "邮箱已存在"));
        }
        
        existingRecipient.setEmail(recipient.getEmail());
        existingRecipient.setEnabled(recipient.isEnabled());
        existingRecipient.setRemark(recipient.getRemark());
        
        EmailRecipient updatedRecipient = emailRecipientRepository.save(existingRecipient);
        return ResponseEntity.ok(Map.of("success", true, "message", "更新成功", "data", updatedRecipient));
    }

    // 删除收件人
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deleteRecipient(@PathVariable Long id) {
        EmailRecipient existingRecipient = emailRecipientRepository.findById(id).orElse(null);
        if (existingRecipient == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "收件人不存在"));
        }
        
        emailRecipientRepository.delete(existingRecipient);
        return ResponseEntity.ok(Map.of("success", true, "message", "删除成功"));
    }

    // 切换启用状态
    @PatchMapping("/{id}/toggle")
    public ResponseEntity<Map<String, Object>> toggleEnabled(@PathVariable Long id) {
        EmailRecipient existingRecipient = emailRecipientRepository.findById(id).orElse(null);
        if (existingRecipient == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "收件人不存在"));
        }
        
        existingRecipient.setEnabled(!existingRecipient.isEnabled());
        EmailRecipient updatedRecipient = emailRecipientRepository.save(existingRecipient);
        return ResponseEntity.ok(Map.of("success", true, "message", "状态更新成功", "data", updatedRecipient));
    }
    // 获取单个收件人
    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getRecipientById(@PathVariable Long id) {
        EmailRecipient recipient = emailRecipientRepository.findById(id).orElse(null);
        if (recipient == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "收件人不存在"));
        }
        return ResponseEntity.ok(Map.of("success", true, "data", recipient));
    }
    // 批量删除收件人
    @PostMapping("/batch-delete")
    public ResponseEntity<Map<String, Object>> batchDeleteRecipients(@RequestBody Map<String, List<Long>> request) {
        List<Long> ids = request.get("ids");
        if (ids == null || ids.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "请选择要删除的收件人"));
        }
        
        try {
            emailRecipientRepository.deleteAllById(ids);
            return ResponseEntity.ok(Map.of("success", true, "message", "批量删除成功"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "批量删除失败：" + e.getMessage()));
        }
    }
}