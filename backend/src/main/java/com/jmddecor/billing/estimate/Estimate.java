package com.jmddecor.billing.estimate;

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

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "estimates")
public class Estimate {
    @Id
    private String id;

    @Indexed(unique = true)
    private String estimateNo;
    private Instant estimateDate;
    private Instant validUntil;

    // Immutable client snapshot
    private String clientId;
    private String clientName;
    private String billingAddress;
    private String shippingAddress;
    private String clientGst;
    private String clientState;
    private String clientStateCode;
    private String attention;
    private String subject;
    private String notes;

    @Builder.Default
    private List<DocumentLineItem> items = new ArrayList<>();

    // Exact BigDecimal GST breakdown
    private boolean interState;
    private BigDecimal subtotal;
    private BigDecimal cgstAmount;
    private BigDecimal sgstAmount;
    private BigDecimal igstAmount;
    private BigDecimal taxAmount;
    private BigDecimal roundOff;
    private BigDecimal total;

    private String status; // DRAFT | SENT | APPROVED | REJECTED | CONVERTED

    // Lifecycle tracking
    @Builder.Default
    private List<DocumentRef> convertedTo = new ArrayList<>();

    @CreatedDate
    private Instant createdAt;
    @LastModifiedDate
    private Instant updatedAt;
}
