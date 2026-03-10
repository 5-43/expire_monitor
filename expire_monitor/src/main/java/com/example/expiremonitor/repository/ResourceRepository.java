package com.example.expiremonitor.repository;

import com.example.expiremonitor.entity.Resource;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ResourceRepository extends JpaRepository<Resource, Long> {
    List<Resource> findByType(String type);
    List<Resource> findByVendor(String vendor);
    List<Resource> findByTypeAndVendor(String type, String vendor);
    
    // 添加重复检测方法
    List<Resource> findByNameAndType(String name, String type);
    
    // 添加更严格的重复检查方法
    List<Resource> findByNameIgnoreCaseAndType(String name, String type);
    
    // 添加更精确的查询方法，返回 Optional 或 Stream
    List<Resource> findByNameIgnoreCaseAndTypeAndVendorIgnoreCase(String name, String type, String vendor);
    
    // 添加过期资源查询方法
    List<Resource> findByDaysUntilExpireBetween(Integer start, Integer end);
    List<Resource> findByExpiredTrue();
    
    // 添加按剩余天数升序排列的方法
    List<Resource> findByTypeOrderByDaysUntilExpireAsc(String type);
    List<Resource> findByVendorOrderByDaysUntilExpireAsc(String vendor);
    List<Resource> findByTypeAndVendorOrderByDaysUntilExpireAsc(String type, String vendor);
    List<Resource> findAllByOrderByDaysUntilExpireAsc();
    
    // 添加按剩余天数降序排列的方法
    List<Resource> findByTypeOrderByDaysUntilExpireDesc(String type);
    List<Resource> findByVendorOrderByDaysUntilExpireDesc(String vendor);
    List<Resource> findByTypeAndVendorOrderByDaysUntilExpireDesc(String type, String vendor);
    List<Resource> findAllByOrderByDaysUntilExpireDesc();
    
    // 添加按名称搜索的方法
    List<Resource> findByNameContainingIgnoreCase(String name);
    List<Resource> findByNameContainingIgnoreCaseOrderByDaysUntilExpireAsc(String name);
    List<Resource> findByTypeAndNameContainingIgnoreCaseOrderByDaysUntilExpireAsc(String type, String name);
    List<Resource> findByVendorAndNameContainingIgnoreCaseOrderByDaysUntilExpireAsc(String vendor, String name);
    List<Resource> findByTypeAndVendorAndNameContainingIgnoreCaseOrderByDaysUntilExpireAsc(String type, String vendor, String name);

    // 统一筛选 + 数据库分页（替代内存分页，提升翻页/刷新性能）
    @Query("""
        select r from Resource r
        where (:type = 'all' or r.type = :type)
          and (:vendor = 'all' or r.vendor = :vendor)
          and (:name = '' or lower(r.name) like lower(concat('%', :name, '%')))
          and (:hideExpired = false or r.expired = false)
        """)
    Page<Resource> searchResources(
            @Param("type") String type,
            @Param("vendor") String vendor,
            @Param("name") String name,
            @Param("hideExpired") boolean hideExpired,
            Pageable pageable);

    @Query("""
        select r.id from Resource r
        where (:type = 'all' or r.type = :type)
          and (:vendor = 'all' or r.vendor = :vendor)
          and (:name = '' or lower(r.name) like lower(concat('%', :name, '%')))
          and (:hideExpired = false or r.expired = false)
        """)
    List<Long> searchResourceIds(
            @Param("type") String type,
            @Param("vendor") String vendor,
            @Param("name") String name,
            @Param("hideExpired") boolean hideExpired);
}