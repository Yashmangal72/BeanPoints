package com.beanpoints;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class BeanPointsApplication {

    public static void main(String[] args) {
        SpringApplication.run(BeanPointsApplication.class, args);
    }
}