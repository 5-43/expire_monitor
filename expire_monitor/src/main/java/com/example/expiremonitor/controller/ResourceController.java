package com.example.expiremonitor.controller;

import com.example.expiremonitor.entity.*;
import com.example.expiremonitor.repository.ResourceRepository;
import com.example.expiremonitor.service.ExpireCheckService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/resources")
public class ResourceController {

    @Autowired
    private ResourceRepository resourceRepository;

    @Autowired
    private ExpireCheckService expireCheckService;

    @GetMapping
    public List<Resource> getAllResources(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String vendor,
            @RequestParam(required = false, defaultValue = "desc") String sortOrder,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        // 可选分页：不影响既有调用（未传 page/size 时仍返回全部）
        if (page != null || size != null) {
            int p = page == null ? 1 : page;
            int s = size == null ? 50 : size;
            if (p < 1) p = 1;
            if (s < 1) s = 50;

            String safeType = (type == null || type.isBlank()) ? "all" : type;
            String safeVendor = (vendor == null || vendor.isBlank()) ? "all" : vendor;
            Sort sort = "desc".equalsIgnoreCase(sortOrder)
                    ? Sort.by(Sort.Direction.DESC, "daysUntilExpire")
                    : Sort.by(Sort.Direction.ASC, "daysUntilExpire");
            Pageable pageable = PageRequest.of(p - 1, s, sort);
            Page<Resource> result = resourceRepository.searchResources(safeType, safeVendor, "", false, pageable);
            return result.getContent();
        }

        // 优先使用带排序的查询
        if (sortOrder != null && sortOrder.equalsIgnoreCase("desc")) {
            // 降序排列
            if (type != null && !"all".equals(type) && vendor != null && !"all".equals(vendor)) {
                return resourceRepository.findByTypeAndVendorOrderByDaysUntilExpireDesc(type, vendor);
            }
            if (type != null && !"all".equals(type)) {
                return resourceRepository.findByTypeOrderByDaysUntilExpireDesc(type);
            }
            if (vendor != null && !"all".equals(vendor)) {
                return resourceRepository.findByVendorOrderByDaysUntilExpireDesc(vendor);
            }
            return resourceRepository.findAllByOrderByDaysUntilExpireDesc();
        } else {
            // 升序排列
            if (type != null && !"all".equals(type) && vendor != null && !"all".equals(vendor)) {
                return resourceRepository.findByTypeAndVendorOrderByDaysUntilExpireAsc(type, vendor);
            }
            if (type != null && !"all".equals(type)) {
                return resourceRepository.findByTypeOrderByDaysUntilExpireAsc(type);
            }
            if (vendor != null && !"all".equals(vendor)) {
                return resourceRepository.findByVendorOrderByDaysUntilExpireAsc(vendor);
            }
            return resourceRepository.findAllByOrderByDaysUntilExpireAsc();
        }
    }

    @GetMapping("/{id}")
    public Resource getResourceById(@PathVariable Long id) {
        return resourceRepository.findById(id).orElse(null);
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> addResource(@RequestBody Map<String, Object> resourceData) {
        Map<String, Object> result = new HashMap<>();
        try {
            String type = (String) resourceData.get("type");
            String name = (String) resourceData.get("name");
            String vendor = (String) resourceData.get("vendor");
            String expireDateStr = (String) resourceData.get("expireDate");
            String note = (String) resourceData.get("note");
            
            // 验证必填字段
            if (name == null || name.isBlank() || type == null || vendor == null || vendor.isBlank() || expireDateStr == null) {
                result.put("success", false);
                result.put("message", "请填写所有必填字段");
                return ResponseEntity.badRequest().body(result);
            }
            
            LocalDate expireDate = LocalDate.parse(expireDateStr);
            
            // 检查名称唯一性
            if ("domain".equals(type)) {
                // 域名：全局唯一（不区分厂商）
                List<Resource> existingByNameAndType = resourceRepository.findByNameIgnoreCaseAndType(name.trim(), type);
                if (!existingByNameAndType.isEmpty()) {
                    result.put("success", false);
                    result.put("message", "该域名已存在");
                    return ResponseEntity.badRequest().body(result);
                }
            } else if ("server".equals(type)) {
                // 服务器：全局唯一（不区分厂商）
                List<Resource> existingByNameAndType = resourceRepository.findByNameIgnoreCaseAndType(name.trim(), type);
                if (!existingByNameAndType.isEmpty()) {
                    result.put("success", false);
                    result.put("message", "该服务器名称已存在");
                    return ResponseEntity.badRequest().body(result);
                }
            } else if ("ssl".equals(type)) {
                // 证书：全局唯一（不区分厂商）
                List<Resource> existingByNameAndType = resourceRepository.findByNameIgnoreCaseAndType(name.trim(), type);
                if (!existingByNameAndType.isEmpty()) {
                    result.put("success", false);
                    result.put("message", "该证书名称已存在");
                    return ResponseEntity.badRequest().body(result);
                }
            }
            
            // 新增资源
            Resource resource;
            switch (type) {
                case "server":
                    resource = new ServerResource();
                    break;
                case "domain":
                    resource = new DomainResource();
                    ((DomainResource) resource).setDomainName(name.trim());
                    break;
                case "ssl":
                    resource = new SslResource();
                    break;
                default:
                    result.put("success", false);
                    result.put("message", "无效的资源类型");
                    return ResponseEntity.badRequest().body(result);
            }
            
            resource.setName(name.trim());
            resource.setVendor(vendor.trim());
            resource.setExpireDate(expireDate);
            resource.setRemark(note);
            resource.updateExpireStatus();
            resourceRepository.save(resource);
            
            result.put("success", true);
            result.put("message", "资源已添加");
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            e.printStackTrace();
            result.put("success", false);
            result.put("message", "操作失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(result);
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<Map<String, Object>> updateResource(@PathVariable Long id, @RequestBody Map<String, Object> resourceData) {
        Map<String, Object> result = new HashMap<>();
        try {
            Resource existingResource = resourceRepository.findById(id).orElse(null);
            if (existingResource == null) {
                result.put("success", false);
                result.put("message", "资源不存在");
                return ResponseEntity.badRequest().body(result);
            }
            
            String name = (String) resourceData.get("name");
            String vendor = (String) resourceData.get("vendor");
            String expireDateStr = (String) resourceData.get("expireDate");
            String note = (String) resourceData.get("note");
            String resourceType = (String) resourceData.get("type");
            
            // 验证必填字段
            if (name == null || name.isBlank() || vendor == null || vendor.isBlank() || expireDateStr == null) {
                result.put("success", false);
                result.put("message", "请填写所有必填字段");
                return ResponseEntity.badRequest().body(result);
            }
            
            LocalDate expireDate = LocalDate.parse(expireDateStr);
            
            // 检查名称唯一性（排除当前资源）
            if ("domain".equals(resourceType)) {
                // 域名：全局唯一（不区分厂商）
                List<Resource> existingByNameAndType = resourceRepository.findByNameIgnoreCaseAndType(name.trim(), resourceType);
                for (Resource resource : existingByNameAndType) {
                    if (!resource.getId().equals(id)) {
                        result.put("success", false);
                        result.put("message", "该域名已存在");
                        return ResponseEntity.badRequest().body(result);
                    }
                }
            } else if ("server".equals(resourceType)) {
                // 服务器：全局唯一（不区分厂商）
                List<Resource> existingByNameAndType = resourceRepository.findByNameIgnoreCaseAndType(name.trim(), resourceType);
                for (Resource resource : existingByNameAndType) {
                    if (!resource.getId().equals(id)) {
                        result.put("success", false);
                        result.put("message", "该服务器名称已存在");
                        return ResponseEntity.badRequest().body(result);
                    }
                }
            } else if ("ssl".equals(resourceType)) {
                // 证书：全局唯一（不区分厂商）
                List<Resource> existingByNameAndType = resourceRepository.findByNameIgnoreCaseAndType(name.trim(), resourceType);
                for (Resource resource : existingByNameAndType) {
                    if (!resource.getId().equals(id)) {
                        result.put("success", false);
                        result.put("message", "该证书名称已存在");
                        return ResponseEntity.badRequest().body(result);
                    }
                }
            }
            
            existingResource.setName(name.trim());
            existingResource.setVendor(vendor.trim());
            existingResource.setExpireDate(expireDate);
            existingResource.setRemark(note);
            existingResource.updateExpireStatus();
            
            Resource updatedResource = resourceRepository.save(existingResource);
            result.put("success", true);
            result.put("resource", updatedResource);
            result.put("message", "更新成功");
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            e.printStackTrace();
            result.put("success", false);
            result.put("message", "更新失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(result);
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deleteResource(@PathVariable Long id) {
        Map<String, Object> result = new HashMap<>();
        try {
            resourceRepository.deleteById(id);
            result.put("success", true);
            result.put("message", "删除成功");
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            result.put("success", false);
            result.put("message", "删除失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(result);
        }
    }
    @DeleteMapping
    public ResponseEntity<Map<String, Object>> deleteBatch(@RequestBody List<Long> ids) {
        Map<String, Object> result = new HashMap<>();
        try {
            resourceRepository.deleteAllById(ids);
            result.put("success", true);
            result.put("message", "批量删除成功");
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            e.printStackTrace();
            result.put("success", false);
            result.put("message", "批量删除失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(result);
        }
    }
    
    // 手动触发过期检查
    @PostMapping("/check-expire")
    public ResponseEntity<Map<String, Object>> checkExpire() {
        expireCheckService.manualCheck();
        Map<String, Object> result = new HashMap<>();
        result.put("success", true);
        result.put("message", "过期状态检查完成");
        return ResponseEntity.ok(result);
    }
    
    // 获取即将过期的资源
    @GetMapping("/expiring-soon")
    public List<Resource> getExpiringSoon() {
        return resourceRepository.findByDaysUntilExpireBetween(0, 7);
    }
    
    // 获取已过期的资源
    @GetMapping("/expired")
    public List<Resource> getExpired() {
        return resourceRepository.findByExpiredTrue();
    }
    
    /**
     * 获取符合条件的所有资源ID
     */
    @GetMapping("/all-ids")
    @ResponseBody
    public Map<String, Object> getAllResourceIds(
            @RequestParam(value = "type", required = false, defaultValue = "all") String type,
            @RequestParam(value = "vendor", required = false, defaultValue = "all") String vendor,
            @RequestParam(value = "name", required = false, defaultValue = "") String name,
            @RequestParam(value = "hideExpired", required = false, defaultValue = "false") String hideExpired) {
        try {
            boolean hideExpiredBool = "true".equals(hideExpired) || "on".equals(hideExpired);
            String safeName = name == null ? "" : name.trim();

            List<Long> rawIds = resourceRepository.searchResourceIds(type, vendor, safeName, hideExpiredBool);
            List<String> ids = rawIds.stream().map(String::valueOf).toList();
            
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("ids", ids);
            return response;
        } catch (Exception e) {
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "获取资源失败: " + e.getMessage());
            return response;
        }
    }
}