package com.agritrack.mandi;

import com.agritrack.common.exception.ResourceNotFoundException;
import com.agritrack.mandi.dto.CreatePriceAlertRequest;
import com.agritrack.mandi.dto.PriceAlertResponse;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages farmer-owned mandi price threshold alerts.
 */
@Service
public class PriceAlertService {

    private final PriceAlertRepository priceAlertRepository;

    public PriceAlertService(PriceAlertRepository priceAlertRepository) {
        this.priceAlertRepository = priceAlertRepository;
    }

    @Transactional
    public PriceAlertResponse createAlert(UUID farmerId, CreatePriceAlertRequest request) {
        PriceAlert alert = new PriceAlert();
        alert.setFarmerId(farmerId);
        alert.setCommodity(request.commodity().trim());
        alert.setState(trimToNull(request.state()));
        alert.setDistrict(trimToNull(request.district()));
        alert.setTargetModalPrice(request.targetModalPrice());
        alert.setActive(true);
        return PriceAlertResponse.from(priceAlertRepository.save(alert));
    }

    @Transactional(readOnly = true)
    public List<PriceAlertResponse> listAlerts(UUID farmerId) {
        return priceAlertRepository.findAllByFarmerIdOrderByCreatedAtDesc(farmerId)
                .stream()
                .map(PriceAlertResponse::from)
                .toList();
    }

    @Transactional
    public PriceAlertResponse toggleAlert(UUID farmerId, UUID alertId) {
        PriceAlert alert = findOwnedAlert(farmerId, alertId);
        alert.setActive(!alert.isActive());
        return PriceAlertResponse.from(priceAlertRepository.save(alert));
    }

    @Transactional
    public void deleteAlert(UUID farmerId, UUID alertId) {
        PriceAlert alert = findOwnedAlert(farmerId, alertId);
        priceAlertRepository.delete(alert);
    }

    private PriceAlert findOwnedAlert(UUID farmerId, UUID alertId) {
        return priceAlertRepository.findByIdAndFarmerId(alertId, farmerId)
                .orElseThrow(() -> new ResourceNotFoundException("Price alert not found."));
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
