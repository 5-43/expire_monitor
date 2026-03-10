package com.example.expiremonitor;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class ExpireMonitorApplication {

    public static void main(String[] args) {
        SpringApplication.run(ExpireMonitorApplication.class, args);
    }

}
