package com.jmddecor.billing.purchase;

import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface PurchaseRepository extends MongoRepository<Purchase, String> {
    List<Purchase> findAllByOrderByInvoiceDateDesc();
}
