package com.colorjoy.api.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;

import javax.xml.parsers.DocumentBuilderFactory;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Service
public class SvgIngestionService {
    private final ObjectMapper objectMapper;

    public SvgIngestionService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public record ParsedRegion(String id, String label, String d) {}
    public record ViewBox(int width, int height) {}
    public record IngestedPagePayload(
            String id,
            String title,
            ViewBox viewBox,
            List<ParsedRegion> regions,
            List<String> outlines
    ) {}

    public String parseAndSanitizeSvg(String pageId, String title, String rawSvg) {
        if (rawSvg == null || rawSvg.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "SVG content cannot be empty");
        }
        String lower = rawSvg.toLowerCase(Locale.ROOT);
        if (lower.contains("<script") || lower.contains("javascript:") || lower.contains("onload=")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsafe SVG content rejected");
        }

        try {
            DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
            factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
            factory.setFeature("http://xml.org/sax/features/external-general-entities", false);
            factory.setFeature("http://xml.org/sax/features/external-parameter-entities", false);

            Document doc = factory.newDocumentBuilder()
                    .parse(new ByteArrayInputStream(rawSvg.getBytes(StandardCharsets.UTF_8)));
            Element svgRoot = doc.getDocumentElement();

            int width = 800;
            int height = 800;
            String viewBoxAttr = svgRoot.getAttribute("viewBox");
            if (!viewBoxAttr.isBlank()) {
                String[] parts = viewBoxAttr.trim().split("[\\s,]+");
                if (parts.length == 4) {
                    width = (int) Math.round(Double.parseDouble(parts[2]));
                    height = (int) Math.round(Double.parseDouble(parts[3]));
                }
            }

            List<ParsedRegion> regions = new ArrayList<>();
            List<String> outlines = new ArrayList<>();

            NodeList paths = doc.getElementsByTagName("path");
            for (int i = 0; i < paths.getLength(); i++) {
                Element el = (Element) paths.item(i);
                String d = el.getAttribute("d").trim();
                if (d.isEmpty()) continue;

                outlines.add(d);
                String idAttr = el.getAttribute("id");
                boolean isOutlineOnly = "outline".equalsIgnoreCase(el.getAttribute("data-role"));
                if (!isOutlineOnly) {
                    String regionId = idAttr.isBlank() ? "region-" + (regions.size() + 1) : idAttr;
                    String label = el.hasAttribute("data-label")
                            ? el.getAttribute("data-label")
                            : "Region " + (regions.size() + 1);
                    regions.add(new ParsedRegion(regionId, label, d));
                }
            }

            if (regions.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "SVG must contain at least one fillable <path>");
            }

            IngestedPagePayload payload = new IngestedPagePayload(
                    pageId,
                    title,
                    new ViewBox(width, height),
                    regions,
                    outlines
            );
            return objectMapper.writeValueAsString(payload);
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid SVG XML: " + e.getMessage());
        }
    }
}