package com.jmddecor.billing.project;

import com.jmddecor.billing.common.CacheEvictionService;
import com.jmddecor.billing.common.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/projects")
@RequiredArgsConstructor
public class ProjectController {

    private final ProjectRepository repository;
    private final CacheEvictionService cacheEviction;

    @GetMapping("/client/{clientId}")
    public List<Project> listByClient(@PathVariable String clientId) {
        return repository.findByClientIdOrderByCreatedAtDesc(clientId);
    }

    @PostMapping
    public ResponseEntity<Project> create(@RequestBody Project project) {
        project.setId(null);
        if (project.getStatus() == null || project.getStatus().isBlank()) project.setStatus("ONGOING");
        Project saved = repository.save(project);
        cacheEviction.evict("clients");
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PostMapping("/{projectId}/documents")
    public Project addDocument(@PathVariable String projectId, @RequestBody Project.ProjectDocument doc) {
        Project project = repository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + projectId));
        doc.setFileId(UUID.randomUUID().toString());
        doc.setUploadedAt(Instant.now());
        project.getDocuments().add(doc);
        Project saved = repository.save(project);
        cacheEviction.evict("clients");
        return saved;
    }

    @DeleteMapping("/{projectId}/documents/{fileId}")
    public Project removeDocument(@PathVariable String projectId, @PathVariable String fileId) {
        Project project = repository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + projectId));
        project.getDocuments().removeIf(d -> fileId.equals(d.getFileId()));
        Project saved = repository.save(project);
        cacheEviction.evict("clients");
        return saved;
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException("Project not found: " + id);
        }
        repository.deleteById(id);
        cacheEviction.evict("clients");
        return ResponseEntity.noContent().build();
    }
}
