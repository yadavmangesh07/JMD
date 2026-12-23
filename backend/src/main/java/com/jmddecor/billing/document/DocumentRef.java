package com.jmddecor.billing.document;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * Provenance link connecting documents across the lifecycle pipeline:
 * Estimate -> Challan -> Invoice -> Credit Note / WCC
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DocumentRef {
    private String type;   // ESTIMATE | CHALLAN | INVOICE | CREDIT_NOTE | WCC
    private String id;
    private String docNo;
    private Instant linkedAt;
}
