package com.jmddecor.billing.invoice;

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
@Document(collection = "invoices")
public class Invoice {
    @Id
    private String id;

    @Indexed(unique = true)
    private String invoiceNo;
    private Instant issuedAt;
    private Instant dueDate;
    private String status; // DRAFT | PENDING | UNPAID | PARTIAL | PAID

    // Immutable client snapshot
    private String clientId;
    private String clientName;
    private String clientEmail;
    private String billingAddress;
    private String shippingAddress;
    private String clientGst;
    private String clientState;
    private String clientStateCode;
    private String clientPincode;

    // Transport & Order references
    private String ewayBillNo;
    private String transportMode;
    private String challanNo;
    private Instant challanDate;
    private String poNumber;
    private Instant poDate;
    private String notes;

    @Builder.Default
    private List<DocumentLineItem> items = new ArrayList<>();

    // Exact BigDecimal GST breakdown
    private boolean interState;
    private BigDecimal subtotal;
    private BigDecimal cgstAmount;
    private BigDecimal sgstAmount;
    private BigDecimal igstAmount;
    private BigDecimal tax;
    private BigDecimal roundOff;
    private BigDecimal total;
    private BigDecimal amountPaid;

    // Attachments & Lifecycle links
    @Builder.Default
    private List<Attachment> attachments = new ArrayList<>();
    private DocumentRef sourceRef;
    @Builder.Default
    private List<DocumentRef> convertedTo = new ArrayList<>();

    private String createdBy;
    @CreatedDate
    private Instant createdAt;
    @LastModifiedDate
    private Instant updatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Attachment {
        private String filename;
        private String originalName;
        private String url;
        private String contentType;
        private long size;
        private Instant uploadedAt;
    }
}
