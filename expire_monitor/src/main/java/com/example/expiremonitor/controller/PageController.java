package com.example.expiremonitor.controller;

import com.example.expiremonitor.entity.Resource;
import com.example.expiremonitor.repository.ResourceRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import java.util.List;

@Controller
public class PageController {
    
    @Autowired
    private ResourceRepository resourceRepository;
    
    // 将Boolean类型参数改为String类型
    @GetMapping("/")
    public String index(
            @RequestParam(required = false, defaultValue = "all") String type,
            @RequestParam(required = false, defaultValue = "all") String vendor,
            @RequestParam(required = false, defaultValue = "") String name,
            @RequestParam(required = false, defaultValue = "true") String sortByDays, // 将默认值改为"true"
            @RequestParam(required = false, defaultValue = "false") String hideExpired,
            @RequestParam(required = false, defaultValue = "1") Integer page,
            @RequestParam(required = false, defaultValue = "10") Integer size,
            Model model) {
        // 设置默认值并转换类型
        if (type == null) type = "all";
        if (vendor == null) vendor = "all";
        if (page < 1) page = 1;
        if (size < 1) size = 10;
        
        // 转换字符串为布尔值
        // 修改字符串转换为布尔值的逻辑
        boolean sortByDaysBool = Boolean.parseBoolean(sortByDays);
        // 修改这里，添加对"on"值的支持
        boolean hideExpiredBool = "true".equals(hideExpired) || "on".equals(hideExpired);

        final String safeName = name == null ? "" : name.trim();
        final Sort sort = sortByDaysBool
                ? Sort.by(Sort.Direction.ASC, "daysUntilExpire")
                : Sort.by(Sort.Direction.DESC, "id");

        int requestPage = page == null ? 1 : page;
        int requestSize = size == null ? 10 : size;
        if (requestPage < 1) requestPage = 1;
        if (requestSize < 1) requestSize = 10;

        Pageable pageable = PageRequest.of(requestPage - 1, requestSize, sort);
        Page<Resource> pageResult = resourceRepository.searchResources(type, vendor, safeName, hideExpiredBool, pageable);

        // 如果页码越界，回退到最后一页再查一次
        if (pageResult.getTotalPages() > 0 && requestPage > pageResult.getTotalPages()) {
            requestPage = pageResult.getTotalPages();
            pageable = PageRequest.of(requestPage - 1, requestSize, sort);
            pageResult = resourceRepository.searchResources(type, vendor, safeName, hideExpiredBool, pageable);
        }

        List<Resource> paginatedResources = pageResult.getContent();
        int totalPages = Math.max(pageResult.getTotalPages(), 1);
        long total = pageResult.getTotalElements();
        
        // 添加属性到模型
        model.addAttribute("resources", paginatedResources);
        model.addAttribute("currentPage", requestPage);
        model.addAttribute("totalPages", totalPages);
        model.addAttribute("totalElements", total); // 添加总记录数属性
        model.addAttribute("currentPageElements", paginatedResources.size()); // 添加当前页面数据条数属性
        model.addAttribute("size", requestSize);
        model.addAttribute("selectedType", type);
        model.addAttribute("selectedVendor", vendor);
        model.addAttribute("selectedName", safeName);
        model.addAttribute("sortByDays", sortByDaysBool);
        model.addAttribute("hideExpired", hideExpiredBool);
        
        return "index";
    }
}