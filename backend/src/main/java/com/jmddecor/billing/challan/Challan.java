package com.jmddecor.billing.challan;

import com.jmddecor.billing.document.DocumentLineItem;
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
@Document(collection = "challans")
public class Challan {
    @Id
    private String id;

    @Indexed(unique = true)
    private String challanNo;
    private Instant challanDate;

    private String orderNo;
    private Instant orderDate;
    private String vehicleNo;
    private String transportMode;

    // Immutable client snapshot
    private String clientId;
    private String clientName;
    private String clientAddress;
    private String clientGst;
    private String clientState;
    private String clientStateCode;
    private String contactPerson;
    private String notes;
    private String status; // DISPATCHED | DELIVERED | INVOICED

    @Builder.Default
    private List<DocumentLineItem> items = new ArrayList<>();

    // Lifecycle links
    private DocumentRef sourceRef;
    @Builder.Default
    private List<DocumentRef> convertedTo = new ArrayList<>();

    @CreatedDate
    private Instant createdAt;
    @LastModifiedDate
    private Instant updatedAt;
}
