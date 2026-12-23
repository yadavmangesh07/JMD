package com.jmddecor.billing.common;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Document(collection = "document_counters")
public class DocumentCounter {
    @Id
    private String id;
    private long seq;
}
