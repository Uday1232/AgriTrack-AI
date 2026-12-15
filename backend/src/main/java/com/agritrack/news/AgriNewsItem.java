package com.agritrack.news;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "agri_news_items")
public class AgriNewsItem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "title_en", nullable = false, length = 300)
    private String titleEn;

    @Column(name = "title_mr", length = 300)
    private String titleMr;

    @Column(name = "summary_en", nullable = false, columnDefinition = "TEXT")
    private String summaryEn;

    @Column(name = "summary_mr", columnDefinition = "TEXT")
    private String summaryMr;

    @Column(name = "content_en", columnDefinition = "TEXT")
    private String contentEn;

    @Column(name = "content_mr", columnDefinition = "TEXT")
    private String contentMr;

    @Column(name = "key_takeaways_en", columnDefinition = "TEXT")
    private String keyTakeawaysEn;

    @Column(name = "key_takeaways_mr", columnDefinition = "TEXT")
    private String keyTakeawaysMr;

    @Column(name = "read_time_minutes", nullable = false)
    private int readTimeMinutes = 2;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private AgriNewsCategory category;

    @Enumerated(EnumType.STRING)
    @Column(name = "target_role", nullable = false, length = 20)
    private AgriNewsTargetRole targetRole;

    @Column(name = "source_name", nullable = false, length = 120)
    private String sourceName;

    @Column(name = "external_url", length = 500)
    private String externalUrl;

    @Column(name = "author_user_id")
    private UUID authorUserId;

    @Column(name = "is_expert_advisory", nullable = false)
    private boolean expertAdvisory;

    @Column(name = "published_at", nullable = false)
    private Instant publishedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        if (this.publishedAt == null) {
            this.publishedAt = now;
        }
        if (this.readTimeMinutes < 1) {
            this.readTimeMinutes = 1;
        }
    }

    public UUID getId() {
        return id;
    }

    public String getTitleEn() {
        return titleEn;
    }

    public void setTitleEn(String titleEn) {
        this.titleEn = titleEn;
    }

    public String getTitleMr() {
        return titleMr;
    }

    public void setTitleMr(String titleMr) {
        this.titleMr = titleMr;
    }

    public String getSummaryEn() {
        return summaryEn;
    }

    public void setSummaryEn(String summaryEn) {
        this.summaryEn = summaryEn;
    }

    public String getSummaryMr() {
        return summaryMr;
    }

    public void setSummaryMr(String summaryMr) {
        this.summaryMr = summaryMr;
    }

    public String getContentEn() {
        return contentEn;
    }

    public void setContentEn(String contentEn) {
        this.contentEn = contentEn;
    }

    public String getContentMr() {
        return contentMr;
    }

    public void setContentMr(String contentMr) {
        this.contentMr = contentMr;
    }

    public String getKeyTakeawaysEn() {
        return keyTakeawaysEn;
    }

    public void setKeyTakeawaysEn(String keyTakeawaysEn) {
        this.keyTakeawaysEn = keyTakeawaysEn;
    }

    public String getKeyTakeawaysMr() {
        return keyTakeawaysMr;
    }

    public void setKeyTakeawaysMr(String keyTakeawaysMr) {
        this.keyTakeawaysMr = keyTakeawaysMr;
    }

    public int getReadTimeMinutes() {
        return readTimeMinutes;
    }

    public void setReadTimeMinutes(int readTimeMinutes) {
        this.readTimeMinutes = Math.max(1, readTimeMinutes);
    }

    public AgriNewsCategory getCategory() {
        return category;
    }

    public void setCategory(AgriNewsCategory category) {
        this.category = category;
    }

    public AgriNewsTargetRole getTargetRole() {
        return targetRole;
    }

    public void setTargetRole(AgriNewsTargetRole targetRole) {
        this.targetRole = targetRole;
    }

    public String getSourceName() {
        return sourceName;
    }

    public void setSourceName(String sourceName) {
        this.sourceName = sourceName;
    }

    public String getExternalUrl() {
        return externalUrl;
    }

    public void setExternalUrl(String externalUrl) {
        this.externalUrl = externalUrl;
    }

    public UUID getAuthorUserId() {
        return authorUserId;
    }

    public void setAuthorUserId(UUID authorUserId) {
        this.authorUserId = authorUserId;
    }

    public boolean isExpertAdvisory() {
        return expertAdvisory;
    }

    public void setExpertAdvisory(boolean expertAdvisory) {
        this.expertAdvisory = expertAdvisory;
    }

    public Instant getPublishedAt() {
        return publishedAt;
    }

    public void setPublishedAt(Instant publishedAt) {
        this.publishedAt = publishedAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
