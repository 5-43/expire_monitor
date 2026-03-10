package com.example.expiremonitor.entity;

import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import javax.persistence.*;

@Data
@NoArgsConstructor
@Entity
@DiscriminatorValue("domain")
@EqualsAndHashCode(callSuper = true)
public class DomainResource extends Resource {
    // 域名特有属性 - 设置为可空
    private String domainName; // 域名
    private String registrar; // 注册商
}