package com.jmddecor.billing.creditnote;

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
@Document(collection = "credit_notes")
public class CreditNote {
    @Id
    private String id;

    @Indexed(unique = true)
    private String creditNoteNo;
    private Instant creditNoteDate;
    private String status; // DRAFT | ISSUED | ADJUSTED
    private String reason;

    // Reference to original invoice
    private String billReferenceNo;
    private Instant billReferenceDate;
    private String poNumber;
    private Instant poDate;
    private String transportMode;
    private String ewayBillNo;
    private String scnNo;

    // Immutable client snapshot
    private String clientId;
    private String clientName;
    private String billingAddress;
    private String shippingAddress;
    private String clientGst;
    private String clientState;
    private String clientStateCode;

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
    private BigDecimal totalAmount;
    private String rupeesInWords;

    private DocumentRef sourceRef;

    @CreatedDate
    private Instant createdAt;
    @LastModifiedDate
    private Instant updatedAt;
}
