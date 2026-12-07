package com.agritrack;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;

@SpringBootApplication
@EnableCaching
public class AgriTrackApplication {

    public static void main(String[] args) {
        SpringApplication.run(AgriTrackApplication.class, args);
    }
}
