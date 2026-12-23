package com.jmddecor.billing.challan;

import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface ChallanRepository extends MongoRepository<Challan, String> {
    boolean existsByChallanNo(String challanNo);
    List<Challan> findByClientIdOrderByCreatedAtDesc(String clientId);
    List<Challan> findAllByOrderByCreatedAtDesc();
}
