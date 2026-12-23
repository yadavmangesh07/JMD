package com.jmddecor.billing.estimate;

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
@RequestMapping("/api/estimates")
@RequiredArgsConstructor
public class EstimateController {

    private final EstimateService service;
    private final StudioPdfService pdfService;

    @GetMapping
    public List<Estimate> listAll() {
        return service.listAll();
    }

    @GetMapping("/next-number")
    public Map<String, String> nextNumber() {
        return Map.of("nextNumber", service.previewNextNumber());
    }

    @GetMapping("/{id}")
    public Estimate getById(@PathVariable String id) {
        return service.getById(id);
    }

    @PostMapping
    public ResponseEntity<Estimate> create(@RequestBody Estimate req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(req));
    }

    @PutMapping("/{id}")
    public Estimate update(@PathVariable String id, @RequestBody Estimate req) {
        return service.update(id, req);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> pdf(@PathVariable String id) throws Exception {
        Estimate est = service.getById(id);
        byte[] bytes = pdfService.renderEstimate(est);
        String filename = "Estimate_" + est.getEstimateNo().replace("/", "-") + ".pdf";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(bytes);
    }
}
