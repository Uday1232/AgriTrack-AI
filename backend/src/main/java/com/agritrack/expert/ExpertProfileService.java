package com.agritrack.expert;

import com.agritrack.auth.User;
import com.agritrack.auth.UserRepository;
import com.agritrack.common.exception.ResourceNotFoundException;
import com.agritrack.common.review.ReviewService;
import com.agritrack.common.review.dto.UserTrustStats;
import com.agritrack.expert.dto.ExpertProfileResponse;
import com.agritrack.expert.dto.ExpertSummaryResponse;
import com.agritrack.expert.dto.UpsertExpertProfileRequest;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages verified agricultural expert profiles and public directory discovery.
 */
@Service
public class ExpertProfileService {

    private final ExpertProfileRepository expertProfileRepository;
    private final UserRepository userRepository;
    private final ReviewService reviewService;
    private final ObjectMapper objectMapper;

    public ExpertProfileService(
            ExpertProfileRepository expertProfileRepository,
            UserRepository userRepository,
            ReviewService reviewService,
            ObjectMapper objectMapper
    ) {
        this.expertProfileRepository = expertProfileRepository;
        this.userRepository = userRepository;
        this.reviewService = reviewService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<ExpertSummaryResponse> listAcceptingExperts(String specialization, String search) {
        List<ExpertProfile> profiles = expertProfileRepository.findAllByAcceptingRequestsTrueOrderByExperienceYearsDesc();
        if (profiles.isEmpty()) {
            return List.of();
        }

        List<UUID> userIds = profiles.stream().map(ExpertProfile::getUserId).toList();
        Map<UUID, User> usersById = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        Map<UUID, UserTrustStats> statsByUserId = reviewService.getTrustStatsForUsers(userIds);

        String specNeedle = normalizeNeedle(specialization);
        String searchNeedle = normalizeNeedle(search);

        return profiles.stream()
                .filter(profile -> usersById.containsKey(profile.getUserId()))
                .filter(profile -> matchesSpecialization(profile, specNeedle))
                .filter(profile -> matchesSearch(profile, usersById.get(profile.getUserId()), searchNeedle))
                .map(profile -> toSummary(
                        profile,
                        usersById.get(profile.getUserId()),
                        statsByUserId.getOrDefault(profile.getUserId(), UserTrustStats.EMPTY)
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public ExpertProfileResponse getMyProfile(UUID userId) {
        User user = findUser(userId);
        ExpertProfile profile = expertProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Expert profile has not been created yet."));
        return toProfileResponse(profile, user);
    }

    @Transactional
    public ExpertProfileResponse upsertMyProfile(UUID userId, UpsertExpertProfileRequest request) {
        User user = findUser(userId);
        ExpertProfile profile = expertProfileRepository.findByUserId(userId)
                .orElseGet(() -> {
                    ExpertProfile created = new ExpertProfile();
                    created.setUserId(userId);
                    return created;
                });

        profile.setSpecialization(request.specialization().trim());
        profile.setQualification(request.qualification().trim());
        profile.setExperienceYears(request.experienceYears());
        profile.setLanguagesSpoken(request.languagesSpoken().trim());
        profile.setBio(trimToNull(request.bio()));
        profile.setAvailableSlotsJson(serializeSlots(request.availableSlots()));
        profile.setAcceptingRequests(
                request.isAcceptingRequests() != null ? request.isAcceptingRequests() : true
        );
        profile.setConsultationFee(
                request.consultationFee() != null ? request.consultationFee() : BigDecimal.ZERO
        );

        ExpertProfile saved = expertProfileRepository.save(profile);
        return toProfileResponse(saved, user);
    }

    private User findUser(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user was not found."));
    }

    private boolean matchesSpecialization(ExpertProfile profile, String specNeedle) {
        if (specNeedle == null) {
            return true;
        }
        return profile.getSpecialization().toLowerCase().contains(specNeedle);
    }

    private boolean matchesSearch(ExpertProfile profile, User user, String searchNeedle) {
        if (searchNeedle == null) {
            return true;
        }
        return contains(user.getFullName(), searchNeedle)
                || contains(profile.getSpecialization(), searchNeedle)
                || contains(profile.getQualification(), searchNeedle)
                || contains(profile.getLanguagesSpoken(), searchNeedle)
                || contains(user.getState(), searchNeedle)
                || contains(user.getDistrict(), searchNeedle);
    }

    private boolean contains(String haystack, String needle) {
        return haystack != null && haystack.toLowerCase().contains(needle);
    }

    private String normalizeNeedle(String value) {
        String trimmed = trimToNull(value);
        return trimmed == null ? null : trimmed.toLowerCase();
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String serializeSlots(List<String> slots) {
        List<String> clean = slots == null
                ? List.of()
                : slots.stream()
                        .map(this::trimToNull)
                        .filter(s -> s != null)
                        .distinct()
                        .toList();
        try {
            return objectMapper.writeValueAsString(clean);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to serialize available slots", ex);
        }
    }

    private List<String> deserializeSlots(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception ex) {
            return List.of();
        }
    }

    private ExpertSummaryResponse toSummary(ExpertProfile profile, User user, UserTrustStats trustStats) {
        return new ExpertSummaryResponse(
                user.getId(),
                profile.getId(),
                user.getFullName(),
                user.getState(),
                user.getDistrict(),
                profile.getSpecialization(),
                profile.getQualification(),
                profile.getExperienceYears(),
                profile.getLanguagesSpoken(),
                profile.getBio(),
                deserializeSlots(profile.getAvailableSlotsJson()),
                profile.isAcceptingRequests(),
                profile.isVerified(),
                profile.getConsultationFee(),
                trustStats.averageRating(),
                trustStats.reviewCount()
        );
    }

    private ExpertProfileResponse toProfileResponse(ExpertProfile profile, User user) {
        return new ExpertProfileResponse(
                profile.getId(),
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getState(),
                user.getDistrict(),
                profile.getSpecialization(),
                profile.getQualification(),
                profile.getExperienceYears(),
                profile.getLanguagesSpoken(),
                profile.getBio(),
                deserializeSlots(profile.getAvailableSlotsJson()),
                profile.isAcceptingRequests(),
                profile.isVerified(),
                profile.getConsultationFee(),
                profile.getCreatedAt(),
                profile.getUpdatedAt()
        );
    }
}
