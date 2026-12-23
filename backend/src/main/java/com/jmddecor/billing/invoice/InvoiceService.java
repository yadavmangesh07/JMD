package com.jmddecor.billing.invoice;

import com.jmddecor.billing.client.Client;
import com.jmddecor.billing.client.ClientRepository;
import com.jmddecor.billing.common.CacheEvictionService;
import com.jmddecor.billing.common.DocumentSequenceService;
import com.jmddecor.billing.common.ResourceNotFoundException;
import com.jmddecor.billing.common.TaxCalculator;
import com.jmddecor.billing.company.CompanyProfile;
import com.jmddecor.billing.company.CompanyRepository;
import com.jmddecor.billing.document.DocumentLineItem;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.*;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class InvoiceService {

    public static final String NUMBER_PREFIX = "JMD";

    private final InvoiceRepository repository;
    private final ClientRepository clientRepository;
    private final CompanyRepository companyRepository;
    private final DocumentSequenceService sequenceService;
    private final MongoTemplate mongoTemplate;
    private final CacheEvictionService cacheEviction;

    @Cacheable("invoices")
    public List<Invoice> listAll() {
        return repository.findAllByOrderByCreatedAtDesc();
    }

    public Invoice getById(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found: " + id));
    }

    public String previewNextNumber() {
        return sequenceService.previewNextNumber(NUMBER_PREFIX);
    }

    public Page<Invoice> search(
            String clientId,
            String status,
            String queryText,
            String fromIso,
            String toIso,
            int page,
            int size,
            String sort) {
        Sort s = parseSort(sort);
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.max(size, 1), s);
        Query query = new Query();
        List<Criteria> filters = new ArrayList<>();

        if (clientId != null && !clientId.isBlank() && !"ALL".equalsIgnoreCase(clientId)) {
            filters.add(Criteria.where("clientId").is(clientId));
        }
        if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
            filters.add(Criteria.where("status").is(status.toUpperCase()));
        }
        if (queryText != null && !queryText.isBlank()) {
            String rx = ".*" + java.util.regex.Pattern.quote(queryText.trim()) + ".*";
            filters.add(new Criteria().orOperator(
                    Criteria.where("invoiceNo").regex(rx, "i"),
                    Criteria.where("clientName").regex(rx, "i"),
                    Criteria.where("poNumber").regex(rx, "i")
            ));
        }
        addDateBound(filters, "issuedAt", fromIso, true);
        addDateBound(filters, "issuedAt", toIso, false);

        if (!filters.isEmpty()) {
            query.addCriteria(new Criteria().andOperator(filters.toArray(new Criteria[0])));
        }
        long total = mongoTemplate.count(query, Invoice.class);
        List<Invoice> rows = mongoTemplate.find(query.with(pageable), Invoice.class);
        return new PageImpl<>(rows, pageable, total);
    }

    public Invoice create(Invoice req, String actor) {
        req.setId(null);
        if (req.getInvoiceNo() == null || req.getInvoiceNo().isBlank()) {
            req.setInvoiceNo(sequenceService.nextNumber(NUMBER_PREFIX));
        } else if (repository.existsByInvoiceNo(req.getInvoiceNo().trim())) {
            throw new IllegalArgumentException("Invoice number " + req.getInvoiceNo() + " already exists");
        }
        if (req.getIssuedAt() == null) req.setIssuedAt(Instant.now());
        if (req.getStatus() == null || req.getStatus().isBlank()) req.setStatus("PENDING");
        req.setCreatedBy(actor);
        if (req.getAmountPaid() == null) req.setAmountPaid(BigDecimal.ZERO);

        enrichAndCompute(req);
        syncStatusFromPayment(req);

        Invoice saved = repository.save(req);
        cacheEviction.evict("invoices", "dashboard", "clients");
        return saved;
    }

    public Invoice update(String id, Invoice req) {
        Invoice existing = getById(id);
        if (req.getInvoiceNo() != null && !req.getInvoiceNo().isBlank()
                && !req.getInvoiceNo().equals(existing.getInvoiceNo())) {
            if (repository.existsByInvoiceNo(req.getInvoiceNo().trim())) {
                throw new IllegalArgumentException("Invoice number " + req.getInvoiceNo() + " already exists");
            }
            existing.setInvoiceNo(req.getInvoiceNo().trim());
        }

        // Preserve immutable snapshots & attachments unless explicitly changed
        existing.setIssuedAt(req.getIssuedAt() != null ? req.getIssuedAt() : existing.getIssuedAt());
        existing.setDueDate(req.getDueDate());
        existing.setStatus(req.getStatus() != null ? req.getStatus().toUpperCase() : existing.getStatus());
        existing.setClientId(req.getClientId());
        existing.setClientName(req.getClientName());
        existing.setClientEmail(req.getClientEmail());
        existing.setBillingAddress(req.getBillingAddress());
        existing.setShippingAddress(req.getShippingAddress());
        existing.setClientGst(req.getClientGst());
        existing.setClientState(req.getClientState());
        existing.setClientStateCode(req.getClientStateCode());
        existing.setClientPincode(req.getClientPincode());
        existing.setEwayBillNo(req.getEwayBillNo());
        existing.setTransportMode(req.getTransportMode());
        existing.setChallanNo(req.getChallanNo());
        existing.setChallanDate(req.getChallanDate());
        existing.setPoNumber(req.getPoNumber());
        existing.setPoDate(req.getPoDate());
        existing.setNotes(req.getNotes());
        existing.setItems(req.getItems());
        if (req.getAmountPaid() != null) existing.setAmountPaid(TaxCalculator.scale(req.getAmountPaid()));

        enrichAndCompute(existing);
        syncStatusFromPayment(existing);

        Invoice saved = repository.save(existing);
        cacheEviction.evict("invoices", "dashboard", "clients");
        return saved;
    }

    public Invoice updateEwayBill(String id, String ewayBillNo) {
        Invoice inv = getById(id);
        inv.setEwayBillNo(ewayBillNo != null ? ewayBillNo.trim() : "");
        Invoice saved = repository.save(inv);
        cacheEviction.evict("invoices", "clients");
        return saved;
    }

    public Invoice recordPayment(String id, BigDecimal amountPaid, String status) {
        Invoice inv = getById(id);
        if (amountPaid != null) {
            inv.setAmountPaid(TaxCalculator.scale(amountPaid));
        }
        if (status != null && !status.isBlank()) {
            inv.setStatus(status.toUpperCase());
        }
        syncStatusFromPayment(inv);
        Invoice saved = repository.save(inv);
        cacheEviction.evict("invoices", "dashboard", "clients");
        return saved;
    }

    public void delete(String id) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException("Invoice not found: " + id);
        }
        repository.deleteById(id);
        cacheEviction.evict("invoices", "dashboard", "clients");
    }

    private void enrichAndCompute(Invoice inv) {
        if (inv.getItems() == null || inv.getItems().isEmpty()) {
            throw new IllegalArgumentException("Invoice must contain at least one line item");
        }
        CompanyProfile company = companyRepository.findById(CompanyProfile.SINGLETON_ID).orElse(null);
        String supplierState = company != null
                ? TaxCalculator.resolveStateCode(company.getStateCode(), company.getGstin(), "27")
                : "27";

        if (inv.getClientId() != null && !inv.getClientId().isBlank()) {
            clientRepository.findById(inv.getClientId()).ifPresent(c -> fillMissingSnapshot(inv, c));
        }

        String recipientState = TaxCalculator.resolveStateCode(inv.getClientStateCode(), inv.getClientGst(), supplierState);
        inv.setClientStateCode(recipientState);
        boolean interState = TaxCalculator.isInterState(supplierState, recipientState);

        for (DocumentLineItem item : inv.getItems()) {
            item.setAmount(TaxCalculator.scale(item.getQty().multiply(item.getRate())));
        }

        TaxCalculator.TaxSummary tax = TaxCalculator.compute(inv.getItems(), interState);
        inv.setInterState(tax.isInterState());
        inv.setSubtotal(tax.getSubtotal());
        inv.setCgstAmount(tax.getCgstAmount());
        inv.setSgstAmount(tax.getSgstAmount());
        inv.setIgstAmount(tax.getIgstAmount());
        inv.setTax(tax.getTotalTax());
        inv.setRoundOff(tax.getRoundOff());
        inv.setTotal(tax.getGrandTotal());
    }

    private void syncStatusFromPayment(Invoice inv) {
        BigDecimal paid = inv.getAmountPaid() == null ? BigDecimal.ZERO : inv.getAmountPaid();
        BigDecimal total = inv.getTotal() == null ? BigDecimal.ZERO : inv.getTotal();
        if ("PAID".equalsIgnoreCase(inv.getStatus()) && paid.signum() == 0) {
            inv.setAmountPaid(total);
        } else if (total.signum() > 0 && paid.compareTo(total) >= 0) {
            inv.setStatus("PAID");
        } else if (paid.signum() > 0 && paid.compareTo(total) < 0) {
            inv.setStatus("PARTIAL");
        }
    }

    private void fillMissingSnapshot(Invoice inv, Client c) {
        if (isBlank(inv.getClientName())) inv.setClientName(c.getName());
        if (isBlank(inv.getClientEmail())) inv.setClientEmail(c.getEmail());
        if (isBlank(inv.getBillingAddress())) inv.setBillingAddress(c.getAddress());
        if (isBlank(inv.getShippingAddress())) {
            inv.setShippingAddress(!isBlank(c.getShippingAddress()) ? c.getShippingAddress() : c.getAddress());
        }
        if (isBlank(inv.getClientGst())) inv.setClientGst(c.getGstin());
        if (isBlank(inv.getClientState())) inv.setClientState(c.getState());
        if (isBlank(inv.getClientStateCode())) inv.setClientStateCode(c.getStateCode());
        if (isBlank(inv.getClientPincode())) inv.setClientPincode(c.getPincode());
    }

    private void addDateBound(List<Criteria> filters, String field, String iso, boolean gte) {
        if (iso == null || iso.isBlank()) return;
        try {
            Instant instant = Instant.parse(iso);
            filters.add(gte ? Criteria.where(field).gte(instant) : Criteria.where(field).lte(instant));
        } catch (DateTimeParseException ignored) {}
    }

    private Sort parseSort(String sort) {
        if (sort == null || sort.isBlank()) return Sort.by(Sort.Direction.DESC, "issuedAt");
        String[] parts = sort.split(",");
        Sort.Direction dir = (parts.length > 1 && "asc".equalsIgnoreCase(parts[1])) ? Sort.Direction.ASC : Sort.Direction.DESC;
        return Sort.by(dir, parts[0].trim());
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
