package com.agritrack.expert;

import com.agritrack.auth.Role;
import com.agritrack.auth.User;
import com.agritrack.auth.UserRepository;
import com.agritrack.common.exception.BadRequestException;
import com.agritrack.common.exception.ResourceNotFoundException;
import com.agritrack.common.notification.event.ConsultationNotificationEvent;
import com.agritrack.common.review.ReviewRepository;
import com.agritrack.expert.dto.CompleteConsultationRequest;
import com.agritrack.expert.dto.ConsultationDecisionRequest;
import com.agritrack.expert.dto.ConsultationResponse;
import com.agritrack.expert.dto.CreateConsultationRequest;
import com.agritrack.expert.dto.LinkedCropSummary;
import com.agritrack.expert.dto.VideoRoomAccessResponse;
import com.agritrack.farmer.FarmerCrop;
import com.agritrack.farmer.FarmerCropRepository;
import java.security.SecureRandom;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages farmer-expert consultation workflows, strict IDOR checks, and secure Jitsi room access.
 */
@Service
public class ConsultationService {

    private static final String JITSI_DOMAIN = "meet.jit.si";
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final HexFormat HEX_FORMAT = HexFormat.of();

    private final ConsultationRepository consultationRepository;
    private final ExpertProfileRepository expertProfileRepository;
    private final FarmerCropRepository farmerCropRepository;
    private final UserRepository userRepository;
    private final ReviewRepository reviewRepository;
    private final ApplicationEventPublisher eventPublisher;

    public ConsultationService(
            ConsultationRepository consultationRepository,
            ExpertProfileRepository expertProfileRepository,
            FarmerCropRepository farmerCropRepository,
            UserRepository userRepository,
            ReviewRepository reviewRepository,
            ApplicationEventPublisher eventPublisher
    ) {
        this.consultationRepository = consultationRepository;
        this.expertProfileRepository = expertProfileRepository;
        this.farmerCropRepository = farmerCropRepository;
        this.userRepository = userRepository;
        this.reviewRepository = reviewRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public ConsultationResponse createConsultation(UUID farmerId, CreateConsultationRequest request) {
        User expertUser = userRepository.findById(request.expertId())
                .filter(u -> u.getRole() == Role.EXPERT)
                .orElseThrow(() -> new ResourceNotFoundException("Expert not found."));

        if (farmerId.equals(expertUser.getId())) {
            throw new BadRequestException("Cannot create a consultation with yourself.");
        }

        if (request.farmerCropId() != null) {
            farmerCropRepository.findByIdAndFarmerId(request.farmerCropId(), farmerId)
                    .orElseThrow(() -> new ResourceNotFoundException("Crop not found."));
        }

        Consultation consultation = new Consultation();
        consultation.setFarmerId(farmerId);
        consultation.setExpertId(expertUser.getId());
        consultation.setFarmerCropId(request.farmerCropId());
        consultation.setIssueTitle(request.issueTitle().trim());
        consultation.setIssueDescription(request.issueDescription().trim());
        consultation.setCropImageUrl(trimToNull(request.cropImageUrl()));
        consultation.setPreferredTime(request.preferredTime());
        consultation.setStatus(ConsultationStatus.REQUESTED);

        Consultation saved = consultationRepository.save(consultation);
        ConsultationResponse response = toResponses(List.of(saved), farmerId).getFirst();

        eventPublisher.publishEvent(new ConsultationNotificationEvent(
                saved.getExpertId(),
                "New consultation request: " + saved.getIssueTitle(),
                response.farmerName() + " requested guidance on \"" + saved.getIssueTitle() + "\".",
                "/expert"
        ));

        return response;
    }

    @Transactional(readOnly = true)
    public List<ConsultationResponse> listFarmerConsultations(UUID farmerId, ConsultationStatus statusFilter) {
        List<Consultation> list = statusFilter == null
                ? consultationRepository.findAllByFarmerIdOrderByCreatedAtDesc(farmerId)
                : consultationRepository.findAllByFarmerIdAndStatusOrderByCreatedAtDesc(farmerId, statusFilter);
        return toResponses(list, farmerId);
    }

    @Transactional
    public ConsultationResponse cancelConsultation(UUID farmerId, UUID consultationId) {
        Consultation consultation = consultationRepository.findByIdAndFarmerId(consultationId, farmerId)
                .orElseThrow(() -> new ResourceNotFoundException("Consultation not found."));

        if (!consultation.getStatus().canCancel()) {
            throw new BadRequestException(
                    "Cannot cancel a consultation with status " + consultation.getStatus() + "."
            );
        }

        consultation.setStatus(ConsultationStatus.CANCELLED);
        consultation.setVideoRoomId(null);
        Consultation saved = consultationRepository.save(consultation);
        ConsultationResponse response = toResponses(List.of(saved), farmerId).getFirst();

        eventPublisher.publishEvent(new ConsultationNotificationEvent(
                saved.getExpertId(),
                "Consultation cancelled: " + saved.getIssueTitle(),
                response.farmerName() + " cancelled the consultation request for \"" + saved.getIssueTitle() + "\".",
                "/expert"
        ));

        return response;
    }

    @Transactional(readOnly = true)
    public List<ConsultationResponse> listExpertConsultations(UUID expertId, ConsultationStatus statusFilter) {
        List<Consultation> list = statusFilter == null
                ? consultationRepository.findAllByExpertIdOrderByCreatedAtDesc(expertId)
                : consultationRepository.findAllByExpertIdAndStatusOrderByCreatedAtDesc(expertId, statusFilter);
        return toResponses(list, expertId);
    }

    @Transactional
    public ConsultationResponse decideConsultation(
            UUID expertId,
            UUID consultationId,
            ConsultationDecisionRequest request
    ) {
        Consultation consultation = consultationRepository.findByIdAndExpertId(consultationId, expertId)
                .orElseThrow(() -> new ResourceNotFoundException("Consultation not found."));

        ConsultationStatus decision = request.decision();
        if (decision != ConsultationStatus.APPROVED && decision != ConsultationStatus.REJECTED) {
            throw new BadRequestException("Decision must be APPROVED or REJECTED.");
        }

        if (consultation.getStatus() != ConsultationStatus.REQUESTED) {
            throw new BadRequestException(
                    "Only REQUESTED consultations can be approved or rejected (current status: "
                            + consultation.getStatus() + ")."
            );
        }

        consultation.setStatus(decision);
        if (decision == ConsultationStatus.APPROVED) {
            consultation.setScheduledTime(
                    request.scheduledTime() != null ? request.scheduledTime() : consultation.getPreferredTime()
            );
            consultation.setVideoRoomId(generateSecureRoomId());
        } else {
            consultation.setVideoRoomId(null);
        }

        Consultation saved = consultationRepository.save(consultation);
        ConsultationResponse response = toResponses(List.of(saved), expertId).getFirst();

        String title = decision == ConsultationStatus.APPROVED
                ? "Consultation approved: " + saved.getIssueTitle()
                : "Consultation declined: " + saved.getIssueTitle();
        String msg = decision == ConsultationStatus.APPROVED
                ? response.expertName() + " approved your consultation for \"" + saved.getIssueTitle() + "\"."
                : response.expertName() + " declined your consultation request for \"" + saved.getIssueTitle() + "\".";
        eventPublisher.publishEvent(new ConsultationNotificationEvent(
                saved.getFarmerId(),
                title,
                msg,
                "/farmer/consultations"
        ));

        return response;
    }

    @Transactional
    public ConsultationResponse completeConsultation(
            UUID expertId,
            UUID consultationId,
            CompleteConsultationRequest request
    ) {
        Consultation consultation = consultationRepository.findByIdAndExpertId(consultationId, expertId)
                .orElseThrow(() -> new ResourceNotFoundException("Consultation not found."));

        if (consultation.getStatus() != ConsultationStatus.APPROVED) {
            throw new BadRequestException(
                    "Only APPROVED consultations can be marked completed (current status: "
                            + consultation.getStatus() + ")."
            );
        }

        consultation.setStatus(ConsultationStatus.COMPLETED);
        consultation.setAdviceNotes(request.adviceNotes().trim());
        consultation.setRecommendedActions(trimToNull(request.recommendedActions()));

        Consultation saved = consultationRepository.save(consultation);
        ConsultationResponse response = toResponses(List.of(saved), expertId).getFirst();

        eventPublisher.publishEvent(new ConsultationNotificationEvent(
                saved.getFarmerId(),
                "Advice notes saved: " + saved.getIssueTitle(),
                response.expertName() + " completed your consultation and saved digital advice notes.",
                "/farmer/consultations"
        ));

        return response;
    }

    @Transactional(readOnly = true)
    public VideoRoomAccessResponse getVideoRoomAccess(UUID userId, UUID consultationId) {
        Consultation consultation = consultationRepository.findByIdAndParticipant(consultationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Consultation not found."));

        if (consultation.getStatus() != ConsultationStatus.APPROVED || consultation.getVideoRoomId() == null) {
            throw new BadRequestException("Video room is only accessible for approved consultations.");
        }

        User participant = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user was not found."));

        LinkedCropSummary linkedCrop = consultation.getFarmerCropId() != null
                ? farmerCropRepository.findById(consultation.getFarmerCropId())
                        .map(LinkedCropSummary::from)
                        .orElse(null)
                : null;

        String participantRole = consultation.getExpertId().equals(userId) ? "EXPERT" : "FARMER";

        return new VideoRoomAccessResponse(
                consultation.getId(),
                consultation.getVideoRoomId(),
                JITSI_DOMAIN,
                participant.getFullName(),
                participantRole,
                consultation.getIssueTitle(),
                consultation.getScheduledTime(),
                linkedCrop
        );
    }

    private List<ConsultationResponse> toResponses(List<Consultation> consultations, UUID currentUserId) {
        if (consultations.isEmpty()) {
            return List.of();
        }

        Set<UUID> userIds = new HashSet<>();
        Set<UUID> expertIds = new HashSet<>();
        Set<UUID> cropIds = new HashSet<>();
        List<UUID> consultationIds = consultations.stream().map(Consultation::getId).toList();

        for (Consultation c : consultations) {
            userIds.add(c.getFarmerId());
            userIds.add(c.getExpertId());
            expertIds.add(c.getExpertId());
            if (c.getFarmerCropId() != null) {
                cropIds.add(c.getFarmerCropId());
            }
        }

        Map<UUID, User> usersById = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));

        Map<UUID, ExpertProfile> expertsByUserId = expertIds.stream()
                .map(id -> expertProfileRepository.findByUserId(id).orElse(null))
                .filter(p -> p != null)
                .collect(Collectors.toMap(ExpertProfile::getUserId, Function.identity()));

        Map<UUID, FarmerCrop> cropsById = cropIds.isEmpty()
                ? Map.of()
                : farmerCropRepository.findAllById(cropIds).stream()
                        .collect(Collectors.toMap(FarmerCrop::getId, Function.identity()));

        Set<UUID> reviewedIds = currentUserId == null
                ? Set.of()
                : reviewRepository.findReviewedConsultationIdsByReviewer(currentUserId, consultationIds);

        return consultations.stream().map(c -> {
            User farmer = usersById.get(c.getFarmerId());
            User expert = usersById.get(c.getExpertId());
            ExpertProfile profile = expertsByUserId.get(c.getExpertId());
            FarmerCrop crop = c.getFarmerCropId() != null ? cropsById.get(c.getFarmerCropId()) : null;

            String exposedRoomId = c.getStatus() == ConsultationStatus.APPROVED
                    ? c.getVideoRoomId()
                    : null;

            return new ConsultationResponse(
                    c.getId(),
                    c.getFarmerId(),
                    farmer != null ? farmer.getFullName() : "Farmer",
                    farmer != null ? farmer.getState() : null,
                    farmer != null ? farmer.getDistrict() : null,
                    c.getExpertId(),
                    expert != null ? expert.getFullName() : "Expert",
                    profile != null ? profile.getSpecialization() : null,
                    c.getFarmerCropId(),
                    crop != null ? LinkedCropSummary.from(crop) : null,
                    c.getIssueTitle(),
                    c.getIssueDescription(),
                    c.getCropImageUrl(),
                    c.getPreferredTime(),
                    c.getScheduledTime(),
                    c.getStatus(),
                    exposedRoomId,
                    c.getAdviceNotes(),
                    c.getRecommendedActions(),
                    c.getCreatedAt(),
                    c.getUpdatedAt(),
                    reviewedIds.contains(c.getId())
            );
        }).toList();
    }

    private String generateSecureRoomId() {
        byte[] bytes = new byte[16];
        SECURE_RANDOM.nextBytes(bytes);
        return "agritrack-" + HEX_FORMAT.formatHex(bytes);
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
