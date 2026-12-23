package com.jmddecor.billing.purchase;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "purchases")
public class Purchase {
    @Id
    private String id;

    private String storeName;
    private String invoiceNo;
    private LocalDate invoiceDate;

    private BigDecimal totalAmount;
    private BigDecimal amountPaid;

    private String paymentMode;
    private LocalDate paymentDate;
    private String status; // PAID | PARTIAL | UNPAID

    private String notes;
    private String remarks;
    private String createdBy;

    @CreatedDate
    private Instant createdAt;
    @LastModifiedDate
    private Instant updatedAt;
}
