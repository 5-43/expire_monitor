package com.example.expiremonitor.service;

import com.example.expiremonitor.entity.Resource;
import com.example.expiremonitor.entity.SmsRecipient;
import com.example.expiremonitor.repository.SmsRecipientRepository;
import com.example.expiremonitor.util.HttpUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.HttpURLConnection;
import java.net.URL;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.util.concurrent.CompletableFuture;
import java.util.ArrayList;
import java.util.List;

@Service
public class SmsNotificationService {

    @Autowired
    private SmsRecipientRepository smsRecipientRepository;

    // 短信模板ID
    @Value("${sms.aliyun.template-code}")
    private String templateCode;

    // 测试模式开关
    @Value("${sms.test-mode:false}")
    private boolean testMode;

    /**
     * 发送过期提醒短信
     * @param expiringResources 即将过期的资源列表
     * @param expiredResources 已过期的资源列表
     */
    public void sendExpireNotification(List<Resource> expiringResources, List<Resource> expiredResources) {
        if (expiringResources.isEmpty() && expiredResources.isEmpty()) {
            System.out.println("没有需要提醒的资源，跳过短信发送");
            return; // 没有需要提醒的资源
        }
    
        System.out.println("开始发送短信，即将过期：" + expiringResources.size() + "个，已过期：" + expiredResources.size() + "个");
        
        try {
            // 构建短信内容
            StringBuilder message = new StringBuilder();
            message.append("资源过期提醒：\n");
    
            // 添加即将过期的资源
            if (!expiringResources.isEmpty()) {
                message.append("即将过期：\n");
                for (Resource resource : expiringResources) {
                    message.append(String.format("%s (%s): 剩余%d天\n",
                            resource.getName(),
                            getResourceTypeName(resource),
                            resource.getDaysUntilExpire()));
                }
            }
    
            // 添加已过期的资源
            if (!expiredResources.isEmpty()) {
                message.append("已过期：\n");
                for (Resource resource : expiredResources) {
                    message.append(String.format("%s (%s)\n",
                            resource.getName(),
                            getResourceTypeName(resource)));
                }
            }
    
            // 获取所有启用的接收人
            List<SmsRecipient> recipients = smsRecipientRepository.findByEnabledTrue();
            if (recipients.isEmpty()) {
                System.out.println("没有启用的短信接收人，跳过短信发送");
                return;
            }
    
            // 并行发送短信给每个接收人
            List<CompletableFuture<Void>> futures = new ArrayList<>();
            String finalMessage = message.toString();
            
            for (SmsRecipient recipient : recipients) {
                CompletableFuture<Void> future = CompletableFuture.runAsync(() -> {
                    try {
                        sendSms(recipient.getPhone(), finalMessage);
                    } catch (Exception e) {
                        System.err.println("发送短信到 " + recipient.getPhone() + " 失败: " + e.getMessage());
                        e.printStackTrace();
                    }
                });
                futures.add(future);
            }
            
            // 等待所有短信发送完成
            CompletableFuture.allOf(futures.toArray(new CompletableFuture[0])).join();
            System.out.println("所有短信发送完成");
            
        } catch (Exception e) {
            System.err.println("短信发送失败: " + e.getMessage());
            e.printStackTrace();
        }
    }

    /**
     * 发送短信
     * @param phone 手机号
     * @param content 短信内容
     */
    private void sendSms(String phone, String content) throws Exception {
        if (testMode) {
            System.out.println("测试模式：模拟发送短信到 " + phone);
            System.out.println("短信内容：" + content);
            return;
        }
        
        // 使用用户提供的API格式发送短信
        String apiUrl = "https://jdimp.com/inpl-api/api/sms/sendAliyun";
        String params = "phones=" + phone + "&templateId=" + templateCode;
        
        // 设置超时时间为5秒
        HttpURLConnection connection = null;
        try {
            URL url = new URL(apiUrl + "?" + params);
            connection = (HttpURLConnection) url.openConnection();
            connection.setRequestMethod("GET");
            connection.setConnectTimeout(5000); // 连接超时5秒
            connection.setReadTimeout(5000);    // 读取超时5秒
            
            // 发送请求
            int responseCode = connection.getResponseCode();
            if (responseCode == HttpURLConnection.HTTP_OK) {
                BufferedReader in = new BufferedReader(new InputStreamReader(connection.getInputStream()));
                String inputLine;
                StringBuilder response = new StringBuilder();
                
                while ((inputLine = in.readLine()) != null) {
                    response.append(inputLine);
                }
                in.close();
                
                System.out.println("短信发送结果: " + response.toString());
            } else {
                System.err.println("短信发送失败，响应码: " + responseCode);
            }
        } finally {
            if (connection != null) {
                connection.disconnect();
            }
        }
    }

    /**
     * 获取资源类型的中文名称
     * @param resource 资源对象
     * @return 资源类型中文名称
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