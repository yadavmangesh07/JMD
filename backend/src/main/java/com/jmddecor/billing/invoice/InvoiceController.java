package com.jmddecor.billing.invoice;

import com.jmddecor.billing.document.StudioPdfService;
import com.jmddecor.billing.storage.LocalStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.security.Principal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/invoices")
@RequiredArgsConstructor
public class InvoiceController {

    private final InvoiceService service;
    private final InvoiceRepository repository;
    private final StudioPdfService pdfService;
    private final EwayBillService ewayBillService;
    private final InvoiceEmailService emailService;
    private final LocalStorageService storageService;

    @GetMapping
    public List<Invoice> listAll() {
        return service.listAll();
    }

    @GetMapping("/next-number")
    public Map<String, String> nextNumber() {
        return Map.of("nextNumber", service.previewNextNumber());
    }

    @GetMapping("/search")
    public Page<Invoice> search(
            @RequestParam(required = false) String clientId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort) {
        return service.search(clientId, status, q, from, to, page, size, sort);
    }

    @GetMapping("/{id}")
    public Invoice getById(@PathVariable String id) {
        return service.getById(id);
    }

    @PostMapping
    public ResponseEntity<Invoice> create(@RequestBody Invoice req, Principal principal) {
        String actor = principal != null ? principal.getName() : "SYSTEM";
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(req, actor));
    }

    @PutMapping("/{id}")
    public Invoice update(@PathVariable String id, @RequestBody Invoice req) {
        return service.update(id, req);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> pdf(@PathVariable String id) throws Exception {
        Invoice inv = service.getById(id);
        byte[] bytes = pdfService.renderInvoice(inv);
        String filename = "Invoice_" + inv.getInvoiceNo().replace("/", "-") + ".pdf";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(bytes);
    }

    @GetMapping("/{id}/eway-json")
    public ResponseEntity<byte[]> ewayJson(@PathVariable String id) throws Exception {
        Invoice inv = service.getById(id);
        byte[] json = ewayBillService.generateJson(id);
        String filename = "ewaybill_" + inv.getInvoiceNo().replace("/", "-") + ".json";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.APPLICATION_JSON)
                .body(json);
    }

    @PatchMapping("/{id}/eway-bill")
    public Invoice updateEwayBill(@PathVariable String id, @RequestBody Map<String, String> payload) {
        return service.updateEwayBill(id, payload.get("ewayBillNo"));
    }

    @PatchMapping("/{id}/payment")
    public Invoice recordPayment(@PathVariable String id, @RequestBody Map<String, Object> payload) {
        BigDecimal amount = null;
        if (payload.get("amountPaid") != null) {
            amount = new BigDecimal(String.valueOf(payload.get("amountPaid")));
        }
        String status = payload.get("status") != null ? String.valueOf(payload.get("status")) : null;
        return service.recordPayment(id, amount, status);
    }

    @PostMapping("/{id}/email")
    public ResponseEntity<Map<String, String>> sendEmail(
            @PathVariable String id,
            @RequestParam("toEmail") String toEmail,
            @RequestParam(value = "message", required = false) String message,
            @RequestParam(value = "files", required = false) List<MultipartFile> files) throws Exception {
        emailService.sendInvoice(id, toEmail, message, files);
        return ResponseEntity.ok(Map.of("message", "Email dispatched to " + toEmail));
    }

    @PostMapping("/{id}/attachments")
    public List<Invoice.Attachment> uploadAttachments(
            @PathVariable String id,
            @RequestParam("files") MultipartFile[] files) throws Exception {
        Invoice inv = service.getById(id);
        for (MultipartFile file : files) {
            String stored = storageService.store(file);
            inv.getAttachments().add(Invoice.Attachment.builder()
                    .filename(stored)
                    .originalName(file.getOriginalFilename())
                    .url("/files/" + stored)
                    .contentType(file.getContentType())
                    .size(file.getSize())
                    .uploadedAt(Instant.now())
                    .build());
        }
        return repository.save(inv).getAttachments();
    }

    @GetMapping("/{id}/attachments")
    public List<Invoice.Attachment> listAttachments(@PathVariable String id) {
        return service.getById(id).getAttachments();
    }
}
