package com.jmddecor.billing.document;

import com.jmddecor.billing.common.TaxCalculator;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * Shared line item model across Estimates, Challans, Invoices, and Credit Notes.
 * Uses BigDecimal for exact fractional quantities (SQFT, MTR, KGS) and rates.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DocumentLineItem implements TaxCalculator.TaxableLine {
    private String description;
    private String hsnCode;
    private String uom;         // SQFT, NOS, MTR, KGS, SET, LOT
    private String size;        // Optional dimensions (used primarily in Challans)
    private BigDecimal qty;
    private BigDecimal rate;
    private BigDecimal taxRate; // e.g. 18, 12, 5, 0
    private BigDecimal amount;  // computed qty * rate

    public BigDecimal getAmount() {
        if (amount != null) return TaxCalculator.scale(amount);
        if (qty == null || rate == null) return BigDecimal.ZERO;
        return TaxCalculator.scale(qty.multiply(rate));
    }
}
