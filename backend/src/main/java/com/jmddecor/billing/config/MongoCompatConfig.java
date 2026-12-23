package com.jmddecor.billing.config;

import com.jmddecor.billing.challan.Challan;
import com.jmddecor.billing.client.ClientRepository;
import com.jmddecor.billing.common.TaxCalculator;
import com.jmddecor.billing.company.CompanyProfile;
import com.jmddecor.billing.creditnote.CreditNote;
import com.jmddecor.billing.document.DocumentLineItem;
import com.jmddecor.billing.estimate.Estimate;
import com.jmddecor.billing.invoice.Invoice;
import com.jmddecor.billing.purchase.Purchase;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.bson.Document;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.data.convert.ReadingConverter;
import org.springframework.data.mongodb.core.convert.MongoCustomConversions;
import org.springframework.data.mongodb.core.mapping.event.AbstractMongoEventListener;
import org.springframework.data.mongodb.core.mapping.event.AfterConvertEvent;

import java.math.BigDecimal;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Zero-migration backwards compatibility layer so jmd-v2 can safely read existing
 * v1 MongoDB Atlas documents (String dates on WCC, legacy field names like subTotal,
 * unit, hsn, taxPercent, missing clientName/GST splits, and "Full Paid" statuses)
 * WITHOUT modifying any live records in Atlas until explicitly saved.
 */
@Slf4j
@Configuration
@RequiredArgsConstructor
public class MongoCompatConfig {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    @Bean
    public MongoCustomConversions mongoCustomConversions() {
        return new MongoCustomConversions(List.of(new StringToInstantConverter()));
    }

    @ReadingConverter
    public static class StringToInstantConverter implements Converter<String, Instant> {
        private static final List<DateTimeFormatter> FORMATS = List.of(
                DateTimeFormatter.ISO_LOCAL_DATE_TIME,
                DateTimeFormatter.ofPattern("yyyy-MM-dd"),
                DateTimeFormatter.ofPattern("dd-MM-yyyy"),
                DateTimeFormatter.ofPattern("dd/MM/yyyy"),
                DateTimeFormatter.ofPattern("dd MMM yyyy")
        );

        @Override
        public Instant convert(String source) {
            if (source == null || source.isBlank()) return null;
            String s = source.trim();
            try {
                return Instant.parse(s);
            } catch (Exception ignored) {}
            try {
                return OffsetDateTime.parse(s).toInstant();
            } catch (Exception ignored) {}
            for (DateTimeFormatter fmt : FORMATS) {
                try {
                    return LocalDateTime.parse(s, fmt).atZone(IST).toInstant();
                } catch (Exception ignored) {}
                try {
                    return LocalDate.parse(s, fmt).atStartOfDay(IST).toInstant();
                } catch (Exception ignored) {}
            }
            log.debug("Unparseable legacy date string '{}'; returning null", s);
            return null;
        }
    }

    @Bean
    public AbstractMongoEventListener<Object> legacyDocumentHydrator(ClientRepository clientRepository) {
        return new AbstractMongoEventListener<>() {
            @Override
            public void onAfterConvert(AfterConvertEvent<Object> event) {
                Object entity = event.getSource();
                Document raw = event.getDocument();
                if (raw == null) return;

                if (entity instanceof CompanyProfile cp) {
                    if (isBlank(cp.getStateCode())) {
                        cp.setStateCode(TaxCalculator.resolveStateCode(null, cp.getGstin(), "27"));
                    }
                    return;
                }

                if (entity instanceof Purchase p) {
                    if (p.getStatus() != null) {
                        String st = p.getStatus().trim().toUpperCase();
                        if (st.contains("FULL") || st.equals("PAID")) p.setStatus("PAID");
                        else if (st.contains("PARTIAL")) p.setStatus("PARTIAL");
                        else if (st.contains("UNPAID") || st.contains("PENDING")) p.setStatus("UNPAID");
                    }
                    return;
                }

                if (entity instanceof Estimate est) {
                    if (est.getSubtotal() == null && raw.get("subTotal") != null) {
                        est.setSubtotal(toBigDecimal(raw.get("subTotal")));
                    }
                    if (isBlank(est.getClientGst()) && raw.get("gstin") instanceof String g) {
                        est.setClientGst(g);
                    }
                    patchLineItems(est.getItems(), raw.getList("items", Document.class));
                    if (est.getCgstAmount() == null && est.getIgstAmount() == null && est.getItems() != null && !est.getItems().isEmpty()) {
                        TaxCalculator.TaxSummary tax = TaxCalculator.compute(est.getItems(), est.isInterState());
                        est.setCgstAmount(tax.getCgstAmount());
                        est.setSgstAmount(tax.getSgstAmount());
                        est.setIgstAmount(tax.getIgstAmount());
                    }
                    return;
                }

                if (entity instanceof Challan ch) {
                    patchLineItems(ch.getItems(), raw.getList("items", Document.class));
                    return;
                }

                if (entity instanceof CreditNote cn) {
                    patchLineItems(cn.getItems(), raw.getList("items", Document.class));
                    if (cn.getTaxAmount() == null) {
                        BigDecimal cgst = cn.getCgstAmount() == null ? BigDecimal.ZERO : cn.getCgstAmount();
                        BigDecimal sgst = cn.getSgstAmount() == null ? BigDecimal.ZERO : cn.getSgstAmount();
                        BigDecimal igst = cn.getIgstAmount() == null ? BigDecimal.ZERO : cn.getIgstAmount();
                        cn.setTaxAmount(TaxCalculator.scale(cgst.add(sgst).add(igst)));
                    }
                    return;
                }

                if (entity instanceof Invoice inv) {
                    patchLineItems(inv.getItems(), raw.getList("items", Document.class));
                    if (isBlank(inv.getClientName()) && !isBlank(inv.getClientId())) {
                        clientRepository.findById(inv.getClientId())
                                .ifPresent(c -> inv.setClientName(c.getName()));
                    }
                    if (inv.getCgstAmount() == null && inv.getIgstAmount() == null && inv.getItems() != null && !inv.getItems().isEmpty()) {
                        TaxCalculator.TaxSummary tax = TaxCalculator.compute(inv.getItems(), inv.isInterState());
                        inv.setCgstAmount(tax.getCgstAmount());
                        inv.setSgstAmount(tax.getSgstAmount());
                        inv.setIgstAmount(tax.getIgstAmount());
                    }
                    if (inv.getAmountPaid() == null) {
                        if ("PAID".equalsIgnoreCase(inv.getStatus())) {
                            inv.setAmountPaid(inv.getTotal() != null ? inv.getTotal() : BigDecimal.ZERO);
                        } else {
                            inv.setAmountPaid(BigDecimal.ZERO);
                        }
                    }
                }
            }

            private void patchLineItems(List<DocumentLineItem> items, List<Document> rawItems) {
                if (items == null || rawItems == null) return;
                int n = Math.min(items.size(), rawItems.size());
                for (int i = 0; i < n; i++) {
                    DocumentLineItem item = items.get(i);
                    Document r = rawItems.get(i);
                    if (item == null || r == null) continue;
                    if (isBlank(item.getUom()) && r.get("unit") instanceof String u) {
                        item.setUom(u);
                    }
                    if (isBlank(item.getHsnCode()) && r.get("hsn") instanceof String h) {
                        item.setHsnCode(h);
                    }
                    if (item.getTaxRate() == null && r.get("taxPercent") != null) {
                        item.setTaxRate(toBigDecimal(r.get("taxPercent")));
                    }
                }
            }

            private BigDecimal toBigDecimal(Object v) {
                if (v == null) return BigDecimal.ZERO;
                if (v instanceof BigDecimal bd) return TaxCalculator.scale(bd);
                if (v instanceof Number num) return TaxCalculator.scale(BigDecimal.valueOf(num.doubleValue()));
                try {
                    return TaxCalculator.scale(new BigDecimal(String.valueOf(v)));
                } catch (Exception e) {
                    return BigDecimal.ZERO;
                }
            }

            private boolean isBlank(String s) {
                return s == null || s.isBlank();
            }
        };
    }
}
