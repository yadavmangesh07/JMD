package com.jmddecor.billing.common;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

/**
 * Exact BigDecimal GST calculation engine supporting fractional quantities
 * and automatic intra-state (CGST + SGST) vs inter-state (IGST) split.
 */
public final class TaxCalculator {

    private static final BigDecimal HUNDRED = new BigDecimal("100");
    private static final BigDecimal TWO = new BigDecimal("2");

    private TaxCalculator() {}

    public static BigDecimal scale(BigDecimal val) {
        return (val == null ? BigDecimal.ZERO : val).setScale(2, RoundingMode.HALF_UP);
    }

    public static BigDecimal scaleQty(BigDecimal val) {
        if (val == null) return BigDecimal.ZERO;
        return val.stripTrailingZeros().scale() < 0
                ? val.setScale(0, RoundingMode.HALF_UP)
                : val.setScale(Math.min(val.scale(), 3), RoundingMode.HALF_UP);
    }

    /**
     * Resolves a 2-digit GST state code from an explicit stateCode or from GSTIN prefix.
     */
    public static String resolveStateCode(String explicitStateCode, String gstin, String fallback) {
        if (explicitStateCode != null && explicitStateCode.trim().matches("\\d{2}")) {
            return explicitStateCode.trim();
        }
        if (gstin != null && gstin.trim().length() >= 2) {
            String prefix = gstin.trim().substring(0, 2);
            if (prefix.matches("\\d{2}")) {
                return prefix;
            }
        }
        return fallback;
    }

    public static boolean isInterState(String supplierStateCode, String recipientStateCode) {
        if (supplierStateCode == null || recipientStateCode == null) return false;
        return !supplierStateCode.trim().equals(recipientStateCode.trim());
    }

    public static TaxSummary compute(List<? extends TaxableLine> lines, boolean interState) {
        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal cgst = BigDecimal.ZERO;
        BigDecimal sgst = BigDecimal.ZERO;
        BigDecimal igst = BigDecimal.ZERO;

        if (lines != null) {
            for (TaxableLine line : lines) {
                BigDecimal qty = line.getQty() == null ? BigDecimal.ZERO : line.getQty();
                BigDecimal rate = line.getRate() == null ? BigDecimal.ZERO : line.getRate();
                BigDecimal taxRate = line.getTaxRate() == null ? BigDecimal.ZERO : line.getTaxRate();

                BigDecimal taxable = scale(qty.multiply(rate));
                BigDecimal lineTax = scale(taxable.multiply(taxRate).divide(HUNDRED, 4, RoundingMode.HALF_UP));

                subtotal = subtotal.add(taxable);
                if (interState) {
                    igst = igst.add(lineTax);
                } else {
                    BigDecimal half = scale(lineTax.divide(TWO, 4, RoundingMode.HALF_UP));
                    cgst = cgst.add(half);
                    // Ensure CGST + SGST == lineTax with no 1-paisa drift
                    sgst = sgst.add(lineTax.subtract(half));
                }
            }
        }

        BigDecimal totalTax = scale(cgst.add(sgst).add(igst));
        BigDecimal rawTotal = scale(subtotal.add(totalTax));
        BigDecimal roundedGrandTotal = rawTotal.setScale(0, RoundingMode.HALF_UP).setScale(2, RoundingMode.HALF_UP);
        BigDecimal roundOff = scale(roundedGrandTotal.subtract(rawTotal));

        return TaxSummary.builder()
                .subtotal(scale(subtotal))
                .cgstAmount(scale(cgst))
                .sgstAmount(scale(sgst))
                .igstAmount(scale(igst))
                .totalTax(totalTax)
                .roundOff(roundOff)
                .rawTotal(rawTotal)
                .grandTotal(roundedGrandTotal)
                .interState(interState)
                .build();
    }

    public interface TaxableLine {
        BigDecimal getQty();
        BigDecimal getRate();
        BigDecimal getTaxRate();
    }

    @Data
    @Builder
    public static class TaxSummary {
        private BigDecimal subtotal;
        private BigDecimal cgstAmount;
        private BigDecimal sgstAmount;
        private BigDecimal igstAmount;
        private BigDecimal totalTax;
        private BigDecimal roundOff;
        private BigDecimal rawTotal;
        private BigDecimal grandTotal;
        private boolean interState;
    }
}
