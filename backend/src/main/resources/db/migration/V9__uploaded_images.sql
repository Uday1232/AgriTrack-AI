-- Phase 9: Crop Image Uploads for Mobile Consultation Booking (Append-Only Migration)

CREATE TABLE uploaded_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uploader_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content_type VARCHAR(50) NOT NULL,
    file_size INT NOT NULL CHECK (file_size > 0),
    data BYTEA NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_uploaded_images_uploader ON uploaded_images (uploader_id, created_at DESC);
