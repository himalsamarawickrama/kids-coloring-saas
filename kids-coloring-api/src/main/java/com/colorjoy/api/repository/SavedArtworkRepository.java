package com.colorjoy.api.repository;
import com.colorjoy.api.domain.SavedArtwork;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SavedArtworkRepository extends JpaRepository<SavedArtwork, UUID> {
    List<SavedArtwork> findByUserIdOrderByUpdatedAtDesc(UUID userId);
    Optional<SavedArtwork> findByUserIdAndPageId(UUID userId, String pageId);
}
