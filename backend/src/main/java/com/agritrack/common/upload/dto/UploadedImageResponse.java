package com.agritrack.common.upload.dto;

import java.util.UUID;

public record UploadedImageResponse(
        UUID id,
        String url
) {
}
