package com.jmddecor.billing.health;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
public class HealthController {

    @GetMapping("/")
    public ResponseEntity<Map<String, Object>> root() {
        return ResponseEntity.ok(Map.of(
                "service", "JMD Decor Studio Billing API",
                "version", "2.0.0",
                "status", "UP",
                "docs", "/swagger-ui.html"
        ));
    }

    @GetMapping("/api/public/health")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "server", "warm",
                "timestamp", Instant.now().toString()
        ));
    }
}
