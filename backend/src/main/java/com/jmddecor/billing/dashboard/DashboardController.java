package com.jmddecor.billing.dashboard;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/stats")
    public Map<String, Object> stats(@RequestParam(defaultValue = "false") boolean force) {
        if (force) {
            dashboardService.evict();
        }
        return dashboardService.getStats();
    }
}
