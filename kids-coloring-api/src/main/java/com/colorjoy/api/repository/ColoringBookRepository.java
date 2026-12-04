package com.colorjoy.api.repository;
import com.colorjoy.api.domain.ColoringBook;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ColoringBookRepository extends JpaRepository<ColoringBook, String> {
    List<ColoringBook> findByPublishedTrueOrderByTitleAsc();
}
