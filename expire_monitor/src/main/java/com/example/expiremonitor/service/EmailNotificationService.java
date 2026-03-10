package com.example.expiremonitor.service;

import com.example.expiremonitor.entity.EmailRecipient;
import com.example.expiremonitor.entity.Resource;
import com.example.expiremonitor.repository.EmailRecipientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class EmailNotificationService {

    @Autowired
    private JavaMailSender mailSender;

    @Autowired
    private EmailRecipientRepository emailRecipientRepository;

    @Value("${spring.mail.username}")
    private String senderEmail;

    @Value("${expire.monitor.email.subject}")
    private String emailSubject;

    /**
     * 发送过期提醒邮件
     * @param expiringResources 即将过期的资源列表
     * @param expiredResources 已过期的资源列表
     */
    public void sendExpireNotification(List<Resource> expiringResources, List<Resource> expiredResources) {
        if (expiringResources.isEmpty() && expiredResources.isEmpty()) {
            System.out.println("没有需要提醒的资源，跳过邮件发送");
            return; // 没有需要提醒的资源
        }

        System.out.println("开始发送邮件，即将过期：" + expiringResources.size() + "个，已过期：" + expiredResources.size() + "个");
        
        try {
            StringBuilder message = new StringBuilder();
            message.append("尊敬的管理员：\n\n");
            message.append("以下是资源过期情况提醒：\n\n");
    
            // 添加即将过期的资源
            if (!expiringResources.isEmpty()) {
                message.append("【即将过期的资源】\n");
                for (Resource resource : expiringResources) {
                    message.append(String.format("- %s (%s): %s 将于 %s 过期，剩余 %d 天\n",
                            resource.getName(),
                            getResourceTypeName(resource),
                            resource.getVendor(),
                            resource.getExpireDate(),
                            resource.getDaysUntilExpire()));
                }
                message.append("\n");
            }
    
            // 添加已过期的资源
            if (!expiredResources.isEmpty()) {
                message.append("【已过期的资源】\n");
                for (Resource resource : expiredResources) {
                    message.append(String.format("- %s (%s): %s 已于 %s 过期\n",
                            resource.getName(),
                            getResourceTypeName(resource),
                            resource.getVendor(),
                            resource.getExpireDate()));
                }
                message.append("\n");
            }
    
            message.append("请及时处理以上资源，避免影响业务运行。\n\n");
            message.append("此致\n过期监控系统");
    
            // 从数据库获取所有启用的收件人
            List<EmailRecipient> enabledRecipients = emailRecipientRepository.findByEnabledTrue();
            if (enabledRecipients.isEmpty()) {
                System.out.println("没有启用的邮件收件人，跳过邮件发送");
                // 添加默认收件人，确保邮件能发送
                EmailRecipient defaultRecipient = new EmailRecipient();
                defaultRecipient.setEmail("wusihan1@smxy.wecom.work");
                defaultRecipient.setEnabled(true);
                enabledRecipients.add(defaultRecipient);
                System.out.println("已添加默认邮件收件人：wusihan1@smxy.wecom.work");
            }
    
            // 发送邮件给每个启用的收件人
            for (EmailRecipient recipient : enabledRecipients) {
                try {
                    SimpleMailMessage mailMessage = new SimpleMailMessage();
                    mailMessage.setFrom(senderEmail);
                    mailMessage.setTo(recipient.getEmail());
                    mailMessage.setSubject(emailSubject);
                    mailMessage.setText(message.toString());
            
                    System.out.println("准备发送邮件到：" + recipient.getEmail());
                    mailSender.send(mailMessage);
                    System.out.println("邮件发送成功到：" + recipient.getEmail());
                } catch (Exception e) {
                    System.err.println("发送邮件到 " + recipient.getEmail() + " 失败: " + e.getMessage());
                    e.printStackTrace();
                }
            }
        } catch (Exception e) {
            System.err.println("邮件发送失败: " + e.getMessage());
            e.printStackTrace();
        }
    }

    /**
     * 获取资源类型的中文名称
     */
    private String getResourceTypeName(Resource resource) {
        String className = resource.getClass().getSimpleName();
        if (className.equals("ServerResource")) {
            return "服务器";
        } else if (className.equals("DomainResource")) {
            return "域名";
        } else if (className.equals("SslResource")) {
            return "SSL证书";
        }
        return "未知类型";
    }
}