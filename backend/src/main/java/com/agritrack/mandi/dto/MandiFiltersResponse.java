package com.agritrack.mandi.dto;

import java.util.List;

public record MandiFiltersResponse(
        List<String> states,
        List<String> districts,
        List<String> commodities
) {
}
