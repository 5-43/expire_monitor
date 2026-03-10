# 到期监控系统

## 项目简介

到期监控系统是一个基于 Spring Boot 开发的 Web 应用，用于监控服务器、域名和证书的到期情况，帮助您及时了解资源的到期状态，避免因资源过期而导致的服务中断。

## 功能特性

- 资源管理：支持添加、编辑、删除服务器、域名和证书资源
- 到期监控：实时显示资源的剩余天数和过期状态
- 筛选功能：支持按类型、厂商进行筛选
- 排序功能：支持按即将到期优先排序
- 搜索功能：支持按资源名称搜索
- 批量操作：支持批量删除资源
- 邮件提醒：支持配置邮件收件人，及时发送到期提醒

## 环境要求

- JDK 1.8 或更高版本
- Maven 3.6+ 或使用内置的 mvnw
- MySQL 5.7+ 或 8.x

## 数据库配置

1. 创建数据库：手动创建名为 "expire_monitor" 的数据库
2. 修改配置文件：编辑 "src/main/resources/application.yml" 文件，修改以下配置项：
   - "spring.datasource.username"：数据库用户名
   - "spring.datasource.password"：数据库密码

## 邮件/短信配置

### 邮件配置
需要修改 "src/main/resources/application.yml" 文件中的邮件配置项：
- "spring.mail.username"：邮箱账号
- "spring.mail.password"：邮箱授权码（注意：不是邮箱密码，而是开启SMTP服务后获取的授权码）
- "spring.mail.host"：邮件服务器主机（如smtp.qq.com、smtp.163.com等）
- "spring.mail.port"：邮件服务器端口（如465）

### 短信配置
如果需要启用短信提醒功能，需要修改相关配置项（具体配置项根据使用的短信服务提供商而定）。

## 启动命令

1. 构建项目：在项目根目录执行以下命令
   bash
   # 使用内置的 mvnw
   ./mvnw clean package
   # 或使用本地 Maven
   mvn clean package
