package com.agritrack.common.upload;

import com.agritrack.auth.AuthenticatedUser;
import com.agritrack.common.exception.BadRequestException;
import com.agritrack.common.exception.ResourceNotFoundException;
import com.agritrack.common.upload.dto.UploadedImageResponse;
import java.io.IOException;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * Handles direct crop photo uploads and public cached retrieval for <img> tags.
 */
@RestController
@RequestMapping("/api/v1/uploads")
public class ImageUploadController {

    private static final long MAX_IMAGE_BYTES = 2L * 1024 * 1024;
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp"
    );

    private final UploadedImageRepository uploadedImageRepository;

    public ImageUploadController(UploadedImageRepository uploadedImageRepository) {
        this.uploadedImageRepository = uploadedImageRepository;
    }

    @PostMapping(value = "/crop-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("isAuthenticated()")
    @ResponseStatus(HttpStatus.CREATED)
    public UploadedImageResponse uploadCropImage(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam("file") MultipartFile file
    ) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Image file must not be empty.");
        }
        if (file.getSize() > MAX_IMAGE_BYTES) {
            throw new BadRequestException("Image file size must not exceed 2 MB.");
        }

        String rawContentType = file.getContentType();
        String contentType = rawContentType == null
                ? ""
                : rawContentType.trim().toLowerCase(Locale.ROOT);
        if (!ALLOWED_CONTENT_TYPES.contains(contentType)) {
            throw new BadRequestException(
                    "Only image/jpeg, image/png, and image/webp files are allowed."
            );
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new BadRequestException("Unable to read uploaded image file.");
        }

        UploadedImage entity = new UploadedImage();
        entity.setUploaderId(user.getId());
        entity.setContentType(contentType);
        entity.setFileSize(bytes.length);
        entity.setData(bytes);

        UploadedImage saved = uploadedImageRepository.save(entity);
        return new UploadedImageResponse(saved.getId(), "/api/v1/uploads/" + saved.getId());
    }

    @GetMapping("/{id}")
    public ResponseEntity<byte[]> getUploadedImage(@PathVariable UUID id) {
        UploadedImage image = uploadedImageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Image not found."));

        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(86400, TimeUnit.SECONDS).cachePublic())
                .header(HttpHeaders.CONTENT_TYPE, image.getContentType())
                .body(image.getData());
    }
}
