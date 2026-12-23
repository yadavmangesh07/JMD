package com.jmddecor.billing.document;

import com.jmddecor.billing.challan.Challan;
import com.jmddecor.billing.challan.ChallanRepository;
import com.jmddecor.billing.challan.ChallanService;
import com.jmddecor.billing.common.CacheEvictionService;
import com.jmddecor.billing.common.TaxCalculator;
import com.jmddecor.billing.creditnote.CreditNote;
import com.jmddecor.billing.creditnote.CreditNoteService;
import com.jmddecor.billing.estimate.Estimate;
import com.jmddecor.billing.estimate.EstimateRepository;
import com.jmddecor.billing.estimate.EstimateService;
import com.jmddecor.billing.invoice.Invoice;
import com.jmddecor.billing.invoice.InvoiceRepository;
import com.jmddecor.billing.invoice.InvoiceService;
import com.jmddecor.billing.wcc.WccService;
import com.jmddecor.billing.wcc.WorkCompletionCertificate;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * One-click Document Lifecycle Conversion Engine:
 *   Estimate -> Challan
 *   Estimate -> Invoice
 *   Challan  -> Invoice
 *   Challan  -> WCC
 *   Invoice  -> Credit Note
 *   Invoice  -> WCC
 * Every generated document keeps immutable snapshot data + provenance DocumentRef links.
 */
@Service
@RequiredArgsConstructor
public class DocumentConversionService {

    private final EstimateService estimateService;
    private final EstimateRepository estimateRepository;
    private final ChallanService challanService;
    private final ChallanRepository challanRepository;
    private final InvoiceService invoiceService;
    private final InvoiceRepository invoiceRepository;
    private final CreditNoteService creditNoteService;
    private final WccService wccService;
    private final CacheEvictionService cacheEviction;

    public Challan estimateToChallan(String estimateId) {
        Estimate est = estimateService.getById(estimateId);
        List<DocumentLineItem> items = copyItems(est.getItems());

        Challan challan = Challan.builder()
                .challanDate(Instant.now())
                .orderDate(est.getEstimateDate())
                .clientId(est.getClientId())
                .clientName(est.getClientName())
                .clientAddress(est.getShippingAddress() != null && !est.getShippingAddress().isBlank()
                        ? est.getShippingAddress() : est.getBillingAddress())
                .clientGst(est.getClientGst())
                .clientState(est.getClientState())
                .clientStateCode(est.getClientStateCode())
                .contactPerson(est.getAttention() != null ? est.getAttention() : est.getSubject())
                .notes(est.getSubject())
                .items(items)
                .status("DISPATCHED")
                .sourceRef(ref("ESTIMATE", est.getId(), est.getEstimateNo()))
                .build();

        Challan saved = challanService.create(challan);
        appendLink(est.getConvertedTo(), ref("CHALLAN", saved.getId(), saved.getChallanNo()));
        if ("DRAFT".equalsIgnoreCase(est.getStatus()) || "SENT".equalsIgnoreCase(est.getStatus())) {
            est.setStatus("APPROVED");
        }
        estimateRepository.save(est);
        cacheEviction.evictAllBusiness();
        return saved;
    }

    public Invoice estimateToInvoice(String estimateId, String actor) {
        Estimate est = estimateService.getById(estimateId);
        Invoice inv = Invoice.builder()
                .issuedAt(Instant.now())
                .clientId(est.getClientId())
                .clientName(est.getClientName())
                .billingAddress(est.getBillingAddress())
                .shippingAddress(est.getShippingAddress() != null && !est.getShippingAddress().isBlank()
                        ? est.getShippingAddress() : est.getBillingAddress())
                .clientGst(est.getClientGst())
                .clientState(est.getClientState())
                .clientStateCode(est.getClientStateCode())
                .notes(est.getSubject())
                .items(copyItems(est.getItems()))
                .status("PENDING")
                .sourceRef(ref("ESTIMATE", est.getId(), est.getEstimateNo()))
                .build();

        Invoice saved = invoiceService.create(inv, actor);
        appendLink(est.getConvertedTo(), ref("INVOICE", saved.getId(), saved.getInvoiceNo()));
        est.setStatus("CONVERTED");
        estimateRepository.save(est);
        cacheEviction.evictAllBusiness();
        return saved;
    }

    public Invoice challanToInvoice(String challanId, String actor) {
        Challan ch = challanService.getById(challanId);
        List<DocumentLineItem> items = copyItems(ch.getItems());
        items.forEach(i -> {
            if (i.getRate() == null) i.setRate(BigDecimal.ZERO);
            if (i.getTaxRate() == null) i.setTaxRate(new BigDecimal("18"));
            if (i.getUom() == null || i.getUom().isBlank()) i.setUom("NOS");
        });

        Invoice inv = Invoice.builder()
                .issuedAt(Instant.now())
                .challanNo(ch.getChallanNo())
                .challanDate(ch.getChallanDate())
                .poNumber(ch.getOrderNo())
                .poDate(ch.getOrderDate())
                .transportMode(ch.getTransportMode() != null ? ch.getTransportMode() : "Road")
                .clientId(ch.getClientId())
                .clientName(ch.getClientName())
                .billingAddress(ch.getClientAddress())
                .shippingAddress(ch.getClientAddress())
                .clientGst(ch.getClientGst())
                .clientState(ch.getClientState())
                .clientStateCode(ch.getClientStateCode())
                .notes(ch.getNotes())
                .items(items)
                .status("DRAFT")
                .sourceRef(ref("CHALLAN", ch.getId(), ch.getChallanNo()))
                .build();

        Invoice saved = invoiceService.create(inv, actor);
        appendLink(ch.getConvertedTo(), ref("INVOICE", saved.getId(), saved.getInvoiceNo()));
        ch.setStatus("INVOICED");
        challanRepository.save(ch);
        cacheEviction.evictAllBusiness();
        return saved;
    }

    public WorkCompletionCertificate challanToWcc(String challanId) {
        Challan ch = challanService.getById(challanId);
        WorkCompletionCertificate wcc = WorkCompletionCertificate.builder()
                .certificateDate(Instant.now())
                .storeName(ch.getClientName())
                .projectLocation(ch.getClientAddress())
                .poNo(ch.getOrderNo())
                .poDate(ch.getOrderDate())
                .gstin(ch.getClientGst())
                .clientId(ch.getClientId())
                .clientName(ch.getClientName())
                .items(toWccItems(ch.getItems()))
                .sourceRef(ref("CHALLAN", ch.getId(), ch.getChallanNo()))
                .build();

        WorkCompletionCertificate saved = wccService.create(wcc);
        appendLink(ch.getConvertedTo(), ref("WCC", saved.getId(), saved.getRefNo()));
        challanRepository.save(ch);
        cacheEviction.evictAllBusiness();
        return saved;
    }

    public CreditNote invoiceToCreditNote(String invoiceId) {
        Invoice inv = invoiceService.getById(invoiceId);
        CreditNote cn = CreditNote.builder()
                .creditNoteDate(Instant.now())
                .billReferenceNo(inv.getInvoiceNo())
                .billReferenceDate(inv.getIssuedAt())
                .poNumber(inv.getPoNumber())
                .poDate(inv.getPoDate())
                .transportMode(inv.getTransportMode() != null ? inv.getTransportMode() : "Road")
                .ewayBillNo(inv.getEwayBillNo())
                .clientId(inv.getClientId())
                .clientName(inv.getClientName())
                .billingAddress(inv.getBillingAddress())
                .shippingAddress(inv.getShippingAddress())
                .clientGst(inv.getClientGst())
                .clientState(inv.getClientState())
                .clientStateCode(inv.getClientStateCode())
                .items(copyItems(inv.getItems()))
                .reason("Against Invoice " + inv.getInvoiceNo())
                .status("DRAFT")
                .sourceRef(ref("INVOICE", inv.getId(), inv.getInvoiceNo()))
                .build();

        CreditNote saved = creditNoteService.create(cn);
        appendLink(inv.getConvertedTo(), ref("CREDIT_NOTE", saved.getId(), saved.getCreditNoteNo()));
        invoiceRepository.save(inv);
        cacheEviction.evictAllBusiness();
        return saved;
    }

    public WorkCompletionCertificate invoiceToWcc(String invoiceId) {
        Invoice inv = invoiceService.getById(invoiceId);
        WorkCompletionCertificate wcc = WorkCompletionCertificate.builder()
                .certificateDate(Instant.now())
                .storeName(inv.getClientName())
                .projectLocation(inv.getShippingAddress() != null && !inv.getShippingAddress().isBlank()
                        ? inv.getShippingAddress() : inv.getBillingAddress())
                .poNo(inv.getPoNumber())
                .poDate(inv.getPoDate())
                .gstin(inv.getClientGst())
                .clientId(inv.getClientId())
                .clientName(inv.getClientName())
                .items(toWccItems(inv.getItems()))
                .sourceRef(ref("INVOICE", inv.getId(), inv.getInvoiceNo()))
                .build();

        WorkCompletionCertificate saved = wccService.create(wcc);
        appendLink(inv.getConvertedTo(), ref("WCC", saved.getId(), saved.getRefNo()));
        invoiceRepository.save(inv);
        cacheEviction.evictAllBusiness();
        return saved;
    }

    private List<DocumentLineItem> copyItems(List<DocumentLineItem> src) {
        List<DocumentLineItem> out = new ArrayList<>();
        if (src == null) return out;
        for (DocumentLineItem i : src) {
            out.add(DocumentLineItem.builder()
                    .description(i.getDescription())
                    .hsnCode(i.getHsnCode())
                    .uom(i.getUom())
                    .size(i.getSize())
                    .qty(i.getQty() == null ? BigDecimal.ONE : i.getQty())
                    .rate(i.getRate() == null ? BigDecimal.ZERO : i.getRate())
                    .taxRate(i.getTaxRate() == null ? new BigDecimal("18") : i.getTaxRate())
                    .build());
        }
        return out;
    }

    private List<WorkCompletionCertificate.WccItem> toWccItems(List<DocumentLineItem> src) {
        List<WorkCompletionCertificate.WccItem> out = new ArrayList<>();
        if (src == null) return out;
        AtomicInteger sr = new AtomicInteger(1);
        for (DocumentLineItem i : src) {
            String qtyText = TaxCalculator.scaleQty(i.getQty()).toPlainString()
                    + (i.getUom() != null && !i.getUom().isBlank() ? " " + i.getUom() : "");
            out.add(WorkCompletionCertificate.WccItem.builder()
                    .srNo(String.valueOf(sr.getAndIncrement()))
                    .activity(i.getDescription())
                    .qty(qtyText)
                    .build());
        }
        return out;
    }

    private DocumentRef ref(String type, String id, String docNo) {
        return DocumentRef.builder()
                .type(type)
                .id(id)
                .docNo(docNo)
                .linkedAt(Instant.now())
                .build();
    }

    private void appendLink(List<DocumentRef> list, DocumentRef ref) {
        if (list != null) list.add(ref);
    }
}
