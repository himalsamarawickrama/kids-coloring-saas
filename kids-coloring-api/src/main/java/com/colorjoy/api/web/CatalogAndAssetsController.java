package com.colorjoy.api.web;

import com.colorjoy.api.domain.ColoringBook;
import com.colorjoy.api.domain.ColoringPage;
import com.colorjoy.api.repository.ColoringBookRepository;
import com.colorjoy.api.repository.ColoringPageRepository;
import com.colorjoy.api.service.EntitlementService;
import com.colorjoy.api.service.SignedAssetUrlService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class CatalogAndAssetsController {
    private final ColoringBookRepository bookRepo;
    private final ColoringPageRepository pageRepo;
    private final EntitlementService entitlementService;
    private final SignedAssetUrlService signedUrlService;

    public CatalogAndAssetsController(
            ColoringBookRepository bookRepo,
            ColoringPageRepository pageRepo,
            EntitlementService entitlementService,
            SignedAssetUrlService signedUrlService
    ) {
        this.bookRepo = bookRepo;
        this.pageRepo = pageRepo;
        this.entitlementService = entitlementService;
        this.signedUrlService = signedUrlService;
    }

    public record PageSummary(String id, String title, int sortOrder, boolean isFreeSample) {}
    public record BookDto(String id, String title, String category, String ageRange, String description, List<PageSummary> pages) {}

    @GetMapping("/catalog/books")
    public List<BookDto> listPublishedBooks() {
        return bookRepo.findByPublishedTrueOrderByTitleAsc().stream()
                .map(b -> new BookDto(
                        b.getId(),
                        b.getTitle(),
                        b.getCategory(),
                        b.getAgeRange(),
                        b.getDescription(),
                        pageRepo.findByBookIdOrderBySortOrderAsc(b.getId()).stream()
                                .map(p -> new PageSummary(p.getId(), p.getTitle(), p.getSortOrder(), p.isFreeSample()))
                                .toList()
                ))
                .toList();
    }

    @GetMapping("/pages/{pageId}/asset-url")
    public Map<String, String> getPageSvgUrl(@PathVariable String pageId, Authentication auth) {
        ColoringPage page = pageRepo.findById(pageId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Page not found"));

        UUID userId = (auth != null && auth.getPrincipal() instanceof UUID id) ? id : null;
        if (!entitlementService.canAccessPage(userId, page)) {
            throw new ResponseStatusException(HttpStatus.PAYMENT_REQUIRED, "Active parent subscription required");
        }

        return Map.of("url", signedUrlService.generateSignedUrl(page.getSvgAssetKey()));
    }

    @GetMapping("/books/{bookId}/printable-pdf")
    public Map<String, String> getPrintablePdfUrl(@PathVariable String bookId, Authentication auth) {
        UUID userId = (UUID) auth.getPrincipal();
        if (!entitlementService.canDownloadBookPdf(userId)) {
            throw new ResponseStatusException(HttpStatus.PAYMENT_REQUIRED, "Active parent subscription required");
        }

        ColoringBook book = bookRepo.findById(bookId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Book not found"));

        return Map.of("url", signedUrlService.generateSignedUrl(book.getPrintablePdfKey()));
    }
}
