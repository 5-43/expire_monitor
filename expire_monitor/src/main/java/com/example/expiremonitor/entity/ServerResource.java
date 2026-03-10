package com.example.expiremonitor.entity;

import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import javax.persistence.*;

@Data
@NoArgsConstructor
@Entity
@DiscriminatorValue("server")
@EqualsAndHashCode(callSuper = true)
public class ServerResource extends Resource {
    // 服务器特有属性
    private String region; // 区域
    private String instanceId; // 实例ID
}