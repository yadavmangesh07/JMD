package com.jmddecor.billing.invoice;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jmddecor.billing.common.TaxCalculator;
import com.jmddecor.billing.company.CompanyProfile;
import com.jmddecor.billing.company.CompanyRepository;
import com.jmddecor.billing.document.DocumentLineItem;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Generates GST Portal-compliant E-Way Bill JSON using real state codes,
 * real pincode parsing (without overwriting extracted pins), and accurate
 * CGST+SGST vs IGST tax splits.
 */
@Service
@RequiredArgsConstructor
public class EwayBillService {

    private static final DateTimeFormatter DOC_DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy").withZone(ZoneId.of("Asia/Kolkata"));
    private static final Pattern PIN_PATTERN = Pattern.compile("\\b([1-9]\\d{5})\\b");

    private final InvoiceService invoiceService;
    private final CompanyRepository companyRepository;
    private final ObjectMapper objectMapper;

    public byte[] generateJson(String invoiceId) throws Exception {
        Invoice inv = invoiceService.getById(invoiceId);
        CompanyProfile company = companyRepository.findById(CompanyProfile.SINGLETON_ID).orElse(new CompanyProfile());

        int fromState = parseStateCode(TaxCalculator.resolveStateCode(company.getStateCode(), company.getGstin(), "27"));
        int toState = parseStateCode(TaxCalculator.resolveStateCode(inv.getClientStateCode(), inv.getClientGst(), String.valueOf(fromState)));
        boolean interState = fromState != toState;

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("supplyType", "O");
        payload.put("subSupplyType", "1");
        payload.put("docType", "INV");
        payload.put("docNo", inv.getInvoiceNo());
        payload.put("docDate", inv.getIssuedAt() != null ? DOC_DATE.format(inv.getIssuedAt()) : DOC_DATE.format(java.time.Instant.now()));

        // Supplier
        payload.put("fromGstin", blankToDefault(company.getGstin(), "URP"));
        payload.put("fromTrdName", blankToDefault(company.getCompanyName(), "JMD DECOR"));
        payload.put("fromAddr1", blankToDefault(company.getAddress(), ""));
        payload.put("fromPlace", blankToDefault(company.getState(), "Maharashtra"));
        payload.put("fromPincode", resolvePincode(company.getPincode(), company.getAddress()));
        payload.put("fromStateCode", fromState);

        // Recipient
        payload.put("toGstin", blankToDefault(inv.getClientGst(), "URP"));
        payload.put("toTrdName", blankToDefault(inv.getClientName(), ""));
        payload.put("toAddr1", blankToDefault(inv.getShippingAddress(), inv.getBillingAddress()));
        payload.put("toPlace", blankToDefault(inv.getClientState(), ""));
        payload.put("toPincode", resolvePincode(inv.getClientPincode(), inv.getShippingAddress() != null ? inv.getShippingAddress() : inv.getBillingAddress()));
        payload.put("toStateCode", toState);

        // Tax Totals
        payload.put("transactionType", 1);
        payload.put("totalValue", TaxCalculator.scale(inv.getSubtotal()));
        payload.put("cgstValue", interState ? BigDecimal.ZERO : TaxCalculator.scale(inv.getCgstAmount()));
        payload.put("sgstValue", interState ? BigDecimal.ZERO : TaxCalculator.scale(inv.getSgstAmount()));
        payload.put("igstValue", interState ? TaxCalculator.scale(inv.getIgstAmount()) : BigDecimal.ZERO);
        payload.put("cessValue", BigDecimal.ZERO);
        payload.put("totInvValue", TaxCalculator.scale(inv.getTotal()));
        payload.put("transMode", mapTransportMode(inv.getTransportMode()));

        List<Map<String, Object>> items = new ArrayList<>();
        if (inv.getItems() != null) {
            for (DocumentLineItem i : inv.getItems()) {
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("productName", i.getDescription());
                row.put("hsnCode", parseHsn(i.getHsnCode()));
                row.put("quantity", TaxCalculator.scaleQty(i.getQty()));
                row.put("qtyUnit", blankToDefault(i.getUom(), "NOS"));
                row.put("taxableAmount", TaxCalculator.scale(i.getAmount()));
                BigDecimal rate = i.getTaxRate() == null ? BigDecimal.ZERO : i.getTaxRate();
                BigDecimal half = rate.divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);
                row.put("cgstRate", interState ? BigDecimal.ZERO : half);
                row.put("sgstRate", interState ? BigDecimal.ZERO : half);
                row.put("igstRate", interState ? rate : BigDecimal.ZERO);
                items.add(row);
            }
        }
        payload.put("itemList", items);
        return objectMapper.writerWithDefaultPrettyPrinter().writeValueAsBytes(payload);
    }

    private int resolvePincode(String explicitPin, String address) {
        if (explicitPin != null && explicitPin.trim().matches("[1-9]\\d{5}")) {
            return Integer.parseInt(explicitPin.trim());
        }
        if (address != null) {
            Matcher m = PIN_PATTERN.matcher(address);
            if (m.find()) {
                return Integer.parseInt(m.group(1));
            }
        }
        return 400104;
    }

    private int parseStateCode(String code) {
        try {
            return Integer.parseInt(code.trim());
        } catch (Exception e) {
            return 27;
        }
    }

    private int parseHsn(String hsn) {
        if (hsn == null) return 0;
        String digits = hsn.replaceAll("\\D", "");
        try {
            return digits.isEmpty() ? 0 : Integer.parseInt(digits);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    private String mapTransportMode(String mode) {
        if (mode == null) return "1";
        return switch (mode.trim().toLowerCase()) {
            case "rail" -> "2";
            case "air" -> "3";
            case "ship" -> "4";
            default -> "1";
        };
    }

    private String blankToDefault(String value, String fallback) {
        return (value == null || value.isBlank()) ? fallback : value.trim();
    }
}
