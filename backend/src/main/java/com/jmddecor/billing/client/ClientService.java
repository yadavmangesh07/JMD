package com.jmddecor.billing.client;

import com.jmddecor.billing.challan.Challan;
import com.jmddecor.billing.challan.ChallanRepository;
import com.jmddecor.billing.common.CacheEvictionService;
import com.jmddecor.billing.common.ResourceNotFoundException;
import com.jmddecor.billing.common.TaxCalculator;
import com.jmddecor.billing.creditnote.CreditNote;
import com.jmddecor.billing.creditnote.CreditNoteRepository;
import com.jmddecor.billing.estimate.Estimate;
import com.jmddecor.billing.estimate.EstimateRepository;
import com.jmddecor.billing.invoice.Invoice;
import com.jmddecor.billing.invoice.InvoiceRepository;
import com.jmddecor.billing.project.Project;
import com.jmddecor.billing.project.ProjectRepository;
import com.jmddecor.billing.wcc.WccRepository;
import com.jmddecor.billing.wcc.WorkCompletionCertificate;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.*;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class ClientService {

    private final ClientRepository clientRepository;
    private final InvoiceRepository invoiceRepository;
    private final EstimateRepository estimateRepository;
    private final ChallanRepository challanRepository;
    private final CreditNoteRepository creditNoteRepository;
    private final WccRepository wccRepository;
    private final ProjectRepository projectRepository;
    private final MongoTemplate mongoTemplate;
    private final CacheEvictionService cacheEviction;

    @Cacheable("clients")
    public List<Client> listAll() {
        return clientRepository.findAll(Sort.by(Sort.Direction.ASC, "name"));
    }

    public Page<Client> search(String q, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.max(size, 1), Sort.by(Sort.Direction.DESC, "createdAt"));
        Query query = new Query();
        if (q != null && !q.isBlank()) {
            String safe = ".*" + Pattern.quote(q.trim()) + ".*";
            query.addCriteria(new Criteria().orOperator(
                    Criteria.where("name").regex(safe, "i"),
                    Criteria.where("email").regex(safe, "i"),
                    Criteria.where("gstin").regex(safe, "i"),
                    Criteria.where("phone").regex(safe, "i")
            ));
        }
        long total = mongoTemplate.count(query, Client.class);
        List<Client> rows = mongoTemplate.find(query.with(pageable), Client.class);
        return new PageImpl<>(rows, pageable, total);
    }

    public Client getById(String id) {
        return clientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Client not found: " + id));
    }

    public Client create(Client client) {
        client.setId(null);
        client.setStateCode(TaxCalculator.resolveStateCode(client.getStateCode(), client.getGstin(), "27"));
        Client saved = clientRepository.save(client);
        cacheEviction.evictDashboardAndClients();
        return saved;
    }

    public Client update(String id, Client req) {
        Client existing = getById(id);
        existing.setName(req.getName());
        existing.setEmail(req.getEmail());
        existing.setPhone(req.getPhone());
        existing.setAddress(req.getAddress());
        existing.setShippingAddress(req.getShippingAddress());
        existing.setNotes(req.getNotes());
        existing.setPincode(req.getPincode());
        existing.setGstin(req.getGstin());
        existing.setState(req.getState());
        existing.setStateCode(TaxCalculator.resolveStateCode(req.getStateCode(), req.getGstin(), "27"));
        Client saved = clientRepository.save(existing);
        cacheEviction.evictDashboardAndClients();
        return saved;
    }

    public void delete(String id) {
        if (!clientRepository.existsById(id)) {
            throw new ResourceNotFoundException("Client not found: " + id);
        }
        clientRepository.deleteById(id);
        cacheEviction.evictDashboardAndClients();
    }

    @Cacheable(value = "clients", key = "'profile-' + #clientId")
    public Map<String, Object> getProfile(String clientId) {
        Client client = getById(clientId);

        var invFuture = CompletableFuture.supplyAsync(() -> invoiceRepository.findByClientIdOrderByIssuedAtDesc(clientId));
        var estFuture = CompletableFuture.supplyAsync(() -> estimateRepository.findByClientIdOrderByCreatedAtDesc(clientId));
        var chlFuture = CompletableFuture.supplyAsync(() -> challanRepository.findByClientIdOrderByCreatedAtDesc(clientId));
        var cnFuture = CompletableFuture.supplyAsync(() -> creditNoteRepository.findByClientIdOrderByCreatedAtDesc(clientId));
        var projFuture = CompletableFuture.supplyAsync(() -> projectRepository.findByClientIdOrderByCreatedAtDesc(clientId));
        var wccFuture = CompletableFuture.supplyAsync(() -> {
            List<WorkCompletionCertificate> list = wccRepository.findByClientIdOrderByCreatedAtDesc(clientId);
            return list.isEmpty() ? wccRepository.findByStoreNameIgnoreCase(client.getName()) : list;
        });

        CompletableFuture.allOf(invFuture, estFuture, chlFuture, cnFuture, wccFuture, projFuture).join();

        List<Invoice> invoices = invFuture.join();
        List<Estimate> estimates = estFuture.join();
        List<Challan> challans = chlFuture.join();
        List<CreditNote> creditNotes = cnFuture.join();
        List<WorkCompletionCertificate> wccs = wccFuture.join();
        List<Project> projects = projFuture.join();

        BigDecimal totalBilled = invoices.stream()
                .map(i -> i.getTotal() == null ? BigDecimal.ZERO : i.getTotal())
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalCredits = creditNotes.stream()
                .map(c -> c.getTotalAmount() == null ? BigDecimal.ZERO : c.getTotalAmount())
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal pendingAmount = invoices.stream()
                .filter(i -> i.getStatus() != null && List.of("PENDING", "UNPAID", "PARTIAL").contains(i.getStatus().toUpperCase()))
                .map(i -> {
                    BigDecimal t = i.getTotal() == null ? BigDecimal.ZERO : i.getTotal();
                    BigDecimal p = i.getAmountPaid() == null ? BigDecimal.ZERO : i.getAmountPaid();
                    return t.subtract(p).max(BigDecimal.ZERO);
                })
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalBilled", TaxCalculator.scale(totalBilled));
        stats.put("totalCredits", TaxCalculator.scale(totalCredits));
        stats.put("netBilled", TaxCalculator.scale(totalBilled.subtract(totalCredits)));
        stats.put("pendingAmount", TaxCalculator.scale(pendingAmount));
        stats.put("invoiceCount", invoices.size());
        stats.put("estimateCount", estimates.size());
        stats.put("challanCount", challans.size());
        stats.put("creditNoteCount", creditNotes.size());
        stats.put("wccCount", wccs.size());
        stats.put("projectCount", projects.size());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("client", client);
        response.put("stats", stats);
        response.put("invoices", invoices);
        response.put("estimates", estimates);
        response.put("challans", challans);
        response.put("creditNotes", creditNotes);
        response.put("certificates", wccs);
        response.put("projects", projects);
        return response;
    }
}
