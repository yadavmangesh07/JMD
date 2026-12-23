package com.jmddecor.billing.wcc;

import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface WccRepository extends MongoRepository<WorkCompletionCertificate, String> {
    boolean existsByRefNo(String refNo);
    List<WorkCompletionCertificate> findByClientIdOrderByCreatedAtDesc(String clientId);
    List<WorkCompletionCertificate> findByStoreNameIgnoreCase(String storeName);
    List<WorkCompletionCertificate> findAllByOrderByCreatedAtDesc();
}
