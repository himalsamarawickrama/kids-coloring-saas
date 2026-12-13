package com.colorjoy.api.story;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/stories")
public class StoryController {

    private final JdbcTemplate jdbcTemplate;

    public StoryController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public List<?> listStories() {
        return jdbcTemplate.queryForList("""
            SELECT id, slug, title, subtitle, age_group AS "ageGroup",
                   cover_emoji AS "coverEmoji", theme_color AS "themeColor",
                   is_premium AS "isPremium"
            FROM stories
            ORDER BY is_premium ASC, created_at ASC
        """);
    }

    @GetMapping("/{slug}")
    public Map<?, ?> getStory(@PathVariable String slug) {
        Map<String, Object> story = jdbcTemplate.queryForMap("""
            SELECT id, slug, title, subtitle, age_group AS "ageGroup",
                   cover_emoji AS "coverEmoji", theme_color AS "themeColor",
                   is_premium AS "isPremium"
            FROM stories
            WHERE slug = ?
        """, slug);

        List<?> chapters = jdbcTemplate.queryForList("""
            SELECT id, chapter_number AS "chapterNumber", title,
                   narration_text AS "narrationText",
                   scene_prompt AS "scenePrompt",
                   coloring_page_slug AS "coloringPageSlug",
                   choice_question AS "choiceQuestion",
                   choice_a_label AS "choiceALabel",
                   choice_a_next AS "choiceANext",
                   choice_b_label AS "choiceBLabel",
                   choice_b_next AS "choiceBNext"
            FROM story_chapters
            WHERE story_id = ?::uuid
            ORDER BY chapter_number ASC
        """, story.get("id").toString());

        Map<String, Object> result = new LinkedHashMap<>(story);
        result.put("chapters", chapters);
        return result;
    }
}