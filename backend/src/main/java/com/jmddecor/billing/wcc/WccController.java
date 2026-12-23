package com.jmddecor.billing.wcc;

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
@RequestMapping("/api/wcc")
@RequiredArgsConstructor
public class WccController {

    private final WccService service;
    private final StudioPdfService pdfService;

    @GetMapping
    public List<WorkCompletionCertificate> listAll() {
        return service.listAll();
    }

    @GetMapping("/next-number")
    public Map<String, String> nextNumber() {
        return Map.of("nextNumber", service.previewNextNumber());
    }

    @GetMapping("/{id}")
    public WorkCompletionCertificate getById(@PathVariable String id) {
        return service.getById(id);
    }

    @PostMapping
    public ResponseEntity<WorkCompletionCertificate> create(@RequestBody WorkCompletionCertificate req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(req));
    }

    @PutMapping("/{id}")
    public WorkCompletionCertificate update(@PathVariable String id, @RequestBody WorkCompletionCertificate req) {
        return service.update(id, req);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> pdf(@PathVariable String id) throws Exception {
        WorkCompletionCertificate wcc = service.getById(id);
        byte[] bytes = pdfService.renderWcc(wcc);
        String filename = "WCC_" + wcc.getRefNo().replace("/", "-") + ".pdf";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(bytes);
    }
}
