package com.jmddecor.billing.common;

import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.time.LocalDate;

/**
 * Generates collision-free Indian Financial Year document numbers (e.g. JMD/2026-27/001)
 * using atomic MongoDB findAndModify counters. Supports previewing without incrementing.
 */
@Service
@RequiredArgsConstructor
public class DocumentSequenceService {

    private final MongoTemplate mongoTemplate;

    public String currentFinancialYear() {
        LocalDate now = LocalDate.now();
        int start = now.getMonthValue() >= 4 ? now.getYear() : now.getYear() - 1;
        int endShort = (start + 1) % 100;
        return String.format("%d-%02d", start, endShort);
    }

    public String nextNumber(String typePrefix) {
        String fy = currentFinancialYear();
        String key = typePrefix + ":" + fy;
        Query q = Query.query(Criteria.where("_id").is(key));
        Update u = new Update().inc("seq", 1);
        FindAndModifyOptions opts = FindAndModifyOptions.options().returnNew(true).upsert(true);
        DocumentCounter counter = mongoTemplate.findAndModify(q, u, opts, DocumentCounter.class);
        long seq = counter != null ? counter.getSeq() : 1L;
        return String.format("%s/%s/%03d", typePrefix, fy, seq);
    }

    public String previewNextNumber(String typePrefix) {
        String fy = currentFinancialYear();
        String key = typePrefix + ":" + fy;
        DocumentCounter counter = mongoTemplate.findById(key, DocumentCounter.class);
        long next = (counter != null ? counter.getSeq() : 0L) + 1L;
        return String.format("%s/%s/%03d", typePrefix, fy, next);
    }
}
