package com.example.expiremonitor.service;

import com.example.expiremonitor.entity.Resource;
import com.example.expiremonitor.repository.ResourceRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class DuplicateCleanupService {

    @Autowired
    private ResourceRepository resourceRepository;

    /**
     * 清理重复资源数据
     * 按 type+vendor+name 分组，每组只保留一条（最新的），删除其余
     * @return 清理结果：{"totalProcessed": 总处理数, "totalDeleted": 总删除数, "details": 详细信息}
     */
    @Transactional
    public Map<String, Object> cleanupDuplicates() {
        Map<String, Object> result = new HashMap<>();
        
        try {
            // 获取所有资源
            List<Resource> allResources = resourceRepository.findAll();
            
            // 按 type+vendor+name 分组
            Map<String, List<Resource>> groupedResources = allResources.stream()
                .collect(Collectors.groupingBy(resource -> {
                    return resource.getType() + "_" + resource.getVendor() + "_" + resource.getName();
                }));
            
            int totalProcessed = 0;
            int totalDeleted = 0;
            Map<String, Integer> details = new HashMap<>();
            
            // 处理每组资源
            for (Map.Entry<String, List<Resource>> entry : groupedResources.entrySet()) {
                List<Resource> resources = entry.getValue();
                if (resources.size() > 1) {
                    // 发现重复数据
                    totalProcessed += resources.size();
                    
                    // 按创建时间排序，保留最新的一条（最后一个）
                    resources.sort((r1, r2) -> r1.getCreatedAt().compareTo(r2.getCreatedAt()));
                    
                    // 删除除最后一条外的所有资源
                    for (int i = 0; i < resources.size() - 1; i++) {
                        Resource resourceToDelete = resources.get(i);
                        resourceRepository.delete(resourceToDelete);
                        totalDeleted++;
                    }
                    
                    // 记录详细信息
                    String key = entry.getKey();
                    details.put(key, resources.size() - 1);
                }
            }
            
            result.put("success", true);
            result.put("totalProcessed", totalProcessed);
            result.put("totalDeleted", totalDeleted);
            result.put("details", details);
            result.put("message", "清理完成，共处理 " + totalProcessed + " 条重复数据，删除 " + totalDeleted + " 条");
            
        } catch (Exception e) {
            e.printStackTrace();
            result.put("success", false);
            result.put("message", "清理失败: " + e.getMessage());
        }
        
        return result;
    }
}