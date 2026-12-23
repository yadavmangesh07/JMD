package com.jmddecor.billing.creditnote;

import com.jmddecor.billing.client.Client;
import com.jmddecor.billing.client.ClientRepository;
import com.jmddecor.billing.common.*;
import com.jmddecor.billing.company.CompanyProfile;
import com.jmddecor.billing.company.CompanyRepository;
import com.jmddecor.billing.document.DocumentLineItem;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CreditNoteService {

    public static final String NUMBER_PREFIX = "CN";

    private final CreditNoteRepository repository;
    private final ClientRepository clientRepository;
    private final CompanyRepository companyRepository;
    private final DocumentSequenceService sequenceService;
    private final CacheEvictionService cacheEviction;

    @Cacheable("credit_notes")
    public List<CreditNote> listAll() {
        return repository.findAllByOrderByCreatedAtDesc();
    }

    public CreditNote getById(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Credit Note not found: " + id));
    }

    public String previewNextNumber() {
        return sequenceService.previewNextNumber(NUMBER_PREFIX);
    }

    public CreditNote create(CreditNote req) {
        req.setId(null);
        if (req.getCreditNoteNo() == null || req.getCreditNoteNo().isBlank()) {
            req.setCreditNoteNo(sequenceService.nextNumber(NUMBER_PREFIX));
        } else if (repository.existsByCreditNoteNo(req.getCreditNoteNo().trim())) {
            throw new IllegalArgumentException("Credit Note number " + req.getCreditNoteNo() + " already exists");
        }
        if (req.getCreditNoteDate() == null) req.setCreditNoteDate(Instant.now());
        if (req.getStatus() == null || req.getStatus().isBlank()) req.setStatus("ISSUED");

        enrichAndCompute(req);
        CreditNote saved = repository.save(req);
        cacheEviction.evict("credit_notes", "dashboard", "clients");
        return saved;
    }

    public CreditNote update(String id, CreditNote req) {
        CreditNote existing = getById(id);
        if (req.getCreditNoteNo() != null && !req.getCreditNoteNo().isBlank()
                && !req.getCreditNoteNo().equals(existing.getCreditNoteNo())) {
            if (repository.existsByCreditNoteNo(req.getCreditNoteNo().trim())) {
                throw new IllegalArgumentException("Credit Note number " + req.getCreditNoteNo() + " already exists");
            }
            existing.setCreditNoteNo(req.getCreditNoteNo().trim());
        }

        existing.setCreditNoteDate(req.getCreditNoteDate() != null ? req.getCreditNoteDate() : existing.getCreditNoteDate());
        existing.setStatus(req.getStatus() != null ? req.getStatus().toUpperCase() : existing.getStatus());
        existing.setReason(req.getReason());
        existing.setBillReferenceNo(req.getBillReferenceNo());
        existing.setBillReferenceDate(req.getBillReferenceDate());
        existing.setPoNumber(req.getPoNumber());
        existing.setPoDate(req.getPoDate());
        existing.setTransportMode(req.getTransportMode());
        existing.setEwayBillNo(req.getEwayBillNo());
        existing.setScnNo(req.getScnNo());
        existing.setClientId(req.getClientId());
        existing.setClientName(req.getClientName());
        existing.setBillingAddress(req.getBillingAddress());
        existing.setShippingAddress(req.getShippingAddress());
        existing.setClientGst(req.getClientGst());
        existing.setClientState(req.getClientState());
        existing.setClientStateCode(req.getClientStateCode());
        existing.setItems(req.getItems());

        enrichAndCompute(existing);
        CreditNote saved = repository.save(existing);
        cacheEviction.evict("credit_notes", "dashboard", "clients");
        return saved;
    }

    public void delete(String id) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException("Credit Note not found: " + id);
        }
        repository.deleteById(id);
        cacheEviction.evict("credit_notes", "dashboard", "clients");
    }

    private void enrichAndCompute(CreditNote cn) {
        if (cn.getItems() == null || cn.getItems().isEmpty()) {
            throw new IllegalArgumentException("Credit Note must contain at least one item");
        }
        CompanyProfile company = companyRepository.findById(CompanyProfile.SINGLETON_ID).orElse(null);
        String supplierState = company != null
                ? TaxCalculator.resolveStateCode(company.getStateCode(), company.getGstin(), "27")
                : "27";

        if ((cn.getClientName() == null || cn.getClientName().isBlank()) && cn.getClientId() != null) {
            clientRepository.findById(cn.getClientId()).ifPresent(c -> fillMissing(cn, c));
        }

        String recipientState = TaxCalculator.resolveStateCode(cn.getClientStateCode(), cn.getClientGst(), supplierState);
        cn.setClientStateCode(recipientState);
        boolean interState = TaxCalculator.isInterState(supplierState, recipientState);

        for (DocumentLineItem item : cn.getItems()) {
            item.setAmount(TaxCalculator.scale(item.getQty().multiply(item.getRate())));
        }

        TaxCalculator.TaxSummary tax = TaxCalculator.compute(cn.getItems(), interState);
        cn.setInterState(tax.isInterState());
        cn.setSubtotal(tax.getSubtotal());
        cn.setCgstAmount(tax.getCgstAmount());
        cn.setSgstAmount(tax.getSgstAmount());
        cn.setIgstAmount(tax.getIgstAmount());
        cn.setTaxAmount(tax.getTotalTax());
        cn.setRoundOff(tax.getRoundOff());
        cn.setTotalAmount(tax.getGrandTotal());
        cn.setRupeesInWords(IndianNumberWords.toWords(tax.getGrandTotal()));
    }

    private void fillMissing(CreditNote cn, Client c) {
        if (cn.getClientName() == null || cn.getClientName().isBlank()) cn.setClientName(c.getName());
        if (cn.getBillingAddress() == null || cn.getBillingAddress().isBlank()) cn.setBillingAddress(c.getAddress());
        if (cn.getShippingAddress() == null || cn.getShippingAddress().isBlank()) {
            cn.setShippingAddress(c.getShippingAddress() != null ? c.getShippingAddress() : c.getAddress());
        }
        if (cn.getClientGst() == null || cn.getClientGst().isBlank()) cn.setClientGst(c.getGstin());
        if (cn.getClientState() == null || cn.getClientState().isBlank()) cn.setClientState(c.getState());
        if (cn.getClientStateCode() == null || cn.getClientStateCode().isBlank()) cn.setClientStateCode(c.getStateCode());
    }
}
