package com.colorjoy.api.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "coloring_pages")
public class ColoringPage {
    @Id
    private String id;
    @Column(name = "book_id")
    private String bookId;
    private String title;
    @Column(name = "sort_order")
    private int sortOrder;
    @Column(name = "is_free_sample")
    private boolean freeSample;
    @Column(name = "svg_asset_key")
    private String svgAssetKey;
    @Column(name = "parsed_page_json")
    private String parsedPageJson;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getBookId() { return bookId; }
    public void setBookId(String bookId) { this.bookId = bookId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
    public boolean isFreeSample() { return freeSample; }
    public void setFreeSample(boolean freeSample) { this.freeSample = freeSample; }
    public String getSvgAssetKey() { return svgAssetKey; }
    public void setSvgAssetKey(String svgAssetKey) { this.svgAssetKey = svgAssetKey; }
    public String getParsedPageJson() { return parsedPageJson; }
    public void setParsedPageJson(String parsedPageJson) { this.parsedPageJson = parsedPageJson; }
}