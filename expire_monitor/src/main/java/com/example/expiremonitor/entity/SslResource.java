package com.example.expiremonitor.entity;

import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import javax.persistence.*;

@Data
@NoArgsConstructor
@Entity
@DiscriminatorValue("ssl")
@EqualsAndHashCode(callSuper = true)
public class SslResource extends Resource {
    // SSL证书特有属性
    private String commonName; // 通用名称
    private String issuer; // 颁发机构
}