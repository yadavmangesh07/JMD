package com.jmddecor.billing.creditnote;

import com.jmddecor.billing.document.StudioPdfService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/credit-notes")
@RequiredArgsConstructor
public class CreditNoteController {

    private final CreditNoteService service;
    private final StudioPdfService pdfService;

    @GetMapping
    public List<CreditNote> listAll() {
        return service.listAll();
    }

    @GetMapping("/next-number")
    public Map<String, String> nextNumber() {
        return Map.of("nextNumber", service.previewNextNumber());
    }

    @GetMapping("/{id}")
    public CreditNote getById(@PathVariable String id) {
        return service.getById(id);
    }

    @PostMapping
    public ResponseEntity<CreditNote> create(@RequestBody CreditNote req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(req));
    }

    @PutMapping("/{id}")
    public CreditNote update(@PathVariable String id, @RequestBody CreditNote req) {
        return service.update(id, req);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> pdf(@PathVariable String id) throws Exception {
        CreditNote cn = service.getById(id);
        byte[] bytes = pdfService.renderCreditNote(cn);
        String filename = "CreditNote_" + cn.getCreditNoteNo().replace("/", "-") + ".pdf";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(bytes);
    }
}
