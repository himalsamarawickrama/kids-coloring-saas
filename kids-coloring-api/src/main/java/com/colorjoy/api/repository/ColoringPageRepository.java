package com.colorjoy.api.repository;
import com.colorjoy.api.domain.ColoringPage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ColoringPageRepository extends JpaRepository<ColoringPage, String> {
    List<ColoringPage> findByBookIdOrderBySortOrderAsc(String bookId);
}
