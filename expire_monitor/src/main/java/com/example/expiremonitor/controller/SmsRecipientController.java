package com.example.expiremonitor.controller;

import com.example.expiremonitor.entity.SmsRecipient;
import com.example.expiremonitor.repository.SmsRecipientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/sms-recipients")
public class SmsRecipientController {

    @Autowired
    private SmsRecipientRepository smsRecipientRepository;

    // 获取所有接收人（支持分页和搜索）
    @GetMapping
    public ResponseEntity<Page<SmsRecipient>> getAllRecipients(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search) {
        Pageable pageable = PageRequest.of(page - 1, size);
        Page<SmsRecipient> recipients;
        
        if (search != null && !search.isEmpty()) {
            // 执行搜索
            recipients = smsRecipientRepository.findByPhoneContainingOrRemarkContaining(search, search, pageable);
        } else {
            // 不搜索，获取所有
            recipients = smsRecipientRepository.findAll(pageable);
        }
        
        return ResponseEntity.ok(recipients);
    }

    // 获取启用的接收人
    @GetMapping("/enabled")
    public ResponseEntity<List<SmsRecipient>> getEnabledRecipients() {
        List<SmsRecipient> recipients = smsRecipientRepository.findByEnabledTrue();
        return ResponseEntity.ok(recipients);
    }

    // 添加接收人
    @PostMapping
    public ResponseEntity<Map<String, Object>> addRecipient(@RequestBody SmsRecipient recipient) {
        // 手机号格式验证（11位数字）
        String phone = recipient.getPhone();
        if (!phone.matches("^\\d{11}$")) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "手机号格式不正确"));
        }
        
        // 检查手机号是否已存在
        if (smsRecipientRepository.existsByPhone(recipient.getPhone())) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "手机号已存在"));
        }
        
        SmsRecipient savedRecipient = smsRecipientRepository.save(recipient);
        return ResponseEntity.ok(Map.of("success", true, "message", "添加成功", "data", savedRecipient));
    }

    // 更新接收人
    @PutMapping("/{id}")
    public ResponseEntity<Map<String, Object>> updateRecipient(@PathVariable Long id, @RequestBody SmsRecipient recipient) {
        SmsRecipient existingRecipient = smsRecipientRepository.findById(id).orElse(null);
        if (existingRecipient == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "接收人不存在"));
        }
        
        // 手机号格式验证（11位数字）
        String phone = recipient.getPhone();
        if (!phone.matches("^\\d{11}$")) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "手机号格式不正确"));
        }
        
        // 检查手机号是否与其他接收人重复
        if (!existingRecipient.getPhone().equals(recipient.getPhone()) && 
            smsRecipientRepository.existsByPhone(recipient.getPhone())) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "手机号已存在"));
        }
        
        existingRecipient.setPhone(recipient.getPhone());
        existingRecipient.setEnabled(recipient.isEnabled());
        existingRecipient.setRemark(recipient.getRemark());
        
        SmsRecipient updatedRecipient = smsRecipientRepository.save(existingRecipient);
        return ResponseEntity.ok(Map.of("success", true, "message", "更新成功", "data", updatedRecipient));
    }

    // 删除接收人
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deleteRecipient(@PathVariable Long id) {
        SmsRecipient existingRecipient = smsRecipientRepository.findById(id).orElse(null);
        if (existingRecipient == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "接收人不存在"));
        }
        
        smsRecipientRepository.delete(existingRecipient);
        return ResponseEntity.ok(Map.of("success", true, "message", "删除成功"));
    }

    // 切换启用状态
    @PatchMapping("/{id}/toggle")
    public ResponseEntity<Map<String, Object>> toggleEnabled(@PathVariable Long id) {
        SmsRecipient existingRecipient = smsRecipientRepository.findById(id).orElse(null);
        if (existingRecipient == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "接收人不存在"));
        }
        
        existingRecipient.setEnabled(!existingRecipient.isEnabled());
        SmsRecipient updatedRecipient = smsRecipientRepository.save(existingRecipient);
        return ResponseEntity.ok(Map.of("success", true, "message", "状态更新成功", "data", updatedRecipient));
    }

    // 获取单个接收人
    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getRecipientById(@PathVariable Long id) {
        SmsRecipient recipient = smsRecipientRepository.findById(id).orElse(null);
        if (recipient == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "接收人不存在"));
        }
        return ResponseEntity.ok(Map.of("success", true, "data", recipient));
    }
    // 批量删除接收人
    @PostMapping("/batch-delete")
    public ResponseEntity<Map<String, Object>> batchDeleteRecipients(@RequestBody Map<String, List<Long>> request) {
        List<Long> ids = request.get("ids");
        if (ids == null || ids.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "请选择要删除的接收人"));
        }
        
        try {
            smsRecipientRepository.deleteAllById(ids);
            return ResponseEntity.ok(Map.of("success", true, "message", "批量删除成功"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "批量删除失败：" + e.getMessage()));
        }
    }
}