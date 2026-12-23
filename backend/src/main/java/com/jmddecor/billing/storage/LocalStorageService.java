package com.jmddecor.billing.storage;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.PathResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.nio.file.*;
import java.time.Instant;
import java.util.UUID;

@Slf4j
@Service
public class LocalStorageService {

    @Value("${app.storage.upload-dir:uploads}")
    private String uploadDir;

    private Path root;

    @PostConstruct
    public void init() {
        this.root = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(root);
        } catch (IOException e) {
            throw new IllegalStateException("Cannot create upload directory: " + root, e);
        }
    }

    public String store(MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Cannot store an empty file");
        }
        String original = StringUtils.cleanPath(file.getOriginalFilename() == null ? "file" : file.getOriginalFilename());
        String ext = "";
        int dot = original.lastIndexOf('.');
        if (dot >= 0) {
            String rawExt = original.substring(dot);
            if (rawExt.matches("\\.[A-Za-z0-9]{1,10}")) {
                ext = rawExt;
            }
        }
        String stored = Instant.now().toEpochMilli() + "-" + UUID.randomUUID() + ext;
        Path target = resolveSafe(stored);
        Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        return stored;
    }

    public Resource loadAsResource(String filename) throws IOException {
        Path file = resolveSafe(filename);
        Resource res = new PathResource(file);
        if (!res.exists() || !res.isReadable()) {
            throw new IOException("File not found: " + filename);
        }
        return res;
    }

    public Path resolveSafe(String filename) {
        if (filename == null || filename.isBlank() || filename.contains("..")) {
            throw new IllegalArgumentException("Invalid file path");
        }
        Path resolved = root.resolve(filename).normalize();
        if (!resolved.startsWith(root)) {
            throw new IllegalArgumentException("Access outside storage root denied");
        }
        return resolved;
    }
}
