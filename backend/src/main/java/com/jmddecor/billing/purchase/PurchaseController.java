package com.jmddecor.billing.purchase;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/purchases")
@RequiredArgsConstructor
public class PurchaseController {

    private final PurchaseService service;

    @GetMapping
    public List<Purchase> listAll() {
        return service.listAll();
    }

    @PostMapping
    public ResponseEntity<Purchase> create(@RequestBody Purchase purchase, Principal principal) {
        String actor = principal != null ? principal.getName() : "SYSTEM";
        return ResponseEntity.status(HttpStatus.CREATED).body(service.save(purchase, actor));
    }

    @PutMapping("/{id}")
    public Purchase update(@PathVariable String id, @RequestBody Purchase purchase, Principal principal) {
        String actor = principal != null ? principal.getName() : "SYSTEM";
        return service.update(id, purchase, actor);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/stats")
    public Map<String, Object> stats(
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year) {
        return service.stats(month, year);
    }
}
