package com.jmddecor.billing.estimate;

import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface EstimateRepository extends MongoRepository<Estimate, String> {
    boolean existsByEstimateNo(String estimateNo);
    List<Estimate> findByClientIdOrderByCreatedAtDesc(String clientId);
    List<Estimate> findAllByOrderByCreatedAtDesc();
}
