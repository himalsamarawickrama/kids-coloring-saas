package com.colorjoy.api.web;

import com.colorjoy.api.domain.ColoringBook;
import com.colorjoy.api.domain.ColoringPage;
import com.colorjoy.api.repository.ColoringBookRepository;
import com.colorjoy.api.repository.ColoringPageRepository;
import com.colorjoy.api.service.SvgIngestionService;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
public class AdminContentController {
    private final ColoringBookRepository bookRepo;
    private final ColoringPageRepository pageRepo;
    private final SvgIngestionService ingestionService;

    public AdminContentController(
            ColoringBookRepository bookRepo,
            ColoringPageRepository pageRepo,
            SvgIngestionService ingestionService
    ) {
        this.bookRepo = bookRepo;
        this.pageRepo = pageRepo;
        this.ingestionService = ingestionService;
    }

    public record CreateBookRequest(
            @NotBlank String title,
            @NotBlank String category,
            @NotBlank String ageRange,
            @NotBlank String description
    ) {}

    public record IngestSvgPageRequest(
            @NotBlank String title,
            int sortOrder,
            boolean isFreeSample,
            @NotBlank String rawSvg
    ) {}

    @GetMapping("/books")
    public List<ColoringBook> listAllBooksForAdmin() {
        return bookRepo.findAll();
    }

    @PostMapping("/books")
    @Transactional
    public ColoringBook createBook(@Valid @RequestBody CreateBookRequest req) {
        String id = "book-" + UUID.randomUUID().toString().substring(0, 8);
        ColoringBook book = new ColoringBook();
        book.setId(id);
        book.setTitle(req.title().trim());
        book.setCategory(req.category().trim());
        book.setAgeRange(req.ageRange().trim());
        book.setDescription(req.description().trim());
        book.setPrintablePdfKey("pdfs/" + id + ".pdf");
        book.setPublished(false);
        return bookRepo.save(book);
    }

    @PostMapping("/books/{bookId}/pages/ingest-svg")
    @Transactional
    public ColoringPage ingestSvgPage(
            @PathVariable String bookId,
            @Valid @RequestBody IngestSvgPageRequest req
    ) {
        if (!bookRepo.existsById(bookId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Book not found");
        }
        String pageId = "page-" + UUID.randomUUID().toString().substring(0, 8);
        String parsedJson = ingestionService.parseAndSanitizeSvg(pageId, req.title().trim(), req.rawSvg());

        ColoringPage page = new ColoringPage();
        page.setId(pageId);
        page.setBookId(bookId);
        page.setTitle(req.title().trim());
        page.setSortOrder(req.sortOrder());
        page.setFreeSample(req.isFreeSample());
        page.setSvgAssetKey("svgs/" + pageId + ".json");
        page.setParsedPageJson(parsedJson);
        return pageRepo.save(page);
    }

    @PatchMapping("/books/{bookId}/publish")
    @Transactional
    public ColoringBook togglePublish(@PathVariable String bookId, @RequestParam boolean published) {
        ColoringBook book = bookRepo.findById(bookId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Book not found"));
        book.setPublished(published);
        return bookRepo.save(book);
    }
}