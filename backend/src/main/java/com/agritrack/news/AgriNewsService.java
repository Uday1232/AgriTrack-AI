package com.agritrack.news;

import com.agritrack.auth.User;
import com.agritrack.auth.UserRepository;
import com.agritrack.common.exception.ResourceNotFoundException;
import com.agritrack.news.PibRssClient.FeedFetchResult;
import com.agritrack.news.PibRssClient.ParsedRssItem;
import com.agritrack.news.dto.AgriNewsItemResponse;
import com.agritrack.news.dto.CreateExpertAdvisoryRequest;
import com.agritrack.news.dto.NewsSyncResponse;
import jakarta.persistence.criteria.Predicate;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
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
 * Manages role-filtered agri-news feeds, multi-source RSS sync deduplication, and expert advisory publishing.
 */
@Service
public class AgriNewsService {

    private static final Logger log = LoggerFactory.getLogger(AgriNewsService.class);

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
            FeedFetchResult fetchResult = pibRssClient.fetchAllFeeds();
            Set<String> seenInBatch = new HashSet<>();
            int inserted = 0;

            for (ParsedRssItem parsed : fetchResult.items()) {
                if (parsed.externalUrl() == null || parsed.externalUrl().isBlank()) {
                    continue;
                }
                if (!seenInBatch.add(parsed.externalUrl())) {
                    continue;
                }
                if (agriNewsRepository.existsByExternalUrl(parsed.externalUrl())) {
                    continue;
                }

                AgriNewsItem entity = new AgriNewsItem();
                entity.setTitleEn(parsed.titleEn());
                entity.setTitleMr(parsed.titleMr());
                entity.setSummaryEn(parsed.summaryEn());
                entity.setSummaryMr(parsed.summaryMr());
                entity.setContentEn(parsed.contentEn());
                entity.setContentMr(parsed.contentMr());
                entity.setReadTimeMinutes(parsed.readTimeMinutes());
                entity.setCategory(parsed.category());
                entity.setTargetRole(parsed.targetRole());
                entity.setSourceName(
                        parsed.sourceName() != null && !parsed.sourceName().isBlank()
                                ? parsed.sourceName()
                                : "PIB Agriculture"
                );
                entity.setExternalUrl(parsed.externalUrl());
                entity.setExpertAdvisory(false);
                entity.setPublishedAt(parsed.publishedAt() != null ? parsed.publishedAt() : Instant.now());

                agriNewsRepository.save(entity);
                inserted++;
            }

            boolean reachable = fetchResult.anyFeedSucceeded();
            return new NewsSyncResponse(inserted, reachable ? "SYNCED" : "FALLBACK", reachable);
        } catch (Exception ex) {
            log.warn("Agri-news RSS sync failed ({}); existing news feed remains available.", ex.getMessage());
            return new NewsSyncResponse(0, "FALLBACK", false);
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
                        cb.like(cb.lower(cb.coalesce(root.get("contentEn"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("contentMr"), "")), pattern),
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

        String summaryEn = request.summaryEn().trim();
        String summaryMr = trimToNull(request.summaryMr());
        String contentEn = trimToNull(request.contentEn());
        String contentMr = trimToNull(request.contentMr());
        String bodyForReadTime = contentEn != null ? contentEn : summaryEn;

        AgriNewsItem entity = new AgriNewsItem();
        entity.setTitleEn(request.titleEn().trim());
        entity.setTitleMr(trimToNull(request.titleMr()));
        entity.setSummaryEn(summaryEn);
        entity.setSummaryMr(summaryMr);
        entity.setContentEn(contentEn);
        entity.setContentMr(contentMr);
        entity.setKeyTakeawaysEn(trimToNull(request.keyTakeawaysEn()));
        entity.setKeyTakeawaysMr(trimToNull(request.keyTakeawaysMr()));
        entity.setReadTimeMinutes(PibRssClient.estimateReadTimeMinutes(bodyForReadTime));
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
                entity.getContentEn(),
                entity.getContentMr(),
                entity.getKeyTakeawaysEn(),
                entity.getKeyTakeawaysMr(),
                entity.getReadTimeMinutes(),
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
