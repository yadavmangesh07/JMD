package com.jmddecor.billing.creditnote;

import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface CreditNoteRepository extends MongoRepository<CreditNote, String> {
    boolean existsByCreditNoteNo(String creditNoteNo);
    List<CreditNote> findByClientIdOrderByCreatedAtDesc(String clientId);
    List<CreditNote> findAllByOrderByCreatedAtDesc();
}
