package com.example.expiremonitor.entity;

import lombok.Data;
import lombok.NoArgsConstructor;
import javax.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

@Data
@NoArgsConstructor
@Entity
@Table(name = "resource", 
       uniqueConstraints = {
           @UniqueConstraint(columnNames = {"type", "vendor", "name"}, 
                           name = "uk_type_vendor_name")
       },
       indexes = {
           @Index(name = "idx_resource_type_vendor_days", columnList = "type,vendor,daysUntilExpire"),
           @Index(name = "idx_resource_expired_days", columnList = "expired,daysUntilExpire"),
           @Index(name = "idx_resource_expire_date", columnList = "expireDate")
       }
)
@Inheritance(strategy = InheritanceType.SINGLE_TABLE)
@DiscriminatorColumn(name = "type", discriminatorType = DiscriminatorType.STRING)
public abstract class Resource {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(nullable = false, length = 20)
    private String name;
    
    @Column(nullable = false)
    private String vendor; // 厂商
    
    @Column(nullable = false)
    private LocalDate expireDate;
    
    @Column(length = 50)
    private String remark;
    
    // 添加 note 字段的 getter 和 setter，与 remark 字段对应
    public String getNote() {
        return remark;
    }
    
    public void setNote(String note) {
        this.remark = note;
    }
    
    @Column(updatable = false)
    private LocalDateTime createdAt;
    
    // 添加type属性，与DiscriminatorColumn对应
    @Column(name = "type", insertable = false, updatable = false)
    private String type;
    
    // 过期状态
    @Column(nullable = false)
    private Integer daysUntilExpire; // 剩余天数
    
    @Column(nullable = false)
    private Boolean expired; // 是否已过期
    
    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        updateExpireStatus();
    }
    
    // 更新过期状态
    public void updateExpireStatus() {
        long days = ChronoUnit.DAYS.between(LocalDate.now(), expireDate);
        this.daysUntilExpire = (int) days;
        this.expired = days < 0;
    }
}