package com.jmddecor.billing.invoice;

import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface InvoiceRepository extends MongoRepository<Invoice, String> {
    boolean existsByInvoiceNo(String invoiceNo);
    List<Invoice> findByClientIdOrderByIssuedAtDesc(String clientId);
    List<Invoice> findTop6ByOrderByCreatedAtDesc();
    List<Invoice> findAllByOrderByCreatedAtDesc();
}
