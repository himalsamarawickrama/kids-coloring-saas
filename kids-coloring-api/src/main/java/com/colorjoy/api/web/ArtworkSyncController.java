package com.colorjoy.api.web;

import com.colorjoy.api.domain.SavedArtwork;
import com.colorjoy.api.repository.SavedArtworkRepository;
import jakarta.transaction.Transactional;
import jakarta.validation.constraints.NotBlank;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/projects")
public class ArtworkSyncController {
    private final SavedArtworkRepository artworkRepo;

    public ArtworkSyncController(SavedArtworkRepository artworkRepo) {
        this.artworkRepo = artworkRepo;
    }

    public record SaveSnapshotRequest(@NotBlank String snapshotJson) {}

    @GetMapping
    public List<SavedArtwork> listMyProjects(Authentication auth) {
        UUID userId = (UUID) auth.getPrincipal();
        return artworkRepo.findByUserIdOrderByUpdatedAtDesc(userId);
    }

    @PutMapping("/{pageId}")
    @Transactional
    public SavedArtwork saveProject(
            @PathVariable String pageId,
            @RequestBody SaveSnapshotRequest body,
            Authentication auth
    ) {
        UUID userId = (UUID) auth.getPrincipal();
        SavedArtwork artwork = artworkRepo.findByUserIdAndPageId(userId, pageId)
                .orElseGet(() -> {
                    SavedArtwork created = new SavedArtwork();
                    created.setId(UUID.randomUUID());
                    created.setUserId(userId);
                    created.setPageId(pageId);
                    return created;
                });
        artwork.setSnapshotJson(body.snapshotJson());
        artwork.setUpdatedAt(Instant.now());
        return artworkRepo.save(artwork);
    }
}
