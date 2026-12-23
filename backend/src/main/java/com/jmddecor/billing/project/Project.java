package com.jmddecor.billing.project;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "projects")
public class Project {
    @Id
    private String id;

    private String clientId;
    private String title;
    private String description;
    private String status; // ONGOING | COMPLETED | ARCHIVED

    @Builder.Default
    private List<ProjectDocument> documents = new ArrayList<>();

    @CreatedDate
    private Instant createdAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProjectDocument {
        private String fileId;
        private String name;
        private String url;
        private String type;
        private Instant uploadedAt;
    }
}
