package com.agritrack.upload;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.agritrack.auth.LanguagePreference;
import com.agritrack.auth.Role;
import com.agritrack.auth.UserRepository;
import com.agritrack.auth.dto.RegisterRequest;
import com.agritrack.common.upload.UploadedImageRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
@ActiveProfiles("test")
class ImageUploadIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UploadedImageRepository uploadedImageRepository;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void resetDatabase() {
        uploadedImageRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void shouldUploadCropImageAndServePubliclyWithCacheControl() throws Exception {
        String token = registerFarmerAndGetToken("upload.farmer@agritrack.test");
        byte[] sampleJpeg = new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0x01, 0x02, 0x03};

        MockMultipartFile file = new MockMultipartFile(
                "file",
                "onion-leaf.jpg",
                MediaType.IMAGE_JPEG_VALUE,
                sampleJpeg
        );

        MvcResult uploadResult = mockMvc.perform(multipart("/api/v1/uploads/crop-image")
                        .file(file)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id", notNullValue()))
                .andExpect(jsonPath("$.url", containsString("/api/v1/uploads/")))
                .andReturn();

        JsonNode json = objectMapper.readTree(uploadResult.getResponse().getContentAsString());
        String url = json.get("url").asText();

        // Public GET without Bearer header renders cleanly in <img> tags
        mockMvc.perform(get(url))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, MediaType.IMAGE_JPEG_VALUE))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("max-age=86400")))
                .andExpect(content().bytes(sampleJpeg));

        // Unknown UUID returns 404
        mockMvc.perform(get("/api/v1/uploads/{id}", UUID.randomUUID()))
                .andExpect(status().isNotFound());
    }

    @Test
    void shouldRejectInvalidFileTypesEmptyOrOversizedAndRequireAuthForUpload() throws Exception {
        String token = registerFarmerAndGetToken("upload.guard@agritrack.test");

        MockMultipartFile textFile = new MockMultipartFile(
                "file",
                "notes.txt",
                MediaType.TEXT_PLAIN_VALUE,
                "not an image".getBytes(StandardCharsets.UTF_8)
        );
        mockMvc.perform(multipart("/api/v1/uploads/crop-image")
                        .file(textFile)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Invalid Request")));

        MockMultipartFile emptyFile = new MockMultipartFile(
                "file",
                "empty.png",
                MediaType.IMAGE_PNG_VALUE,
                new byte[0]
        );
        mockMvc.perform(multipart("/api/v1/uploads/crop-image")
                        .file(emptyFile)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isBadRequest());

        byte[] oversized = new byte[(2 * 1024 * 1024) + 10];
        MockMultipartFile hugeFile = new MockMultipartFile(
                "file",
                "huge.jpg",
                MediaType.IMAGE_JPEG_VALUE,
                oversized
        );
        mockMvc.perform(multipart("/api/v1/uploads/crop-image")
                        .file(hugeFile)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isBadRequest());

        MockMultipartFile validImg = new MockMultipartFile(
                "file",
                "crop.webp",
                "image/webp",
                new byte[]{0x52, 0x49, 0x46, 0x46}
        );
        mockMvc.perform(multipart("/api/v1/uploads/crop-image").file(validImg))
                .andExpect(status().isUnauthorized());
    }

    private String registerFarmerAndGetToken(String email) throws Exception {
        RegisterRequest req = new RegisterRequest(
                "Upload Farmer", email, "StrongPass123", "9999999999",
                Role.FARMER, "Maharashtra", "Nashik", LanguagePreference.EN
        );
        MvcResult res = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }
}
