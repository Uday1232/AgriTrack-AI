package com.agritrack.news;

import com.agritrack.auth.User;
import com.agritrack.auth.UserRepository;
import com.agritrack.common.exception.ResourceNotFoundException;
import com.agritrack.news.PibRssClient.ParsedRssItem;
import com.agritrack.news.dto.AgriNewsItemResponse;
import com.agritrack.news.dto.CreateExpertAdvisoryRequest;
import com.agritrack.news.dto.NewsSyncResponse;
import jakarta.persistence.criteria.Predicate;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages role-filtered agri-news feeds, PIB RSS sync deduplication, and expert advisory publishing.
 */
@Service
public class AgriNewsService {

    private static final Logger log = LoggerFactory.getLogger(AgriNewsService.class);
    private static final String PIB_SOURCE_NAME = "PIB Agriculture";

    private final AgriNewsRepository agriNewsRepository;
    private final UserRepository userRepository;
    private final PibRssClient pibRssClient;
    private final boolean syncEnabled;

    public AgriNewsService(
            AgriNewsRepository agriNewsRepository,
            UserRepository userRepository,
            PibRssClient pibRssClient,
            @Value("${app.news.sync.enabled:true}") boolean syncEnabled
    ) {
        this.agriNewsRepository = agriNewsRepository;
        this.userRepository = userRepository;
        this.pibRssClient = pibRssClient;
        this.syncEnabled = syncEnabled;
    }

    @Scheduled(cron = "${app.news.sync.cron:0 0 */6 * * *}")
    public void scheduledRssSync() {
        if (!syncEnabled) {
            return;
        }
        syncPibNews();
    }

    @Transactional
    public NewsSyncResponse syncPibNews() {
        try {
            List<ParsedRssItem> items = pibRssClient.fetchPibRssItems();
            int inserted = 0;
            for (ParsedRssItem parsed : items) {
                if (parsed.externalUrl() == null || parsed.externalUrl().isBlank()) {
                    continue;
                }
                if (agriNewsRepository.existsByExternalUrl(parsed.externalUrl())) {
                    continue;
                }

                AgriNewsItem entity = new AgriNewsItem();
                entity.setTitleEn(parsed.titleEn());
                entity.setSummaryEn(parsed.summaryEn());
                entity.setCategory(parsed.category());
                entity.setTargetRole(parsed.targetRole());
                entity.setSourceName(PIB_SOURCE_NAME);
                entity.setExternalUrl(parsed.externalUrl());
                entity.setExpertAdvisory(false);
                entity.setPublishedAt(parsed.publishedAt() != null ? parsed.publishedAt() : Instant.now());

                agriNewsRepository.save(entity);
                inserted++;
            }
            return new NewsSyncResponse(inserted, "SYNCED");
        } catch (Exception ex) {
            log.warn("PIB RSS news sync failed ({}); existing news feed remains available.", ex.getMessage());
            return new NewsSyncResponse(0, "FALLBACK");
        }
    }

    @Transactional(readOnly = true)
    public List<AgriNewsItemResponse> listNews(
            UUID currentUserId,
            AgriNewsTargetRole requestedRole,
            AgriNewsCategory category,
            String search
    ) {
        AgriNewsTargetRole effectiveRole = resolveEffectiveRole(currentUserId, requestedRole);
        String needle = trimToNull(search);
        String lowerNeedle = needle == null ? null : needle.toLowerCase(Locale.ROOT);

        Specification<AgriNewsItem> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (effectiveRole != null && effectiveRole != AgriNewsTargetRole.ALL) {
                predicates.add(root.get("targetRole").in(AgriNewsTargetRole.ALL, effectiveRole));
            } else if (requestedRole == AgriNewsTargetRole.ALL) {
                predicates.add(cb.equal(root.get("targetRole"), AgriNewsTargetRole.ALL));
            }

            if (category != null) {
                predicates.add(cb.equal(root.get("category"), category));
            }

            if (lowerNeedle != null) {
                String pattern = "%" + lowerNeedle + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("titleEn")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("titleMr"), "")), pattern),
                        cb.like(cb.lower(root.get("summaryEn")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("summaryMr"), "")), pattern),
                        cb.like(cb.lower(root.get("sourceName")), pattern)
                ));
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };

        return agriNewsRepository.findAll(spec, Sort.by(Sort.Direction.DESC, "publishedAt"))
                .stream()
                .limit(50)
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AgriNewsItemResponse publishExpertAdvisory(UUID expertUserId, CreateExpertAdvisoryRequest request) {
        User expert = userRepository.findById(expertUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated expert user not found."));

        AgriNewsItem entity = new AgriNewsItem();
        entity.setTitleEn(request.titleEn().trim());
        entity.setTitleMr(trimToNull(request.titleMr()));
        entity.setSummaryEn(request.summaryEn().trim());
        entity.setSummaryMr(trimToNull(request.summaryMr()));
        entity.setCategory(request.category());
        entity.setTargetRole(request.targetRole() != null ? request.targetRole() : AgriNewsTargetRole.FARMER);
        entity.setSourceName(expert.getFullName());
        entity.setAuthorUserId(expertUserId);
        entity.setExpertAdvisory(true);
        entity.setPublishedAt(Instant.now());

        AgriNewsItem saved = agriNewsRepository.save(entity);
        return toResponse(saved);
    }

    private AgriNewsTargetRole resolveEffectiveRole(UUID userId, AgriNewsTargetRole requestedRole) {
        if (requestedRole != null) {
            return requestedRole;
        }
        User user = userRepository.findById(userId).orElse(null);
        if (user == null || user.getRole() == null) {
            return AgriNewsTargetRole.ALL;
        }
        return switch (user.getRole()) {
            case FARMER -> AgriNewsTargetRole.FARMER;
            case BUYER -> AgriNewsTargetRole.BUYER;
            case EXPERT -> AgriNewsTargetRole.EXPERT;
        };
    }

    private AgriNewsItemResponse toResponse(AgriNewsItem entity) {
        return new AgriNewsItemResponse(
                entity.getId(),
                entity.getTitleEn(),
                entity.getTitleMr(),
                entity.getSummaryEn(),
                entity.getSummaryMr(),
                entity.getCategory(),
                entity.getTargetRole(),
                entity.getSourceName(),
                entity.getExternalUrl(),
                entity.isExpertAdvisory(),
                entity.getPublishedAt()
        );
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
