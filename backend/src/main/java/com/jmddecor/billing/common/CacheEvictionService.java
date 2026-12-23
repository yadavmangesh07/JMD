package com.jmddecor.billing.common;

import lombok.RequiredArgsConstructor;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.stereotype.Service;

/**
 * Centralized cache invalidation so cross-entity mutations (clients, invoices,
 * estimates, challans, credit notes, WCCs, purchases) never leave stale dashboards
 * or stale client 360° profiles.
 */
@Service
@RequiredArgsConstructor
public class CacheEvictionService {

    private final CacheManager cacheManager;

    public void evict(String... cacheNames) {
        for (String name : cacheNames) {
            Cache cache = cacheManager.getCache(name);
            if (cache != null) {
                cache.clear();
            }
        }
    }

    public void evictDashboardAndClients() {
        evict("dashboard", "clients");
    }

    public void evictAllBusiness() {
        evict("dashboard", "clients", "invoices", "estimates", "challans", "credit_notes", "wcc", "purchases");
    }
}
