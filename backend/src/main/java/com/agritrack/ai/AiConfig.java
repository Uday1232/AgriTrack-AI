package com.agritrack.ai;

import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

/**
 * Configures the dedicated RestClient with timeouts for Google Gemini API calls.
 */
@Configuration
public class AiConfig {

    @Bean
    public RestClient geminiRestClient(
            RestClient.Builder builder,
            @Value("${app.ai.gemini.connect-timeout-ms:5000}") int connectTimeoutMs,
            @Value("${app.ai.gemini.read-timeout-ms:25000}") int readTimeoutMs
    ) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofMillis(connectTimeoutMs));
        requestFactory.setReadTimeout(Duration.ofMillis(readTimeoutMs));
        return builder
                .requestFactory(requestFactory)
                .build();
    }
}
