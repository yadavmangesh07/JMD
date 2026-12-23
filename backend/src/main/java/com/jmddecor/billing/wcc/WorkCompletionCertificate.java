package com.jmddecor.billing.wcc;

import com.jmddecor.billing.document.DocumentRef;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "work_certificates")
public class WorkCompletionCertificate {
    @Id
    private String id;

    @Indexed(unique = true)
    private String refNo;
    private Instant certificateDate;

    private String storeName;
    private String projectLocation;
    private String poNo;
    private Instant poDate;
    private String gstin;
    private String remarks;

    // Immutable client snapshot (never overwritten on edit)
    private String clientId;
    private String clientName;
    private String companyName;

    @Builder.Default
    private List<WccItem> items = new ArrayList<>();

    private DocumentRef sourceRef;

    @CreatedDate
    private Instant createdAt;
    @LastModifiedDate
    private Instant updatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class WccItem {
        private String srNo;
        private String activity;
        private String qty;
    }
}
